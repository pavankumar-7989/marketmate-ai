import type {
  PageSpeedAuditResult,
  ScoreBreakdown,
  SeoAuditResult,
} from "./types";

function averageAvailable(values: Array<number | null | undefined>): number | null {
  const nums = values.filter((v): v is number => typeof v === "number" && !Number.isNaN(v));
  if (nums.length === 0) return null;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100;
}

/**
 * Computes transparent, null-safe category scores and an overall Digital Health Score.
 *
 * Rules:
 * - Unavailable data is ALWAYS null (never 0).
 * - Overall score is computed ONLY when at least 2 core real categories are available.
 * - Weights are re-normalized across available categories so missing data does not unfairly drag the score.
 */
export function computeScores(params: {
  seoData: SeoAuditResult | null;
  pageSpeedData: PageSpeedAuditResult | null;
  localSeoScore?: number | null;
  socialScore?: number | null;
}): ScoreBreakdown {
  const { seoData, pageSpeedData, localSeoScore = null, socialScore = null } = params;

  const seoScore = seoData ? seoData.seoScore : null;

  const performanceScore = pageSpeedData
    ? averageAvailable([
        pageSpeedData.mobile.performanceScore,
        pageSpeedData.desktop.performanceScore,
      ])
    : null;

  const accessibilityScore = pageSpeedData
    ? averageAvailable([
        pageSpeedData.mobile.accessibilityScore,
        pageSpeedData.desktop.accessibilityScore,
      ])
    : null;

  const bestPracticesScore = pageSpeedData
    ? averageAvailable([
        pageSpeedData.mobile.bestPracticesScore,
        pageSpeedData.desktop.bestPracticesScore,
      ])
    : null;

  const coreEntries = [
    { key: "seo", score: seoScore, weight: 0.35 },
    { key: "performance", score: performanceScore, weight: 0.35 },
    { key: "accessibility", score: accessibilityScore, weight: 0.15 },
    { key: "bestPractices", score: bestPracticesScore, weight: 0.15 },
  ];

  const availableCore = coreEntries.filter((c) => c.score !== null);

  let overallScore: number | null = null;
  let overallStatus: "computed" | "insufficient_data" = "insufficient_data";
  let explanation = "";

  if (availableCore.length >= 2) {
    const totalWeight = availableCore.reduce((sum, c) => sum + c.weight, 0);
    const weighted = availableCore.reduce(
      (sum, c) => sum + (c.score as number) * (c.weight / totalWeight),
      0
    );
    overallScore = Math.round(weighted * 100) / 100;
    overallStatus = "computed";
    const labels = availableCore.map((c) => {
      const pct = Math.round((c.weight / totalWeight) * 100);
      return `${c.key === "bestPractices" ? "Best Practices" : c.key[0].toUpperCase() + c.key.slice(1)} (${pct}%)`;
    });
    explanation = `Computed from real available data using re-normalized weights: ${labels.join(", ")}. Unavailable categories are excluded rather than counted as zero.`;
  } else if (availableCore.length === 1) {
    overallStatus = "insufficient_data";
    explanation = `Only ${availableCore[0].key.toUpperCase()} returned real data. Overall score requires at least 2 real categories (e.g., SEO + PageSpeed) so you never get a misleading headline number.`;
  } else {
    overallStatus = "insufficient_data";
    explanation = "Insufficient real data was returned to calculate an overall digital health score.";
  }

  return {
    overallScore,
    overallStatus,
    explanation,
    categories: {
      seo: {
        score: seoScore,
        weight: 35,
        available: seoScore !== null,
        calculationMethod:
          "Starts at 100 and deducts weighted points for real defects found in HTML/technical crawl (critical -18, high -11, medium -6, low -3).",
      },
      performance: {
        score: performanceScore,
        weight: 35,
        available: performanceScore !== null,
        calculationMethod:
          "Average of Google PageSpeed Insights mobile and desktop Performance scores (uses whichever strategy succeeded if only one returned).",
      },
      accessibility: {
        score: accessibilityScore,
        weight: 15,
        available: accessibilityScore !== null,
        calculationMethod:
          "Average of Google PageSpeed Insights mobile and desktop Accessibility scores.",
      },
      bestPractices: {
        score: bestPracticesScore,
        weight: 15,
        available: bestPracticesScore !== null,
        calculationMethod:
          "Average of Google PageSpeed Insights mobile and desktop Best Practices scores.",
      },
      localSeo: {
        score: localSeoScore,
        weight: 0,
        available: localSeoScore !== null,
        calculationMethod:
          "Calculated separately in Phase 2 from user-provided Google Business Profile details.",
      },
      social: {
        score: socialScore,
        weight: 0,
        available: socialScore !== null,
        calculationMethod:
          "Calculated separately in Phase 2 from publicly accessible social profile details.",
      },
    },
  };
}
