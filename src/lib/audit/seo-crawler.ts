import * as cheerio from "cheerio";
import { safeFetch } from "@/lib/security/url-validator";
import type { AuditIssue, BrokenLinkEntry, SeoAuditResult } from "./types";

const LINK_CHECK_LIMIT = 12;
const LINK_CONCURRENCY = 4;

/**
 * Pure HTML analysis function (exported separately so unit tests can exercise it
 * without making network calls).
 */
export function analyzeHtmlDocument(
  html: string,
  meta: {
    fetchedUrl: string;
    finalUrl: string;
    statusCode: number;
    responseTimeMs: number;
    robotsTxt: { available: boolean; status: number | null; url: string };
    sitemapXml: { available: boolean; status: number | null; url: string };
    brokenInternal?: BrokenLinkEntry[];
    brokenExternal?: BrokenLinkEntry[];
    checkedLinksCount?: number;
  }
): SeoAuditResult {
  const $ = cheerio.load(html);
  const issues: AuditIssue[] = [];
  const https = meta.finalUrl.toLowerCase().startsWith("https://");

  // 1. HTTPS
  if (https) {
    issues.push({
      category: "seo",
      code: "https_enabled",
      title: "HTTPS security is enabled",
      description: "Your website loads over a secure HTTPS connection.",
      severity: "pass",
      whyItMatters: "Google prioritizes HTTPS sites and browsers warn visitors away from insecure HTTP pages.",
      howToFix: "No action needed. Keep your SSL certificate renewing automatically.",
    });
  } else {
    issues.push({
      category: "seo",
      code: "https_missing",
      title: "Website does not use HTTPS",
      description: `The page loaded over insecure HTTP (${meta.finalUrl}).`,
      severity: "critical",
      whyItMatters: "Visitors see a 'Not Secure' warning, hurting customer trust, online orders, and Google rankings.",
      howToFix: "Install a free SSL certificate (e.g., Let's Encrypt or Cloudflare) and redirect all HTTP traffic to HTTPS.",
      exampleCode: `https://yourbusiness.com  (301 redirect from http://yourbusiness.com)`,
    });
  }

  // 2. Title tag
  const titleText = $("title").first().text().trim() || null;
  const titleLength = titleText ? titleText.length : 0;
  let titleStatus: "good" | "warning" | "missing" = "good";

  if (!titleText) {
    titleStatus = "missing";
    issues.push({
      category: "seo",
      code: "title_missing",
      title: "Missing page title (<title>)",
      description: "No <title> tag was found on the homepage.",
      severity: "critical",
      whyItMatters: "The title tag is the clickable headline in Google Search results and strongly influences rankings and clicks.",
      howToFix: "Add a clear, unique title (30-60 characters) containing your business name, main service, and city.",
      exampleCode: `<title>Royal Spice Biryani | Best Hyderabadi Biryani in Anantapur</title>`,
    });
  } else if (titleLength < 30 || titleLength > 65) {
    titleStatus = "warning";
    issues.push({
      category: "seo",
      code: "title_length",
      title: titleLength < 30 ? "Page title is too short" : "Page title may get truncated in Google",
      description: `Current title is ${titleLength} characters: "${titleText.slice(0, 80)}${titleLength > 80 ? "..." : ""}"`,
      severity: "medium",
      whyItMatters: "Titles between 30 and 60 characters display cleanly in search results without cutting off key words.",
      howToFix: "Aim for 30-60 characters. Put your core offering and city near the front.",
      exampleCode: `<title>Cafe Aroma — Fresh Coffee & Bakery in Hyderabad</title>`,
    });
  } else {
    issues.push({
      category: "seo",
      code: "title_good",
      title: "Page title length is well-optimized",
      description: `Title is ${titleLength} characters: "${titleText}"`,
      severity: "pass",
      whyItMatters: "A clear, concise title helps both customers and search engines understand your business.",
      howToFix: "No action needed. Make sure it names your main product/service and location.",
    });
  }

  // 3. Meta description
  const metaDesc =
    $('meta[name="description" i]').attr("content")?.trim() || null;
  const metaDescLen = metaDesc ? metaDesc.length : 0;
  let metaDescStatus: "good" | "warning" | "missing" = "good";

  if (!metaDesc) {
    metaDescStatus = "missing";
    issues.push({
      category: "seo",
      code: "meta_description_missing",
      title: "Missing meta description",
      description: "No meta description tag was found.",
      severity: "high",
      whyItMatters: "Google shows this short summary below your title. Without it, Google pulls random text that may not attract customers.",
      howToFix: "Write a compelling 120-160 character summary explaining what you offer, where you are located, and a clear call to action.",
      exampleCode: `<meta name="description" content="Visit Spice Garden in Anantapur for authentic dum biryani, family dining, and fast takeaway. Open daily 12 PM – 11 PM. Book or order now." />`,
    });
  } else if (metaDescLen < 70 || metaDescLen > 165) {
    metaDescStatus = "warning";
    issues.push({
      category: "seo",
      code: "meta_description_length",
      title: metaDescLen < 70 ? "Meta description is too short" : "Meta description is too long",
      description: `Current meta description is ${metaDescLen} characters.`,
      severity: "low",
      whyItMatters: "Descriptions around 120-160 characters give enough detail without being cut off on mobile or desktop.",
      howToFix: "Tighten or expand your meta description to roughly 120-160 characters with a call to action.",
      exampleCode: `<meta name="description" content="Freshly baked cakes, artisan coffee, and cozy seating in Vijayawada. Order online or visit us today." />`,
    });
  } else {
    issues.push({
      category: "seo",
      code: "meta_description_good",
      title: "Meta description is present and well-sized",
      description: `Meta description is ${metaDescLen} characters.`,
      severity: "pass",
      whyItMatters: "Well-written descriptions improve click-through rates from Google Search.",
      howToFix: "No action needed. Periodically check that seasonal offers or hours stay accurate.",
    });
  }

  // 4. Headings (H1 & H2)
  const h1Texts = $("h1")
    .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
    .get()
    .filter(Boolean);
  const h2Texts = $("h2")
    .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
    .get()
    .filter(Boolean);

  if (h1Texts.length === 0) {
    issues.push({
      category: "seo",
      code: "h1_missing",
      title: "Missing main H1 heading",
      description: "Your page does not contain an <h1> headline.",
      severity: "high",
      whyItMatters: "The H1 tells visitors and search engines the single main topic of the page.",
      howToFix: "Add one visible <h1> headline near the top of your homepage describing what you do and where.",
      exampleCode: `<h1>Authentic Hyderabadi Biryani & Family Dining in Anantapur</h1>`,
    });
  } else if (h1Texts.length > 1) {
    issues.push({
      category: "seo",
      code: "h1_multiple",
      title: `Multiple H1 headings found (${h1Texts.length})`,
      description: `Pages usually work best with a single clear H1. Found: ${h1Texts.slice(0, 3).join(" | ")}`,
      severity: "low",
      whyItMatters: "Multiple H1 tags can dilute your primary topic hierarchy and confuse screen readers.",
      howToFix: "Keep one main <h1> for the hero headline and change section titles to <h2>.",
      exampleCode: `<h1>Main Page Headline</h1>\n<h2>Our Signature Menu</h2>`,
    });
  } else {
    issues.push({
      category: "seo",
      code: "h1_good",
      title: "Single H1 heading found",
      description: `H1: "${h1Texts[0].slice(0, 100)}"`,
      severity: "pass",
      whyItMatters: "A clear single H1 anchors page structure for users and Google.",
      howToFix: "No action needed.",
    });
  }

  if (h2Texts.length === 0) {
    issues.push({
      category: "seo",
      code: "h2_missing",
      title: "No H2 subheadings found",
      description: "Adding H2 headings breaks content into scannable sections.",
      severity: "low",
      whyItMatters: "Customers scanning on phones and Google crawlers both rely on subheadings (e.g., Menu, Reviews, Hours, Location).",
      howToFix: "Use <h2> tags for major homepage sections.",
      exampleCode: `<h2>Popular Dishes</h2>\n<h2>Opening Hours & Location</h2>`,
    });
  }

  // 5. Images & Alt text + optimization indicators
  const imgElements = $("img").toArray();
  const missingAltSamples: string[] = [];
  let missingAltCount = 0;
  let missingDimensions = 0;
  let nonModernFormats = 0;
  let missingLazyLoading = 0;

  for (const el of imgElements) {
    const src = ($(el).attr("src") || $(el).attr("data-src") || "").trim();
    const alt = $(el).attr("alt");
    if (alt === undefined || alt.trim() === "") {
      missingAltCount++;
      if (missingAltSamples.length < 5) {
        missingAltSamples.push(src ? src.slice(0, 80) : "(inline/no src)");
      }
    }
    const width = $(el).attr("width");
    const height = $(el).attr("height");
    if (!width || !height) {
      missingDimensions++;
    }
    if (src && /\.(jpe?g|png|bmp)(\?.*)?$/i.test(src)) {
      nonModernFormats++;
    }
    const loading = ($(el).attr("loading") || "").toLowerCase();
    if (loading !== "lazy" && imgElements.indexOf(el) >= 2) {
      missingLazyLoading++;
    }
  }

  if (imgElements.length > 0 && missingAltCount > 0) {
    issues.push({
      category: "seo",
      code: "img_alt_missing",
      title: `${missingAltCount} image(s) missing alt text`,
      description: `Out of ${imgElements.length} images, ${missingAltCount} have empty or missing alt descriptions.`,
      severity: missingAltCount >= 3 ? "high" : "medium",
      whyItMatters: "Alt text helps Google Image Search index your photos (great for food/product searches) and supports visually impaired visitors.",
      howToFix: "Describe what each image shows clearly in plain English without stuffing keywords.",
      exampleCode: `<img src="/chicken-dum-biryani.webp" alt="Chicken dum biryani served with raita and salan" width="800" height="600" loading="lazy" />`,
    });
  } else if (imgElements.length > 0) {
    issues.push({
      category: "seo",
      code: "img_alt_good",
      title: "All images include alt text",
      description: `Checked ${imgElements.length} image(s); all have descriptive alt attributes.`,
      severity: "pass",
      whyItMatters: "Descriptive alt attributes improve accessibility and image search visibility.",
      howToFix: "No action needed.",
    });
  }

  if (nonModernFormats > 0 || missingDimensions > 2) {
    issues.push({
      category: "seo",
      code: "img_optimization_hints",
      title: "Image optimization opportunities detected",
      description: `${nonModernFormats} image(s) use older JPEG/PNG formats and ${missingDimensions} lack explicit width/height attributes.`,
      severity: "medium",
      whyItMatters: "Unoptimized photos slow down mobile loading, and missing width/height causes layout jumps (poor CLS score).",
      howToFix: "Convert large photos to WebP or AVIF, add width/height attributes, and add loading='lazy' to below-the-fold images.",
      exampleCode: `<img src="/menu-banner.webp" alt="Restaurant dining hall" width="1200" height="675" loading="lazy" />`,
    });
  }

  // 6. Viewport (mobile friendliness)
  const viewportMeta = $('meta[name="viewport" i]').attr("content")?.trim() || null;
  const mobileFriendly = Boolean(
    viewportMeta && viewportMeta.toLowerCase().includes("width=device-width")
  );
  if (!mobileFriendly) {
    issues.push({
      category: "seo",
      code: "viewport_missing",
      title: "Missing mobile-friendly viewport tag",
      description: viewportMeta
        ? `Viewport meta tag may not be responsive: "${viewportMeta}"`
        : "No <meta name=\"viewport\"> tag found.",
      severity: "critical",
      whyItMatters: "Most local customers search on their phones. Without a viewport tag, text appears tiny and forces zooming.",
      howToFix: "Add the standard responsive viewport meta tag inside your HTML <head>.",
      exampleCode: `<meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
    });
  } else {
    issues.push({
      category: "seo",
      code: "viewport_good",
      title: "Mobile viewport tag configured",
      description: `Viewport: "${viewportMeta}"`,
      severity: "pass",
      whyItMatters: "Helps pages scale cleanly on Android phones and tablets.",
      howToFix: "No action needed.",
    });
  }

  // 7. Canonical URL
  const canonicalUrl = $('link[rel="canonical" i]').attr("href")?.trim() || null;
  if (!canonicalUrl) {
    issues.push({
      category: "seo",
      code: "canonical_missing",
      title: "Missing canonical URL tag",
      description: "No <link rel=\"canonical\"> tag was found on this page.",
      severity: "medium",
      whyItMatters: "A canonical tag tells Google which URL version (e.g., www vs non-www, http vs https) is the main one to rank.",
      howToFix: "Add a self-referencing canonical link inside <head>.",
      exampleCode: `<link rel="canonical" href="${meta.finalUrl}" />`,
    });
  } else {
    issues.push({
      category: "seo",
      code: "canonical_good",
      title: "Canonical URL tag is present",
      description: `Canonical points to: ${canonicalUrl}`,
      severity: "pass",
      whyItMatters: "Prevents duplicate URL issues in search indexing.",
      howToFix: "No action needed.",
    });
  }

  // 8. Robots meta tag
  const robotsMeta = $('meta[name="robots" i]').attr("content")?.trim() || null;
  if (robotsMeta && /noindex/i.test(robotsMeta)) {
    issues.push({
      category: "seo",
      code: "robots_noindex",
      title: "Page is blocked from Google Search (noindex)",
      description: `Robots meta tag contains "noindex": "${robotsMeta}"`,
      severity: "critical",
      whyItMatters: "Google will NOT show this page in search results while 'noindex' is set.",
      howToFix: "Remove 'noindex' unless you intentionally want this page hidden from search engines.",
      exampleCode: `<meta name="robots" content="index, follow" />`,
    });
  }

  // 9. Structured data (JSON-LD)
  const schemaTypes: string[] = [];
  $('script[type="application/ld+json" i]').each((_, el) => {
    const raw = $(el).contents().text().trim();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      const collect = (obj: unknown) => {
        if (!obj || typeof obj !== "object") return;
        if (Array.isArray(obj)) {
          obj.forEach(collect);
          return;
        }
        const rec = obj as Record<string, unknown>;
        if (typeof rec["@type"] === "string") {
          schemaTypes.push(rec["@type"]);
        } else if (Array.isArray(rec["@type"])) {
          rec["@type"].forEach((t) => typeof t === "string" && schemaTypes.push(t));
        }
        if (Array.isArray(rec["@graph"])) {
          rec["@graph"].forEach(collect);
        }
      };
      collect(parsed);
    } catch {
      // Malformed JSON-LD ignored without crashing
    }
  });
  const hasJsonLd = schemaTypes.length > 0;
  if (!hasJsonLd) {
    issues.push({
      category: "seo",
      code: "schema_missing",
      title: "No structured data (Schema.org JSON-LD) found",
      description: "Your homepage lacks LocalBusiness or Restaurant JSON-LD markup.",
      severity: "medium",
      whyItMatters: "Structured data helps Google understand your address, phone, opening hours, menu, and price range for richer search results.",
      howToFix: "Add a LocalBusiness or Restaurant JSON-LD script inside <head> with your exact verified business details.",
      exampleCode: `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Restaurant",
  "name": "Your Restaurant Name",
  "servesCuisine": "Indian, Biryani",
  "telephone": "+91-9876543210",
  "priceRange": "INR 200-1000"
}
</script>`,
    });
  } else {
    issues.push({
      category: "seo",
      code: "schema_good",
      title: "Structured data (JSON-LD) detected",
      description: `Found schema type(s): ${[...new Set(schemaTypes)].join(", ")}`,
      severity: "pass",
      whyItMatters: "Helps search engines display richer business information.",
      howToFix: "No action needed. Keep address, hours, and phone up to date.",
    });
  }

  // 10. robots.txt & sitemap.xml
  if (!meta.robotsTxt.available) {
    issues.push({
      category: "seo",
      code: "robots_txt_missing",
      title: "robots.txt file not found",
      description: `Checked ${meta.robotsTxt.url} (status: ${meta.robotsTxt.status ?? "unreachable"}).`,
      severity: "low",
      whyItMatters: "A robots.txt file guides search crawlers and points them to your sitemap.",
      howToFix: "Create a simple robots.txt file at the root of your domain referencing your sitemap.",
      exampleCode: `User-agent: *\nAllow: /\nSitemap: ${new URL("/sitemap.xml", meta.finalUrl).toString()}`,
    });
  } else {
    issues.push({
      category: "seo",
      code: "robots_txt_good",
      title: "robots.txt is accessible",
      description: `Available at ${meta.robotsTxt.url}`,
      severity: "pass",
      whyItMatters: "Search crawlers can cleanly discover crawling rules.",
      howToFix: "No action needed.",
    });
  }

  if (!meta.sitemapXml.available) {
    issues.push({
      category: "seo",
      code: "sitemap_missing",
      title: "XML sitemap not found",
      description: `Checked ${meta.sitemapXml.url} (status: ${meta.sitemapXml.status ?? "unreachable"}).`,
      severity: "medium",
      whyItMatters: "A sitemap helps Google find and index all of your menu, location, and offer pages faster.",
      howToFix: "Generate a sitemap.xml and submit it in Google Search Console.",
      exampleCode: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${meta.finalUrl}</loc></url>\n</urlset>`,
    });
  } else {
    issues.push({
      category: "seo",
      code: "sitemap_good",
      title: "XML sitemap is accessible",
      description: `Available at ${meta.sitemapXml.url}`,
      severity: "pass",
      whyItMatters: "Helps search engines efficiently discover your important pages.",
      howToFix: "No action needed.",
    });
  }

  // 11. Links count & broken links
  const baseOrigin = new URL(meta.finalUrl).origin;
  let internalCount = 0;
  let externalCount = 0;

  $("a[href]").each((_, el) => {
    const href = ($(el).attr("href") || "").trim();
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) {
      return;
    }
    try {
      const resolved = new URL(href, meta.finalUrl);
      if (resolved.origin === baseOrigin) internalCount++;
      else externalCount++;
    } catch {
      // ignore malformed href
    }
  });

  if (internalCount < 2) {
    issues.push({
      category: "seo",
      code: "internal_links_low",
      title: "Very few internal links found",
      description: `Only ${internalCount} internal link(s) detected on the homepage.`,
      severity: "medium",
      whyItMatters: "Internal links guide visitors and Google to your Menu, About, Contact, and Order pages.",
      howToFix: "Add clear navigation and button links to your key pages (Menu, Booking, Contact, Locations).",
      exampleCode: `<nav><a href="/menu">Menu</a> <a href="/contact">Contact & Map</a></nav>`,
    });
  }

  const brokenInternal = meta.brokenInternal ?? [];
  const brokenExternal = meta.brokenExternal ?? [];

  if (brokenInternal.length > 0) {
    issues.push({
      category: "seo",
      code: "broken_internal_links",
      title: `${brokenInternal.length} broken internal link(s) found`,
      description: brokenInternal.map((b) => `${b.url} (${b.status ?? b.error})`).join("; "),
      severity: "high",
      whyItMatters: "Dead links frustrate customers trying to view your menu or book, and waste search crawl budget.",
      howToFix: "Update or remove broken internal URLs, or redirect old URLs to the new pages.",
      exampleCode: `<a href="/menu">View Menu</a> (ensure /menu returns HTTP 200)`,
    });
  }

  if (brokenExternal.length > 0) {
    issues.push({
      category: "seo",
      code: "broken_external_links",
      title: `${brokenExternal.length} broken external link(s) found`,
      description: brokenExternal.map((b) => `${b.url} (${b.status ?? b.error})`).join("; "),
      severity: "medium",
      whyItMatters: "Broken delivery, social, or map links cost real customer orders.",
      howToFix: "Verify all external links (Zomato, Swiggy, Instagram, Maps) open properly.",
    });
  }

  // Word count
  const bodyText = $("body").clone().find("script,style,noscript").remove().end().text();
  const wordCount = bodyText.replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;

  // Transparent SEO Score calculation from actual checks
  const weights: Record<string, number> = {
    critical: 18,
    high: 11,
    medium: 6,
    low: 3,
    pass: 0,
  };
  const totalDeduction = issues.reduce((sum, i) => sum + (weights[i.severity] ?? 0), 0);
  const seoScore = Math.max(0, Math.min(100, Math.round(100 - totalDeduction)));

  const passed = issues.filter((i) => i.severity === "pass").length;
  const failed = issues.filter((i) => i.severity === "critical" || i.severity === "high").length;
  const warnings = issues.filter((i) => i.severity === "medium" || i.severity === "low").length;

  return {
    fetchedUrl: meta.fetchedUrl,
    finalUrl: meta.finalUrl,
    statusCode: meta.statusCode,
    responseTimeMs: meta.responseTimeMs,
    https,
    title: { value: titleText, length: titleLength, status: titleStatus },
    metaDescription: { value: metaDesc, length: metaDescLen, status: metaDescStatus },
    headings: {
      h1Count: h1Texts.length,
      h1Texts: h1Texts.slice(0, 5),
      h2Count: h2Texts.length,
      h2Texts: h2Texts.slice(0, 8),
    },
    images: {
      total: imgElements.length,
      missingAltCount,
      missingAltSamples,
      unoptimizedHints: {
        missingDimensions,
        nonModernFormats,
        missingLazyLoading,
      },
    },
    links: {
      internalCount,
      externalCount,
      checkedCount: meta.checkedLinksCount ?? 0,
      brokenInternal,
      brokenExternal,
    },
    canonicalUrl,
    robotsMeta,
    viewportMeta,
    mobileFriendly,
    structuredData: {
      hasJsonLd,
      schemaTypes: [...new Set(schemaTypes)],
    },
    robotsTxt: meta.robotsTxt,
    sitemapXml: meta.sitemapXml,
    wordCount,
    issues,
    seoScore,
    checksSummary: {
      passed,
      warnings,
      failed,
      total: issues.length,
    },
    auditedAt: new Date().toISOString(),
  };
}

async function checkLinkStatus(
  url: string,
  type: "internal" | "external"
): Promise<BrokenLinkEntry | null> {
  try {
    const res = await safeFetch(url, { method: "HEAD", timeoutMs: 4500, maxRedirects: 3 });
    if (res.status >= 400 && res.status !== 405 && res.status !== 403) {
      return { url, status: res.status, type };
    }
    return null;
  } catch (err) {
    // Only report clear dead links or timeouts softly
    const msg = err instanceof Error ? err.message : "unreachable";
    if (/private|blocked|internal/i.test(msg)) return null;
    return { url, status: null, type, error: msg };
  }
}

async function checkLinksConcurrently(
  urls: Array<{ url: string; type: "internal" | "external" }>
): Promise<{ brokenInternal: BrokenLinkEntry[]; brokenExternal: BrokenLinkEntry[] }> {
  const brokenInternal: BrokenLinkEntry[] = [];
  const brokenExternal: BrokenLinkEntry[] = [];

  for (let i = 0; i < urls.length; i += LINK_CONCURRENCY) {
    const batch = urls.slice(i, i + LINK_CONCURRENCY);
    const results = await Promise.all(batch.map((item) => checkLinkStatus(item.url, item.type)));
    for (const r of results) {
      if (!r) continue;
      if (r.type === "internal") brokenInternal.push(r);
      else brokenExternal.push(r);
    }
  }

  return { brokenInternal, brokenExternal };
}

/**
 * Crawls a public website URL safely (with SSRF checks) and returns a full SEO audit.
 */
export async function runSeoAudit(rawUrl: string): Promise<SeoAuditResult> {
  const mainPage = await safeFetch(rawUrl, { timeoutMs: 12_000, maxBytes: 2 * 1024 * 1024 });

  if (mainPage.status >= 400) {
    throw new Error(`Website returned HTTP ${mainPage.status}. Please check that the site is publicly accessible.`);
  }

  const origin = new URL(mainPage.url).origin;
  const robotsUrl = `${origin}/robots.txt`;
  const sitemapUrl = `${origin}/sitemap.xml`;

  const [robotsRes, sitemapRes] = await Promise.allSettled([
    safeFetch(robotsUrl, { timeoutMs: 5000, maxBytes: 128 * 1024 }),
    safeFetch(sitemapUrl, { timeoutMs: 5000, maxBytes: 256 * 1024 }),
  ]);

  const robotsTxt =
    robotsRes.status === "fulfilled"
      ? {
          available: robotsRes.value.status >= 200 && robotsRes.value.status < 300,
          status: robotsRes.value.status,
          url: robotsUrl,
        }
      : { available: false, status: null, url: robotsUrl };

  const sitemapXml =
    sitemapRes.status === "fulfilled"
      ? {
          available: sitemapRes.value.status >= 200 && sitemapRes.value.status < 300,
          status: sitemapRes.value.status,
          url: sitemapUrl,
        }
      : { available: false, status: null, url: sitemapUrl };

  // Collect a bounded sample of unique links for broken-link checks
  const $ = cheerio.load(mainPage.bodyText);
  const seen = new Set<string>();
  const sampleLinks: Array<{ url: string; type: "internal" | "external" }> = [];

  $("a[href]").each((_, el) => {
    if (sampleLinks.length >= LINK_CHECK_LIMIT) return;
    const href = ($(el).attr("href") || "").trim();
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) {
      return;
    }
    try {
      const resolved = new URL(href, mainPage.url);
      if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return;
      resolved.hash = "";
      const key = resolved.toString();
      if (seen.has(key)) return;
      seen.add(key);
      sampleLinks.push({
        url: key,
        type: resolved.origin === origin ? "internal" : "external",
      });
    } catch {
      // ignore invalid links
    }
  });

  const { brokenInternal, brokenExternal } = await checkLinksConcurrently(sampleLinks);

  return analyzeHtmlDocument(mainPage.bodyText, {
    fetchedUrl: rawUrl,
    finalUrl: mainPage.url,
    statusCode: mainPage.status,
    responseTimeMs: mainPage.responseTimeMs,
    robotsTxt,
    sitemapXml,
    brokenInternal,
    brokenExternal,
    checkedLinksCount: sampleLinks.length,
  });
}
