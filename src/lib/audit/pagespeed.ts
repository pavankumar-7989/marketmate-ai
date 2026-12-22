import type { PageSpeedAuditResult, PageSpeedStrategyResult } from "./types";
import { isPageSpeedKeyConfigured } from "@/lib/supabase/env";

const PSI_ENDPOINT = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

function toScore100(raw: unknown): number | null {
  if (typeof raw !== "number" || Number.isNaN(raw)) return null;
  return Math.round(raw * 100);
}

function toNumeric(raw: unknown): number | null {
  if (typeof raw !== "number" || Number.isNaN(raw)) return null;
  return raw;
}

function unavailableResult(
  strategy: "mobile" | "desktop",
  reason: string
): PageSpeedStrategyResult {
  return {
    strategy,
    available: false,
    unavailableReason: reason,
    performanceScore: null,
    accessibilityScore: null,
    bestPracticesScore: null,
    seoScore: null,
    coreWebVitals: {
      lcpMs: null,
      cls: null,
      inpMs: null,
      fcpMs: null,
      ttfbMs: null,
      speedIndexMs: null,
    },
    opportunities: [],
  };
}

async function fetchStrategy(
  targetUrl: string,
  strategy: "mobile" | "desktop"
): Promise<PageSpeedStrategyResult> {
  const params = new URLSearchParams();
  params.set("url", targetUrl);
  params.set("strategy", strategy);
  params.append("category", "performance");
  params.append("category", "accessibility");
  params.append("category", "best-practices");
  params.append("category", "seo");

  if (isPageSpeedKeyConfigured()) {
    params.set("key", process.env.PAGESPEED_API_KEY!);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);

  try {
    const res = await fetch(`${PSI_ENDPOINT}?${params.toString()}`, {
      method: "GET",
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      let detail = `Google PageSpeed Insights API returned HTTP ${res.status}.`;
      if (res.status === 429) {
        detail =
          "Google PageSpeed API rate limit reached. Add PAGESPEED_API_KEY to .env.local for reliable quota.";
      }
      return unavailableResult(strategy, detail);
    }

    const data = await res.json();
    const lighthouse = data?.lighthouseResult;
    const categories = lighthouse?.categories ?? {};
    const audits = lighthouse?.audits ?? {};
    const loadingExp = data?.loadingExperience?.metrics ?? {};

    const opportunities = Object.entries(audits)
      .filter(([, val]) => {
        const audit = val as Record<string, unknown>;
        return (
          audit?.details &&
          (audit.details as Record<string, unknown>).type === "opportunity" &&
          typeof audit.score === "number" &&
          audit.score < 0.9
        );
      })
      .map(([id, val]) => {
        const audit = val as Record<string, unknown>;
        return {
          id,
          title: typeof audit.title === "string" ? audit.title : id,
          description: typeof audit.description === "string" ? audit.description : "",
          displayValue: typeof audit.displayValue === "string" ? audit.displayValue : null,
          score: toScore100(audit.score),
        };
      })
      .slice(0, 8);

    const inpField = toNumeric(loadingExp?.INTERACTION_TO_NEXT_PAINT?.percentile);
    const inpLab = toNumeric(audits?.["interaction-to-next-paint"]?.numericValue);

    return {
      strategy,
      available: true,
      performanceScore: toScore100(categories?.performance?.score),
      accessibilityScore: toScore100(categories?.accessibility?.score),
      bestPracticesScore: toScore100(categories?.["best-practices"]?.score),
      seoScore: toScore100(categories?.seo?.score),
      coreWebVitals: {
        lcpMs:
          toNumeric(audits?.["largest-contentful-paint"]?.numericValue) ??
          toNumeric(loadingExp?.LARGEST_CONTENTFUL_PAINT_MS?.percentile),
        cls:
          toNumeric(audits?.["cumulative-layout-shift"]?.numericValue) ??
          (typeof loadingExp?.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile === "number"
            ? loadingExp.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100
            : null),
        inpMs: inpField ?? inpLab,
        fcpMs: toNumeric(audits?.["first-contentful-paint"]?.numericValue),
        ttfbMs: toNumeric(audits?.["server-response-time"]?.numericValue),
        speedIndexMs: toNumeric(audits?.["speed-index"]?.numericValue),
      },
      opportunities,
    };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return unavailableResult(strategy, "PageSpeed Insights request timed out after 30s.");
    }
    return unavailableResult(
      strategy,
      "Unable to reach Google PageSpeed Insights API right now."
    );
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches real Google PageSpeed Insights data for both mobile and desktop.
 * Never fabricates scores when the API is unavailable.
 */
export async function runPageSpeedAudit(targetUrl: string): Promise<PageSpeedAuditResult> {
  const [mobile, desktop] = await Promise.all([
    fetchStrategy(targetUrl, "mobile"),
    fetchStrategy(targetUrl, "desktop"),
  ]);

  return {
    mobile,
    desktop,
    fetchedAt: new Date().toISOString(),
  };
}
