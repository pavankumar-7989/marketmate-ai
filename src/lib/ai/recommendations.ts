import OpenAI from "openai";
import { isOpenAiConfigured } from "@/lib/supabase/env";
import type {
  AiRecommendationsResult,
  AiRecommendationItem,
  PageSpeedAuditResult,
  ScoreBreakdown,
  SeoAuditResult,
} from "@/lib/audit/types";

const TELUGU_CODE_MAP: Record<string, { title: string; why: string; fix: string }> = {
  https_missing: {
    title: "వెబ్‌సైట్‌లో HTTPS భద్రత లేదు.",
    why: "HTTPS లేకపోతే బ్రౌజర్ 'Not Secure' అని చూపుతుంది. ఇది కస్టమర్ల నమ్మకాన్ని మరియు Google ర్యాంకింగ్‌ను తగ్గిస్తుంది.",
    fix: "ఉచిత SSL సర్టిఫికెట్ (Let's Encrypt లేదా Cloudflare) యాక్టివేట్ చేసి HTTP నుండి HTTPS కు రీడైరెక్ట్ చేయండి.",
  },
  title_missing: {
    title: "హోమ్‌పేజీకి Title ట్యాగ్ లేదు.",
    why: "Google సెర్చ్ ఫలితాల్లో మీ వెబ్‌సైట్ పేరు మీద క్లిక్ చేయాలంటే స్పష్టమైన టైటిల్ చాలా ముఖ్యం.",
    fix: "మీ వ్యాపారం పేరు, ప్రధాన వంటకం/సేవ మరియు నగరం పేరుతో 30–60 అక్షరాల టైటిల్ పెట్టండి.",
  },
  title_length: {
    title: "పేజీ Title పొడవు సరిగ్గా లేదు.",
    why: "టైటిల్ చాలా చిన్నగా లేదా పొడవుగా ఉంటే Google లో ముఖ్యమైన పదాలు కట్ అవుతాయి.",
    fix: "30 నుండి 60 అక్షరాల మధ్య స్పష్టమైన టైటిల్ రాయండి.",
  },
  meta_description_missing: {
    title: "Meta Description లేదు.",
    why: "టైటిల్ కింద కనిపించే చిన్న వివరణ లేకపోతే కస్టమర్లు మీ వెబ్‌సైట్‌ను క్లిక్ చేసే అవకాశం తగ్గుతుంది.",
    fix: "మీ ప్రత్యేకత, లొకేషన్ మరియు సమయాలతో 120–160 అక్షరాల వివరణ జోడించండి.",
  },
  meta_description_length: {
    title: "Meta Description పొడవును సరిచేయండి.",
    why: "సరైన పొడవు ఉంటే మొబైల్ మరియు డెస్క్‌టాప్‌లో పూర్తి వివరణ కనిపిస్తుంది.",
    fix: "120–160 అక్షరాల మధ్య ఉండేలా సవరించండి.",
  },
  h1_missing: {
    title: "ప్రధాన H1 హెడ్డింగ్ లేదు.",
    why: "కస్టమర్లకు మరియు Google కు పేజీ యొక్క ముఖ్య ఉద్దేశం H1 ద్వారానే తెలుస్తుంది.",
    fix: "పేజీ పైభాగంలో మీ వ్యాపారం మరియు నగరం పేరుతో ఒక స్పష్టమైన H1 హెడ్డింగ్ పెట్టండి.",
  },
  h1_multiple: {
    title: "ఒకటి కంటే ఎక్కువ H1 హెడ్డింగ్స్ ఉన్నాయి.",
    why: "పేజీకి ఒకే ప్రధాన H1 ఉంటే నిర్మాణం స్పష్టంగా ఉంటుంది.",
    fix: "ప్రధాన హెడ్‌లైన్‌కు మాత్రమే H1 ఉంచి, మిగిలిన సెక్షన్లకు H2 వాడండి.",
  },
  img_alt_missing: {
    title: "కొన్ని ఫోటోలకు Alt టెక్స్ట్ లేదు.",
    why: "ఫోటోల వివరణ (Alt text) ఉంటే Google ఇమేజ్ సెర్చ్‌లో మీ వంటకాలు/ఉత్పత్తులు కనిపిస్తాయి.",
    fix: "ప్రతి ఫోటో ఏమి చూపిస్తుందో చిన్న వాక్యంలో Alt టెక్స్ట్ రాయండి.",
  },
  img_optimization_hints: {
    title: "ఫోటోల వేగాన్ని మెరుగుపరచవచ్చు.",
    why: "పెద్ద ఫోటోల వల్ల మొబైల్‌లో వెబ్‌సైట్ నెమ్మదిగా లోడ్ అవుతుంది.",
    fix: "ఫోటోలను WebP ఫార్మాట్‌లోకి మార్చి width, height మరియు lazy loading జోడించండి.",
  },
  viewport_missing: {
    title: "మొబైల్-ఫ్రెండ్లీ Viewport ట్యాగ్ లేదు.",
    why: "చాలా మంది కస్టమర్లు ఫోన్‌లో వెతుకుతారు. ఈ ట్యాగ్ లేకపోతే పేజీ చాలా చిన్నగా కనిపిస్తుంది.",
    fix: "<head> లో width=device-width viewport ట్యాగ్ జోడించండి.",
  },
  canonical_missing: {
    title: "Canonical URL ట్యాగ్ లేదు.",
    why: "డూప్లికేట్ URL సమస్యలు రాకుండా Google కు సరైన ప్రధాన పేజీని సూచిస్తుంది.",
    fix: "హోమ్‌పేజీ <head> లో canonical లింక్ జోడించండి.",
  },
  robots_noindex: {
    title: "పేజీ Google సెర్చ్ నుండి బ్లాక్ చేయబడింది (noindex).",
    why: "noindex ఉన్నంత వరకు మీ పేజీ Google ఫలితాల్లో కనిపించదు.",
    fix: "అవసరం లేకపోతే noindex తొలగించి index, follow పెట్టండి.",
  },
  schema_missing: {
    title: "Structured Data (JSON-LD) లేదు.",
    why: "మీ చిరునామా, ఫోన్ నంబర్ మరియు ఓపెనింగ్ టైమ్స్ Google కు స్పష్టంగా అర్థమవ్వడానికి ఇది ఉపయోగపడుతుంది.",
    fix: "LocalBusiness లేదా Restaurant JSON-LD కోడ్ జోడించండి.",
  },
  robots_txt_missing: {
    title: "robots.txt ఫైల్ కనిపించలేదు.",
    why: "Google క్రాలర్లు మీ సైట్‌ను సులభంగా స్కాన్ చేయడానికి ఇది సహాయపడుతుంది.",
    fix: "రూట్ ఫోల్డర్‌లో robots.txt ఫైల్ సృష్టించి Sitemap లింక్ ఇవ్వండి.",
  },
  sitemap_missing: {
    title: "XML Sitemap కనిపించలేదు.",
    why: "మీ మెను మరియు ముఖ్య పేజీలను Google త్వరగా కనుగొనడానికి Sitemap అవసరం.",
    fix: "sitemap.xml తయారు చేసి Google Search Console లో సబ్మిట్ చేయండి.",
  },
  internal_links_low: {
    title: "ఇంటర్నల్ లింకులు చాలా తక్కువగా ఉన్నాయి.",
    why: "మెను, కాంటాక్ట్, బుకింగ్ పేజీలకు లింకులు ఉంటే కస్టమర్లకు సులభంగా ఉంటుంది.",
    fix: "హోమ్‌పేజీలో ప్రధాన పేజీలకు స్పష్టమైన లింకులు జోడించండి.",
  },
  broken_internal_links: {
    title: "కొన్ని ఇంటర్నల్ లింకులు పని చేయడం లేదు.",
    why: "పని చేయని లింకుల వల్ల కస్టమర్లు మెను లేదా ఆర్డర్ పేజీకి వెళ్లలేకపోతారు.",
    fix: "పని చేయని లింకులను వెంటనే సరిచేయండి లేదా తొలగించండి.",
  },
  broken_external_links: {
    title: "కొన్ని బయటి లింకులు పని చేయడం లేదు.",
    why: "స్విగ్గీ, జొమాటో లేదా మ్యాప్ లింకులు పని చేయకపోతే ఆర్డర్లు కోల్పోవచ్చు.",
    fix: "ప్రతి ఎక్స్‌టర్నల్ లింక్ సరైన పేజీని తెరుస్తోందో లేదో తనిఖీ చేయండి.",
  },
};

function buildGlossary() {
  return {
    glossaryEn: [
      { term: "SEO", meaning: "Making your website easier for Google to understand so more local customers find you." },
      { term: "Meta Description", meaning: "The short 1–2 line summary shown below your website title in Google Search results." },
      { term: "LCP (Largest Contentful Paint)", meaning: "How quickly the biggest visible photo or headline finishes loading on a phone." },
      { term: "CLS (Cumulative Layout Shift)", meaning: "Whether buttons or text unexpectedly jump around while the page is still loading." },
      { term: "INP (Interaction to Next Paint)", meaning: "How fast your site reacts when a customer taps a menu or order button." },
    ],
    glossaryTe: [
      { term: "SEO", meaning: "స్థానిక కస్టమర్లు Google లో సులభంగా కనుగొనేలా మీ వెబ్‌సైట్‌ను మెరుగుపరచడం." },
      { term: "Meta Description", meaning: "Google సెర్చ్‌లో మీ వెబ్‌సైట్ పేరు కింద కనిపించే చిన్న వివరణ." },
      { term: "LCP", meaning: "ఫోన్‌లో మీ ప్రధాన ఫోటో లేదా హెడ్‌లైన్ ఎంత త్వరగా లోడ్ అవుతుందో చూపే వేగం." },
      { term: "CLS", meaning: "పేజీ లోడ్ అవుతున్నప్పుడు బటన్లు లేదా టెక్స్ట్ జారిపోకుండా స్థిరంగా ఉన్నాయా అనే కొలత." },
      { term: "INP", meaning: "కస్టమర్ బటన్ నొక్కినప్పుడు వెబ్‌సైట్ ఎంత త్వరగా స్పందిస్తుందో చూపే వేగం." },
    ],
  };
}

/**
 * Deterministic, strictly grounded recommendation builder used when OPENAI_API_KEY
 * is not configured or if the OpenAI request fails. Never invents data.
 */
export function buildRuleBasedRecommendations(params: {
  businessName: string;
  businessType: string;
  city: string | null;
  seoData: SeoAuditResult | null;
  pageSpeedData: PageSpeedAuditResult | null;
  scores: ScoreBreakdown;
}): AiRecommendationsResult {
  const { businessName, city, seoData, pageSpeedData, scores } = params;
  const severityRank: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };

  const activeIssues = (seoData?.issues ?? [])
    .filter((i) => i.severity !== "pass")
    .sort((a, b) => (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9));

  const recommendations: AiRecommendationItem[] = activeIssues.slice(0, 10).map((issue, idx) => {
    const te = TELUGU_CODE_MAP[issue.code];
    const timeframe: "Immediate" | "This Week" | "This Month" =
      issue.severity === "critical"
        ? "Immediate"
        : issue.severity === "high"
          ? "This Week"
          : "This Month";

    return {
      priority: idx + 1,
      severity: issue.severity as "critical" | "high" | "medium" | "low",
      category: issue.category,
      issueTitle: issue.title,
      explanationEn: issue.description,
      explanationTe: te?.title ?? `${issue.title} (దయచేసి ఆంగ్ల వివరణను కూడా చూడండి.)`,
      whyItMattersEn: issue.whyItMatters,
      whyItMattersTe: te?.why ?? issue.whyItMatters,
      fixStepsEn: [issue.howToFix],
      fixStepsTe: [te?.fix ?? issue.howToFix],
      example: issue.exampleCode ?? null,
      timeframe,
    };
  });

  // Add real PageSpeed opportunity recommendations if available
  const mobileOpps = pageSpeedData?.mobile.opportunities ?? [];
  if (mobileOpps.length > 0 && recommendations.length < 12) {
    const topOpp = mobileOpps[0];
    recommendations.push({
      priority: recommendations.length + 1,
      severity: (pageSpeedData?.mobile.performanceScore ?? 100) < 50 ? "high" : "medium",
      category: "performance",
      issueTitle: `Mobile Speed: ${topOpp.title}`,
      explanationEn: `Google PageSpeed flagged "${topOpp.title}"${topOpp.displayValue ? ` (${topOpp.displayValue})` : ""} on mobile.`,
      explanationTe: `మొబైల్ వేగానికి సంబంధించి "${topOpp.title}" అనే లోపాన్ని Google PageSpeed గుర్తించింది.`,
      whyItMattersEn: "Faster mobile loading keeps visitors from leaving before seeing your menu or contact details.",
      whyItMattersTe: "వెబ్‌సైట్ మొబైల్‌లో వేగంగా తెరుచుకుంటే కస్టమర్లు మెను మరియు చిరునామాను వెంటనే చూడగలరు.",
      fixStepsEn: ["Compress large assets, remove unused scripts, and re-run the audit after deploying changes."],
      fixStepsTe: ["పెద్ద ఫోటోలను కంప్రెస్ చేసి, అవసరం లేని స్క్రిప్ట్‌లను తొలగించండి."],
      example: null,
      timeframe: "This Week",
    });
  }

  const placeLabel = city ? `${businessName} (${city})` : businessName;
  const overallText =
    scores.overallScore !== null
      ? `${Math.round(scores.overallScore)}/100`
      : "unavailable (not enough real data returned)";

  const psiNoteEn = pageSpeedData?.mobile.available
    ? `Mobile PageSpeed score is ${pageSpeedData.mobile.performanceScore ?? "unavailable"}.`
    : "Google PageSpeed mobile data was unavailable during this run.";

  const psiNoteTe = pageSpeedData?.mobile.available
    ? `మొబైల్ PageSpeed స్కోర్: ${pageSpeedData.mobile.performanceScore ?? "అందుబాటులో లేదు"}.`
    : "ఈ ఆడిట్‌లో Google PageSpeed డేటా అందుబాటులో లేదు.";

  const { glossaryEn, glossaryTe } = buildGlossary();

  return {
    source: "rule_based",
    model: null,
    summaryEn: `Based strictly on collected checks for ${placeLabel}, your overall score is ${overallText}. Found ${activeIssues.length} actionable SEO issue(s). ${psiNoteEn}`,
    summaryTe: `${placeLabel} యొక్క వాస్తవ ఆడిట్ ఫలితాల ఆధారంగా మీ మొత్తం స్కోర్ ${overallText}. మొత్తం ${activeIssues.length} SEO మెరుగుదలలు గుర్తించబడ్డాయి. ${psiNoteTe}`,
    topPriorityEn: recommendations.slice(0, 3).map((r) => `${r.issueTitle} (${r.timeframe})`),
    topPriorityTe: recommendations.slice(0, 3).map((r) => `${r.explanationTe} (${r.timeframe})`),
    actionPlan30DaysEn: [
      {
        week: "Week 1",
        focus: "Fix critical visibility blockers",
        tasks: recommendations
          .filter((r) => r.severity === "critical" || r.severity === "high")
          .slice(0, 3)
          .map((r) => r.issueTitle),
      },
      {
        week: "Week 2",
        focus: "Optimize titles, descriptions & photos",
        tasks: [
          "Ensure title and meta description mention your main offering and city.",
          "Add descriptive alt text to every food/product photo.",
        ],
      },
      {
        week: "Week 3",
        focus: "Improve local trust & technical setup",
        tasks: [
          "Publish sitemap.xml and robots.txt if missing.",
          "Add Restaurant / LocalBusiness JSON-LD structured data.",
        ],
      },
      {
        week: "Week 4",
        focus: "Re-audit and track progress",
        tasks: [
          "Run a fresh MarketMate AI audit to verify score improvements.",
          "Compare against your previous report inside Audit History.",
        ],
      },
    ],
    actionPlan30DaysTe: [
      {
        week: "వారం 1",
        focus: "ముఖ్యమైన లోపాలను వెంటనే సరిచేయండి",
        tasks: recommendations
          .filter((r) => r.severity === "critical" || r.severity === "high")
          .slice(0, 3)
          .map((r) => r.explanationTe),
      },
      {
        week: "వారం 2",
        focus: "టైటిల్, వివరణ & ఫోటోలను మెరుగుపరచండి",
        tasks: [
          "మీ ప్రధాన సేవ మరియు నగరం పేరు టైటిల్, డిస్క్రిప్షన్‌లో ఉండేలా చూడండి.",
          "ప్రతి ఫోటోకు Alt టెక్స్ట్ జోడించండి.",
        ],
      },
      {
        week: "వారం 3",
        focus: "టెక్నికల్ & లోకల్ SEO సెటప్",
        tasks: [
          "sitemap.xml మరియు robots.txt అందుబాటులో ఉన్నాయో లేదో చూడండి.",
          "LocalBusiness / Restaurant JSON-LD కోడ్ జోడించండి.",
        ],
      },
      {
        week: "వారం 4",
        focus: "మళ్లీ ఆడిట్ చేసి ప్రగతిని చూడండి",
        tasks: [
          "మార్పుల తర్వాత కొత్త MarketMate AI ఆడిట్ రన్ చేయండి.",
          "పాత రిపోర్ట్‌తో పోల్చి మెరుగుదలను గమనించండి.",
        ],
      },
    ],
    recommendations,
    glossaryEn,
    glossaryTe,
    generatedAt: new Date().toISOString(),
    disclaimer:
      "Generated using MarketMate AI's deterministic rule engine from real collected audit data only. Configure OPENAI_API_KEY in .env.local for custom LLM-tailored insights.",
  };
}

/**
 * Generates grounded English & Telugu recommendations using OpenAI API when configured.
 * Strictly passes ONLY real collected data and forbids inventing metrics.
 */
export async function generateAiRecommendations(params: {
  businessName: string;
  businessType: string;
  city: string | null;
  seoData: SeoAuditResult | null;
  pageSpeedData: PageSpeedAuditResult | null;
  scores: ScoreBreakdown;
}): Promise<AiRecommendationsResult> {
  if (!isOpenAiConfigured()) {
    return buildRuleBasedRecommendations(params);
  }

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const compactContext = {
    business: {
      name: params.businessName,
      type: params.businessType,
      city: params.city ?? "Not specified",
    },
    scores: params.scores,
    seoSummary: params.seoData
      ? {
          finalUrl: params.seoData.finalUrl,
          https: params.seoData.https,
          title: params.seoData.title,
          metaDescription: params.seoData.metaDescription,
          headings: params.seoData.headings,
          images: params.seoData.images,
          links: params.seoData.links,
          mobileFriendly: params.seoData.mobileFriendly,
          structuredData: params.seoData.structuredData,
          robotsTxt: params.seoData.robotsTxt,
          sitemapXml: params.seoData.sitemapXml,
          detectedIssues: params.seoData.issues.filter((i) => i.severity !== "pass"),
        }
      : "Data unavailable",
    pageSpeedSummary: params.pageSpeedData
      ? {
          mobile: params.pageSpeedData.mobile,
          desktop: params.pageSpeedData.desktop,
        }
      : "Data unavailable",
  };

  try {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are MarketMate AI, a helpful digital marketing advisor for restaurants, cafes, and small business owners.
STRICT RULES:
1. ONLY use facts explicitly present in the provided JSON audit data.
2. NEVER invent scores, visitor counts, reviews, or missing metrics. If something says null or "Data unavailable", explicitly say it is unavailable.
3. Explain everything in simple, beginner-friendly language in BOTH English and Telugu (accurate natural Telugu script).
4. Return valid JSON matching this exact shape:
{
  "summaryEn": string,
  "summaryTe": string,
  "topPriorityEn": string[],
  "topPriorityTe": string[],
  "actionPlan30DaysEn": [{ "week": string, "focus": string, "tasks": string[] }],
  "actionPlan30DaysTe": [{ "week": string, "focus": string, "tasks": string[] }],
  "recommendations": [{
    "priority": number,
    "severity": "critical" | "high" | "medium" | "low",
    "category": string,
    "issueTitle": string,
    "explanationEn": string,
    "explanationTe": string,
    "whyItMattersEn": string,
    "whyItMattersTe": string,
    "fixStepsEn": string[],
    "fixStepsTe": string[],
    "example": string | null,
    "timeframe": "Immediate" | "This Week" | "This Month"
  }]
}`,
        },
        {
          role: "user",
          content: `Analyze this real audit data and generate prioritized English and Telugu recommendations:\n${JSON.stringify(compactContext)}`,
        },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return buildRuleBasedRecommendations(params);
    }

    const parsed = JSON.parse(content);
    const { glossaryEn, glossaryTe } = buildGlossary();

    return {
      source: "openai",
      model,
      summaryEn: String(parsed.summaryEn || ""),
      summaryTe: String(parsed.summaryTe || ""),
      topPriorityEn: Array.isArray(parsed.topPriorityEn) ? parsed.topPriorityEn : [],
      topPriorityTe: Array.isArray(parsed.topPriorityTe) ? parsed.topPriorityTe : [],
      actionPlan30DaysEn: Array.isArray(parsed.actionPlan30DaysEn) ? parsed.actionPlan30DaysEn : [],
      actionPlan30DaysTe: Array.isArray(parsed.actionPlan30DaysTe) ? parsed.actionPlan30DaysTe : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      glossaryEn,
      glossaryTe,
      generatedAt: new Date().toISOString(),
      disclaimer:
        "Generated strictly from real collected audit data using OpenAI. Unavailable metrics are never fabricated.",
    };
  } catch {
    return buildRuleBasedRecommendations(params);
  }
}
