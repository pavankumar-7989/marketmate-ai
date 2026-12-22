import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { generateAiRecommendations } from "@/lib/ai/recommendations";
import type { AuditRecord } from "@/lib/audit/types";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid audit ID." }, { status: 400 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const rl = checkRateLimit(`ai:${user.id}`, { limit: 10, windowMs: 10 * 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "AI regeneration limit reached. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const { data, error } = await supabase
    .from("audits")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Audit report not found." }, { status: 404 });
  }

  const audit = data as AuditRecord;
  const aiRecommendations = await generateAiRecommendations({
    businessName: audit.business_name,
    businessType: audit.business_type,
    city: audit.city,
    seoData: audit.seo_data,
    pageSpeedData: audit.pagespeed_data,
    scores: audit.score_breakdown,
  });

  const { error: updateErr } = await supabase
    .from("audits")
    .update({
      ai_recommendations: aiRecommendations,
      ai_source: aiRecommendations.source,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (updateErr) {
    return NextResponse.json({ error: "Failed to save AI recommendations." }, { status: 500 });
  }

  return NextResponse.json({ aiRecommendations });
}
