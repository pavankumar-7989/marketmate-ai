import { describe, expect, it } from "vitest";
import { computeScores } from "../src/lib/audit/scoring";
import { analyzeHtmlDocument } from "../src/lib/audit/seo-crawler";
import type { PageSpeedAuditResult } from "../src/lib/audit/types";

function makeSeo(html = "<html><head><title>Royal Spice Biryani | Authentic Food in Anantapur</title><meta name=\"description\" content=\"Enjoy authentic Hyderabadi dum biryani, family dining, and fast takeaway in Anantapur. Open daily 12 PM to 11 PM for dine-in and online orders.\"/><meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\"/><link rel=\"canonical\" href=\"https://example.com/\"/></head><body><h1>Best Biryani in Anantapur</h1><h2>Our Menu</h2><a href=\"/menu\">Menu</a><a href=\"/contact\">Contact</a></body></html>") {
  return analyzeHtmlDocument(html, {
    fetchedUrl: "https://example.com/",
    finalUrl: "https://example.com/",
    statusCode: 200,
    responseTimeMs: 120,
    robotsTxt: { available: true, status: 200, url: "https://example.com/robots.txt" },
    sitemapXml: { available: true, status: 200, url: "https://example.com/sitemap.xml" },
  });
}

describe("Transparent null-safe scoring", () => {
  it("never returns 0 or computes overall score when only 1 category is available", () => {
    const seo = makeSeo();
    const res = computeScores({ seoData: seo, pageSpeedData: null });
    expect(res.categories.seo.score).toBeGreaterThan(80);
    expect(res.categories.performance.score).toBeNull();
    expect(res.overallScore).toBeNull();
    expect(res.overallStatus).toBe("insufficient_data");
  });

  it("computes overall score when SEO and PageSpeed are available", () => {
    const seo = makeSeo();
    const psi: PageSpeedAuditResult = {
      fetchedAt: new Date().toISOString(),
      mobile: {
        strategy: "mobile",
        available: true,
        performanceScore: 70,
        accessibilityScore: 90,
        bestPracticesScore: 80,
        seoScore: 90,
        coreWebVitals: { lcpMs: 2400, cls: 0.05, inpMs: 150, fcpMs: 1200, ttfbMs: 400, speedIndexMs: 2100 },
        opportunities: [],
      },
      desktop: {
        strategy: "desktop",
        available: true,
        performanceScore: 90,
        accessibilityScore: 94,
        bestPracticesScore: 88,
        seoScore: 95,
        coreWebVitals: { lcpMs: 1100, cls: 0.02, inpMs: 80, fcpMs: 600, ttfbMs: 250, speedIndexMs: 900 },
        opportunities: [],
      },
    };
    const res = computeScores({ seoData: seo, pageSpeedData: psi });
    expect(res.overallStatus).toBe("computed");
    expect(res.overallScore).not.toBeNull();
    expect(res.categories.performance.score).toBe(80);
    expect(res.categories.localSeo.score).toBeNull();
  });
});
