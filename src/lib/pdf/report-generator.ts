import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { AuditRecord } from "@/lib/audit/types";
import { formatDate, formatMetricMs, formatScore } from "@/lib/utils";

/**
 * Sanitizes text for StandardFonts (WinAnsi encoding) so pdf-lib never crashes
 * on non-Latin glyphs (e.g., Telugu script, emoji, currency symbol ₹).
 */
function toSafePdfText(input: string | null | undefined): string {
  if (!input) return "";
  return input
    .replace(/₹/g, "INR ")
    .replace(/[—–]/g, "-")
    .replace(/[•·]/g, "*")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function wrapText(text: string, maxChars: number): string[] {
  const safe = toSafePdfText(text);
  if (!safe) return [];
  const words = safe.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length <= maxChars) {
      current = (current + " " + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateAuditPdf(audit: AuditRecord): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 42;
  let page: PDFPage = pdf.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin + 30) {
      page = pdf.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
  };

  const drawText = (
    text: string,
    opts: { size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; maxChars?: number; indent?: number } = {}
  ) => {
    const size = opts.size ?? 10;
    const f = opts.font ?? font;
    const color = opts.color ?? rgb(0.12, 0.16, 0.24);
    const indent = opts.indent ?? 0;
    const maxChars = opts.maxChars ?? Math.floor((pageWidth - margin * 2 - indent) / (size * 0.52));
    const lines = wrapText(text, maxChars);
    for (const line of lines) {
      ensureSpace(size + 5);
      page.drawText(line, { x: margin + indent, y, size, font: f, color });
      y -= size + 4.5;
    }
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(34);
    y -= 10;
    page.drawRectangle({
      x: margin,
      y: y - 4,
      width: pageWidth - margin * 2,
      height: 22,
      color: rgb(0.95, 0.96, 1),
    });
    page.drawText(toSafePdfText(title), {
      x: margin + 8,
      y: y + 2,
      size: 11.5,
      font: bold,
      color: rgb(0.16, 0.18, 0.45),
    });
    y -= 24;
  };

  // Header Banner
  page.drawRectangle({
    x: 0,
    y: pageHeight - 108,
    width: pageWidth,
    height: 108,
    color: rgb(0.04, 0.07, 0.16),
  });
  page.drawText("MARKETMATE AI", {
    x: margin,
    y: pageHeight - 40,
    size: 13,
    font: bold,
    color: rgb(0.65, 0.55, 0.98),
  });
  page.drawText("Digital Marketing Audit Report", {
    x: margin,
    y: pageHeight - 66,
    size: 22,
    font: bold,
    color: rgb(1, 1, 1),
  });
  page.drawText(
    toSafePdfText(`${audit.business_name} | ${audit.website_url}`),
    {
      x: margin,
      y: pageHeight - 88,
      size: 10,
      font,
      color: rgb(0.8, 0.85, 0.95),
    }
  );
  y = pageHeight - 130;

  // Business Details
  drawText(`Business: ${audit.business_name} (${audit.business_type})`, { size: 10, font: bold });
  if (audit.city) drawText(`Location: ${audit.city}`, { size: 9.5 });
  drawText(`Audit Date: ${formatDate(audit.created_at)} | Status: ${audit.status.toUpperCase()}`, { size: 9.5 });
  y -= 6;

  // Score Summary Grid
  drawSectionHeading("1. Digital Health Scores");
  const scoreRows = [
    ["Overall Health Score", formatScore(audit.overall_score)],
    ["Website SEO Score", formatScore(audit.seo_score)],
    ["Performance Score (PageSpeed)", formatScore(audit.performance_score)],
    ["Accessibility Score", formatScore(audit.accessibility_score)],
    ["Best Practices Score", formatScore(audit.best_practices_score)],
    ["Local SEO (GBP — Phase 2)", formatScore(audit.local_seo_score)],
    ["Social Media (Phase 2)", formatScore(audit.social_score)],
  ];

  for (const [label, value] of scoreRows) {
    ensureSpace(16);
    page.drawText(toSafePdfText(label), {
      x: margin + 6,
      y,
      size: 9.5,
      font,
      color: rgb(0.2, 0.25, 0.35),
    });
    page.drawText(toSafePdfText(value), {
      x: pageWidth - margin - 130,
      y,
      size: 9.5,
      font: bold,
      color: value === "Data unavailable" ? rgb(0.5, 0.54, 0.6) : rgb(0.12, 0.16, 0.28),
    });
    y -= 15;
  }

  if (audit.score_breakdown?.explanation) {
    y -= 2;
    drawText(`Scoring Note: ${audit.score_breakdown.explanation}`, {
      size: 8.5,
      color: rgb(0.38, 0.43, 0.52),
    });
  }

  // PageSpeed Metrics
  drawSectionHeading("2. Website Performance & Core Web Vitals");
  if (audit.pagespeed_data?.mobile?.available || audit.pagespeed_data?.desktop?.available) {
    const m = audit.pagespeed_data.mobile;
    const d = audit.pagespeed_data.desktop;
    drawText(
      `Mobile — Perf: ${formatScore(m.performanceScore)}, LCP: ${formatMetricMs(m.coreWebVitals.lcpMs)}, CLS: ${m.coreWebVitals.cls ?? "Data unavailable"}, INP: ${formatMetricMs(m.coreWebVitals.inpMs)}`,
      { size: 9.5 }
    );
    drawText(
      `Desktop — Perf: ${formatScore(d.performanceScore)}, LCP: ${formatMetricMs(d.coreWebVitals.lcpMs)}, CLS: ${d.coreWebVitals.cls ?? "Data unavailable"}, INP: ${formatMetricMs(d.coreWebVitals.inpMs)}`,
      { size: 9.5 }
    );
  } else {
    drawText(
      audit.pagespeed_data?.mobile?.unavailableReason ||
        "Google PageSpeed Insights data was unavailable for this audit.",
      { size: 9.5, color: rgb(0.45, 0.48, 0.55) }
    );
  }

  // SEO Findings
  drawSectionHeading("3. Website SEO Findings");
  const issues = (audit.seo_data?.issues ?? []).filter((i) => i.severity !== "pass");
  if (issues.length === 0) {
    drawText("No major SEO issues were detected in the automated HTML scan.", { size: 9.5 });
  } else {
    for (const issue of issues.slice(0, 18)) {
      ensureSpace(38);
      drawText(`[${issue.severity.toUpperCase()}] ${issue.title}`, {
        size: 9.5,
        font: bold,
        color:
          issue.severity === "critical"
            ? rgb(0.75, 0.12, 0.2)
            : issue.severity === "high"
              ? rgb(0.78, 0.35, 0.05)
              : rgb(0.2, 0.25, 0.4),
      });
      drawText(`Finding: ${issue.description}`, { size: 8.8, indent: 10 });
      drawText(`Fix: ${issue.howToFix}`, { size: 8.8, indent: 10, color: rgb(0.2, 0.38, 0.28) });
      y -= 4;
    }
  }

  // AI Recommendations & Action Plan
  drawSectionHeading("4. Priority Recommendations & 30-Day Action Plan");
  if (audit.ai_recommendations) {
    drawText(`Executive Summary (${audit.ai_source === "openai" ? "OpenAI" : "Rule-Based Engine"}):`, {
      size: 9.5,
      font: bold,
    });
    drawText(audit.ai_recommendations.summaryEn, { size: 9, indent: 6 });
    y -= 4;

    if (audit.ai_recommendations.topPriorityEn?.length) {
      drawText("Top Priorities:", { size: 9.5, font: bold });
      audit.ai_recommendations.topPriorityEn.forEach((p, idx) => {
        drawText(`${idx + 1}. ${p}`, { size: 9, indent: 10 });
      });
      y -= 4;
    }

    if (audit.ai_recommendations.actionPlan30DaysEn?.length) {
      drawText("30-Day Action Plan:", { size: 9.5, font: bold });
      for (const week of audit.ai_recommendations.actionPlan30DaysEn) {
        drawText(`${week.week} - ${week.focus}`, { size: 9, font: bold, indent: 6 });
        for (const task of week.tasks) {
          drawText(`* ${task}`, { size: 8.8, indent: 16 });
        }
      }
    }

    y -= 4;
    drawText(
      "Note: Full Telugu explanations are available interactively inside the MarketMate AI web dashboard.",
      { size: 8, color: rgb(0.45, 0.48, 0.55) }
    );
  } else {
    drawText("AI recommendations are unavailable for this report.", { size: 9.5 });
  }

  // Footer on every page
  const pages = pdf.getPages();
  pages.forEach((p, index) => {
    p.drawText(
      toSafePdfText(
        `Generated by MarketMate AI | Real data only - unavailable metrics are never fabricated | Page ${index + 1} of ${pages.length}`
      ),
      {
        x: margin,
        y: 22,
        size: 7.5,
        font,
        color: rgb(0.5, 0.54, 0.62),
      }
    );
  });

  return pdf.save();
}
