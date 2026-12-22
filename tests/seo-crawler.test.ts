import { describe, expect, it } from "vitest";
import { analyzeHtmlDocument } from "../src/lib/audit/seo-crawler";

describe("SEO HTML crawler analyzer", () => {
  it("flags critical missing title, viewport, H1, HTTPS, and alt tags", () => {
    const html = `
      <html>
        <head><meta name="robots" content="noindex" /></head>
        <body>
          <img src="/dish.jpg" />
          <p>Welcome</p>
        </body>
      </html>
    `;

    const result = analyzeHtmlDocument(html, {
      fetchedUrl: "http://example.com/",
      finalUrl: "http://example.com/",
      statusCode: 200,
      responseTimeMs: 250,
      robotsTxt: { available: false, status: 404, url: "http://example.com/robots.txt" },
      sitemapXml: { available: false, status: 404, url: "http://example.com/sitemap.xml" },
    });

    const codes = result.issues.map((i) => i.code);
    expect(codes).toContain("https_missing");
    expect(codes).toContain("title_missing");
    expect(codes).toContain("meta_description_missing");
    expect(codes).toContain("h1_missing");
    expect(codes).toContain("viewport_missing");
    expect(codes).toContain("img_alt_missing");
    expect(codes).toContain("robots_noindex");
    expect(codes).toContain("sitemap_missing");
    expect(result.mobileFriendly).toBe(false);
    expect(result.seoScore).toBeLessThan(40);
  });

  it("extracts JSON-LD schema types cleanly", () => {
    const html = `
      <html>
        <head>
          <title>Cafe Aroma — Fresh Coffee & Bakery in Hyderabad</title>
          <meta name="description" content="Visit Cafe Aroma in Hyderabad for freshly brewed coffee, cakes, and snacks. Open daily 8 AM to 10 PM with cozy seating." />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <link rel="canonical" href="https://cafearoma.in/" />
          <script type="application/ld+json">
            {"@context":"https://schema.org","@type":"CafeOrCoffeeShop","name":"Cafe Aroma"}
          </script>
        </head>
        <body>
          <h1>Cafe Aroma Hyderabad</h1>
          <h2>Coffee Menu</h2>
          <img src="/latte.webp" alt="Fresh latte" width="400" height="400" />
          <a href="/menu">Menu</a>
          <a href="/about">About</a>
        </body>
      </html>
    `;

    const result = analyzeHtmlDocument(html, {
      fetchedUrl: "https://cafearoma.in/",
      finalUrl: "https://cafearoma.in/",
      statusCode: 200,
      responseTimeMs: 110,
      robotsTxt: { available: true, status: 200, url: "https://cafearoma.in/robots.txt" },
      sitemapXml: { available: true, status: 200, url: "https://cafearoma.in/sitemap.xml" },
    });

    expect(result.structuredData.hasJsonLd).toBe(true);
    expect(result.structuredData.schemaTypes).toContain("CafeOrCoffeeShop");
    expect(result.seoScore).toBeGreaterThanOrEqual(90);
  });
});
