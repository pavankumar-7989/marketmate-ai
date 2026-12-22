import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { validateSafePublicUrl } from "@/lib/security/url-validator";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { runSeoAudit } from "@/lib/audit/seo-crawler";
import { runPageSpeedAudit } from "@/lib/audit/pagespeed";
import { computeScores } from "@/lib/audit/scoring";
import { generateAiRecommendations } from "@/lib/ai/recommendations";

export const maxDuration = 60;

const CreateAuditSchema = z.object({
  businessName: z.string().trim().min(2, "Business name must be at least 2 characters.").max(120),
  businessType: z
    .enum(["restaurant", "cafe", "bakery", "local_shop", "salon", "clinic", "service", "other"])
    .default("restaurant"),
  city: z.string().trim().max(80).optional().default(""),
  websiteUrl: z.string().trim().min(4, "Please enter a valid website URL.").max(300),
});

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured. Please add credentials to .env.local." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database client unavailable." }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized. Please log in." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("audits")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: "Failed to load audit history." }, { status: 500 });
  }

  return NextResponse.json({ audits: data ?? [] });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured. Configure .env.local before running audits." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database client unavailable." }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized. Please log in to start an audit." }, { status: 401 });
  }

  // Per-user rate limit: 8 audits per 10 minutes
  const rl = checkRateLimit(`audit:${user.id}`, { limit: 8, windowMs: 10 * 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many audits in a short time. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = CreateAuditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid audit input." },
      { status: 400 }
    );
  }

  const { businessName, businessType, city, websiteUrl } = parsed.data;

  // Strict SSRF-safe public URL validation
  const urlCheck = await validateSafePublicUrl(websiteUrl);
  if (!urlCheck.valid || !urlCheck.normalizedUrl) {
    return NextResponse.json(
      { error: urlCheck.error ?? "Invalid or unsafe URL." },
      { status: 400 }
    );
  }

  const targetUrl = urlCheck.normalizedUrl;

  // Run real SEO crawl & PageSpeed Insights in parallel
  const [seoSettled, psiSettled] = await Promise.allSettled([
    runSeoAudit(targetUrl),
    runPageSpeedAudit(targetUrl),
  ]);

  const seoData = seoSettled.status === "fulfilled" ? seoSettled.value : null;
  const pageSpeedData = psiSettled.status === "fulfilled" ? psiSettled.value : null;
  const seoError = seoSettled.status === "rejected" ? String(seoSettled.reason?.message ?? seoSettled.reason) : null;

  if (!seoData && !(pageSpeedData?.mobile.available || pageSpeedData?.desktop.available)) {
    return NextResponse.json(
      {
        error:
          seoError ||
          "Could not fetch live data from the website or Google PageSpeed Insights. Please confirm the URL is publicly reachable.",
      },
      { status: 422 }
    );
  }

  const scores = computeScores({ seoData, pageSpeedData });

  const aiRecommendations = await generateAiRecommendations({
    businessName,
    businessType,
    city: city || null,
    seoData,
    pageSpeedData,
    scores,
  });

  const activeIssues = (seoData?.issues ?? []).filter((i) => i.severity !== "pass");
  const criticalCount = activeIssues.filter(
    (i) => i.severity === "critical" || i.severity === "high"
  ).length;

  const hasPsi = Boolean(pageSpeedData?.mobile.available || pageSpeedData?.desktop.available);
  const status = seoData && hasPsi ? "completed" : "partial";

  const { data: inserted, error: insertError } = await supabase
    .from("audits")
    .insert({
      user_id: user.id,
      business_name: businessName,
      business_type: businessType,
      city: city || null,
      website_url: seoData?.finalUrl ?? targetUrl,
      status,
      error_message: seoError,
      overall_score: scores.overallScore,
      seo_score: scores.categories.seo.score,
      performance_score: scores.categories.performance.score,
      accessibility_score: scores.categories.accessibility.score,
      best_practices_score: scores.categories.bestPractices.score,
      local_seo_score: null,
      social_score: null,
      mobile_friendly: seoData ? seoData.mobileFriendly : null,
      issue_count: activeIssues.length,
      critical_issue_count: criticalCount,
      score_breakdown: scores,
      seo_data: seoData,
      pagespeed_data: pageSpeedData,
      ai_recommendations: aiRecommendations,
      ai_source: aiRecommendations.source,
    })
    .select("*")
    .single();

  if (insertError || !inserted) {
    return NextResponse.json(
      { error: "Audit completed, but failed to save to database. Ensure Supabase migrations are applied." },
      { status: 500 }
    );
  }

  // Persist structured issue rows (best-effort)
  if (seoData?.issues?.length) {
    await supabase.from("audit_issues").insert(
      seoData.issues.map((issue) => ({
        audit_id: inserted.id,
        user_id: user.id,
        category: issue.category,
        code: issue.code,
        title: issue.title,
        description: issue.description,
        severity: issue.severity,
        why_it_matters: issue.whyItMatters,
        how_to_fix: issue.howToFix,
        example_code: issue.exampleCode ?? null,
      }))
    );
  }

  return NextResponse.json({ audit: inserted }, { status: 201 });
}
