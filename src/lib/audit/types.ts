export type IssueSeverity = "critical" | "high" | "medium" | "low" | "pass";
export type IssueCategory =
  | "seo"
  | "performance"
  | "accessibility"
  | "best_practices"
  | "local_seo"
  | "social";

export interface AuditIssue {
  id?: string;
  category: IssueCategory;
  code: string;
  title: string;
  description: string;
  severity: IssueSeverity;
  whyItMatters: string;
  howToFix: string;
  exampleCode?: string;
  isResolved?: boolean;
}

export interface BrokenLinkEntry {
  url: string;
  status: number | null;
  type: "internal" | "external";
  error?: string;
}

export interface SeoAuditResult {
  fetchedUrl: string;
  finalUrl: string;
  statusCode: number;
  responseTimeMs: number;
  https: boolean;
  title: {
    value: string | null;
    length: number;
    status: "good" | "warning" | "missing";
  };
  metaDescription: {
    value: string | null;
    length: number;
    status: "good" | "warning" | "missing";
  };
  headings: {
    h1Count: number;
    h1Texts: string[];
    h2Count: number;
    h2Texts: string[];
  };
  images: {
    total: number;
    missingAltCount: number;
    missingAltSamples: string[];
    unoptimizedHints: {
      missingDimensions: number;
      nonModernFormats: number;
      missingLazyLoading: number;
    };
  };
  links: {
    internalCount: number;
    externalCount: number;
    checkedCount: number;
    brokenInternal: BrokenLinkEntry[];
    brokenExternal: BrokenLinkEntry[];
  };
  canonicalUrl: string | null;
  robotsMeta: string | null;
  viewportMeta: string | null;
  mobileFriendly: boolean;
  structuredData: {
    hasJsonLd: boolean;
    schemaTypes: string[];
  };
  robotsTxt: {
    available: boolean;
    status: number | null;
    url: string;
  };
  sitemapXml: {
    available: boolean;
    status: number | null;
    url: string;
  };
  wordCount: number;
  issues: AuditIssue[];
  seoScore: number;
  checksSummary: {
    passed: number;
    warnings: number;
    failed: number;
    total: number;
  };
  auditedAt: string;
}

export interface CoreWebVitals {
  lcpMs: number | null;
  cls: number | null;
  inpMs: number | null;
  fcpMs: number | null;
  ttfbMs: number | null;
  speedIndexMs: number | null;
}

export interface PageSpeedStrategyResult {
  strategy: "mobile" | "desktop";
  available: boolean;
  unavailableReason?: string;
  performanceScore: number | null;
  accessibilityScore: number | null;
  bestPracticesScore: number | null;
  seoScore: number | null;
  coreWebVitals: CoreWebVitals;
  opportunities: Array<{
    id: string;
    title: string;
    description: string;
    displayValue: string | null;
    score: number | null;
  }>;
}

export interface PageSpeedAuditResult {
  mobile: PageSpeedStrategyResult;
  desktop: PageSpeedStrategyResult;
  fetchedAt: string;
}

export interface AiRecommendationItem {
  priority: number;
  severity: "critical" | "high" | "medium" | "low";
  category: string;
  issueTitle: string;
  explanationEn: string;
  explanationTe: string;
  whyItMattersEn: string;
  whyItMattersTe: string;
  fixStepsEn: string[];
  fixStepsTe: string[];
  example: string | null;
  timeframe: "Immediate" | "This Week" | "This Month";
}

export interface AiRecommendationsResult {
  source: "openai" | "rule_based";
  model: string | null;
  summaryEn: string;
  summaryTe: string;
  topPriorityEn: string[];
  topPriorityTe: string[];
  actionPlan30DaysEn: Array<{ week: string; focus: string; tasks: string[] }>;
  actionPlan30DaysTe: Array<{ week: string; focus: string; tasks: string[] }>;
  recommendations: AiRecommendationItem[];
  glossaryEn: Array<{ term: string; meaning: string }>;
  glossaryTe: Array<{ term: string; meaning: string }>;
  generatedAt: string;
  disclaimer: string;
}

export interface ScoreCategoryDetail {
  score: number | null;
  weight: number;
  available: boolean;
  calculationMethod: string;
}

export interface ScoreBreakdown {
  overallScore: number | null;
  overallStatus: "computed" | "insufficient_data";
  explanation: string;
  categories: {
    seo: ScoreCategoryDetail;
    performance: ScoreCategoryDetail;
    accessibility: ScoreCategoryDetail;
    bestPractices: ScoreCategoryDetail;
    localSeo: ScoreCategoryDetail;
    social: ScoreCategoryDetail;
  };
}

export interface AuditRecord {
  id: string;
  user_id: string;
  business_name: string;
  business_type: string;
  city: string | null;
  website_url: string;
  status: "pending" | "running" | "completed" | "partial" | "failed";
  error_message: string | null;
  overall_score: number | null;
  seo_score: number | null;
  performance_score: number | null;
  accessibility_score: number | null;
  best_practices_score: number | null;
  local_seo_score: number | null;
  social_score: number | null;
  mobile_friendly: boolean | null;
  issue_count: number;
  critical_issue_count: number;
  score_breakdown: ScoreBreakdown;
  seo_data: SeoAuditResult | null;
  pagespeed_data: PageSpeedAuditResult | null;
  ai_recommendations: AiRecommendationsResult | null;
  ai_source: "openai" | "rule_based" | null;
  local_seo_data: Record<string, unknown> | null;
  social_data: Record<string, unknown> | null;
  competitor_data: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}
