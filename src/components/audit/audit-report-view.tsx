"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Code2,
  Download,
  ExternalLink,
  Gauge,
  Languages,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { AuditIssue, AuditRecord, PageSpeedStrategyResult } from "@/lib/audit/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/form-controls";
import { AuditScoreBreakdownChart } from "@/components/dashboard/score-charts";
import { formatDate, formatMetricMs, formatScore } from "@/lib/utils";

type TabId = "overview" | "seo" | "performance" | "ai";

function severityTone(sev: AuditIssue["severity"]) {
  if (sev === "critical" || sev === "high") return "danger" as const;
  if (sev === "medium") return "warning" as const;
  if (sev === "low") return "blue" as const;
  return "success" as const;
}

function StrategyPanel({ data }: { data: PageSpeedStrategyResult }) {
  if (!data.available) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
        <p className="font-semibold capitalize text-navy-900">{data.strategy} — Data unavailable</p>
        <p className="mt-1 text-xs text-slate-500">
          {data.unavailableReason || "Google PageSpeed Insights did not return data for this strategy."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold capitalize text-navy-900">
          {data.strategy} Results
        </h3>
        <Badge tone="blue">Live Google PSI</Badge>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Performance", value: data.performanceScore },
          { label: "Accessibility", value: data.accessibilityScore },
          { label: "Best Practices", value: data.bestPracticesScore },
          { label: "SEO", value: data.seoScore },
        ].map((metric) => (
          <div key={metric.label} className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] text-slate-500">{metric.label}</p>
            <p className="mt-1 text-lg font-bold text-navy-900">{formatScore(metric.value)}</p>
            <ProgressBar value={metric.value} className="mt-1.5" />
          </div>
        ))}
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Core Web Vitals
        </p>
        <div className="grid gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-100 p-3">
            <p className="text-xs text-slate-500">LCP (Main Load)</p>
            <p className="mt-0.5 text-sm font-semibold text-navy-900">
              {formatMetricMs(data.coreWebVitals.lcpMs)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">Good: ≤ 2.5 s</p>
          </div>
          <div className="rounded-xl border border-slate-100 p-3">
            <p className="text-xs text-slate-500">CLS (Visual Stability)</p>
            <p className="mt-0.5 text-sm font-semibold text-navy-900">
              {data.coreWebVitals.cls === null || data.coreWebVitals.cls === undefined
                ? "Data unavailable"
                : data.coreWebVitals.cls.toFixed(3)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">Good: ≤ 0.1</p>
          </div>
          <div className="rounded-xl border border-slate-100 p-3">
            <p className="text-xs text-slate-500">INP (Tap Response)</p>
            <p className="mt-0.5 text-sm font-semibold text-navy-900">
              {formatMetricMs(data.coreWebVitals.inpMs)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">Good: ≤ 200 ms</p>
          </div>
        </div>
      </div>

      {data.opportunities.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Speed Opportunities
          </p>
          <ul className="space-y-1.5">
            {data.opportunities.map((opp) => (
              <li
                key={opp.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-amber-50/70 px-3 py-2 text-xs text-slate-700"
              >
                <span>{opp.title}</span>
                {opp.displayValue && (
                  <span className="shrink-0 font-semibold text-amber-800">{opp.displayValue}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function AuditReportView({ initialAudit }: { initialAudit: AuditRecord }) {
  const [audit, setAudit] = useState<AuditRecord>(initialAudit);
  const [tab, setTab] = useState<TabId>("overview");
  const [lang, setLang] = useState<"en" | "te">("en");
  const [regenerating, setRegenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const seoIssues = audit.seo_data?.issues ?? [];
  const actionableIssues = seoIssues.filter((i) => i.severity !== "pass");
  const passedIssues = seoIssues.filter((i) => i.severity === "pass");

  async function handleRegenerateAi() {
    setRegenerating(true);
    setAiError(null);
    try {
      const res = await fetch(`/api/audits/${audit.id}/ai`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data?.error || "Could not refresh AI recommendations.");
        return;
      }
      setAudit((prev) => ({
        ...prev,
        ai_recommendations: data.aiRecommendations,
        ai_source: data.aiRecommendations.source,
      }));
    } catch {
      setAiError("Network error while refreshing AI plan.");
    } finally {
      setRegenerating(false);
    }
  }

  const ai = audit.ai_recommendations;

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <Link
            href="/audits"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Audit History
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-navy-900">
              {audit.business_name}
            </h1>
            <Badge tone={audit.status === "completed" ? "success" : "warning"}>
              {audit.status}
            </Badge>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <a
              href={audit.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-brand-blue hover:underline"
            >
              {audit.website_url}
              <ExternalLink className="h-3 w-3" />
            </a>
            <span>•</span>
            <span className="capitalize">{audit.business_type.replace("_", " ")}</span>
            {audit.city && (
              <>
                <span>•</span>
                <span>{audit.city}</span>
              </>
            )}
            <span>•</span>
            <span>{formatDate(audit.created_at)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href={`/api/audits/${audit.id}/pdf`}>
              <Download className="h-4 w-4" />
              Download PDF
            </a>
          </Button>
          <Button size="sm" asChild>
            <Link href="/audits/new">Re-Audit Site</Link>
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "overview" as const, label: "Overview" },
          { id: "seo" as const, label: `SEO Findings (${actionableIssues.length})` },
          { id: "performance" as const, label: "PageSpeed & Vitals" },
          { id: "ai" as const, label: "AI Action Plan (EN / తెలుగు)" },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              tab === item.id
                ? "bg-navy-900 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "Overall Score", value: audit.overall_score },
              { label: "SEO Score", value: audit.seo_score },
              { label: "Performance", value: audit.performance_score },
              { label: "Accessibility", value: audit.accessibility_score },
              { label: "Best Practices", value: audit.best_practices_score },
            ].map((s) => (
              <Card key={s.label}>
                <CardHeader className="pb-2">
                  <CardDescription>{s.label}</CardDescription>
                  <CardTitle className="text-xl font-bold">{formatScore(s.value)}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ProgressBar value={s.value} />
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Category Score Comparison</CardTitle>
                <CardDescription>Only real measured categories are displayed.</CardDescription>
              </CardHeader>
              <CardContent>
                <AuditScoreBreakdownChart audit={audit} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-brand-purple" />
                  Transparent Scoring Formula
                </CardTitle>
                <CardDescription>How your numbers are calculated</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-slate-600">
                <p className="rounded-xl bg-slate-50 p-3 leading-relaxed">
                  {audit.score_breakdown?.explanation}
                </p>
                <div className="space-y-2">
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <span>Local SEO (Google Business Profile)</span>
                    <span className="font-medium text-slate-400">Data unavailable (Phase 2)</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <span>Social Media Completeness</span>
                    <span className="font-medium text-slate-400">Data unavailable (Phase 2)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Mobile Viewport Detected</span>
                    <span className="font-semibold text-navy-900">
                      {audit.mobile_friendly === null
                        ? "Data unavailable"
                        : audit.mobile_friendly
                          ? "Yes"
                          : "No"}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* SEO TAB */}
      {tab === "seo" && (
        <div className="space-y-5">
          {!audit.seo_data ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-slate-500">
                SEO crawl data unavailable for this run. {audit.error_message}
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs text-slate-500">Passed Checks</p>
                  <p className="mt-1 text-xl font-bold text-emerald-600">{passedIssues.length}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs text-slate-500">Issues to Fix</p>
                  <p className="mt-1 text-xl font-bold text-rose-600">{actionableIssues.length}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs text-slate-500">Images Checked</p>
                  <p className="mt-1 text-xl font-bold text-navy-900">{audit.seo_data.images.total}</p>
                  <p className="text-[11px] text-slate-400">
                    {audit.seo_data.images.missingAltCount} missing alt
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs text-slate-500">Response Time</p>
                  <p className="mt-1 text-xl font-bold text-navy-900">
                    {audit.seo_data.responseTimeMs} ms
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {actionableIssues.map((issue, idx) => (
                  <Card key={`${issue.code}-${idx}`}>
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <CardTitle className="flex items-center gap-2 text-base">
                          <AlertTriangle className="h-4 w-4 text-amber-500" />
                          {issue.title}
                        </CardTitle>
                        <Badge tone={severityTone(issue.severity)}>{issue.severity}</Badge>
                      </div>
                      <CardDescription>{issue.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Why it matters
                        </p>
                        <p className="mt-0.5 text-slate-700">{issue.whyItMatters}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                          How to fix it
                        </p>
                        <p className="mt-0.5 text-slate-700">{issue.howToFix}</p>
                      </div>
                      {issue.exampleCode && (
                        <div className="rounded-xl bg-navy-950 p-3 text-xs text-slate-100 overflow-x-auto">
                          <div className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-purple-300">
                            <Code2 className="h-3 w-3" /> Example implementation
                          </div>
                          <pre className="whitespace-pre-wrap font-mono">{issue.exampleCode}</pre>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>

              {passedIssues.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Passed Checks ({passedIssues.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-2 sm:grid-cols-2">
                    {passedIssues.map((p, idx) => (
                      <div
                        key={`${p.code}-${idx}`}
                        className="flex items-start gap-2 rounded-xl bg-emerald-50/70 p-3 text-xs text-emerald-900"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{p.title}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      )}

      {/* PERFORMANCE TAB */}
      {tab === "performance" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Gauge className="h-4 w-4 text-brand-blue" />
            Real data from Google PageSpeed Insights v5 API. Missing strategies remain marked Data unavailable.
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            {audit.pagespeed_data ? (
              <>
                <StrategyPanel data={audit.pagespeed_data.mobile} />
                <StrategyPanel data={audit.pagespeed_data.desktop} />
              </>
            ) : (
              <Card className="lg:col-span-2">
                <CardContent className="py-10 text-center text-sm text-slate-500">
                  Google PageSpeed Insights data is unavailable for this audit.
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* AI RECOMMENDATIONS TAB */}
      {tab === "ai" && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-purple-200 bg-purple-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5 text-sm">
              <Sparkles className="h-5 w-5 text-brand-purple" />
              <div>
                <p className="font-semibold text-navy-900">
                  AI Recommendations ({audit.ai_source === "openai" ? "OpenAI Powered" : "Rule-Based Fallback"})
                </p>
                <p className="text-xs text-slate-600">{ai?.disclaimer}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-purple-200 bg-white p-1 text-xs font-medium">
                <button
                  onClick={() => setLang("en")}
                  className={`rounded-lg px-3 py-1 transition ${
                    lang === "en" ? "bg-brand-purple text-white" : "text-slate-600"
                  }`}
                >
                  English
                </button>
                <button
                  onClick={() => setLang("te")}
                  className={`rounded-lg px-3 py-1 transition ${
                    lang === "te" ? "bg-brand-purple text-white" : "text-slate-600"
                  }`}
                >
                  తెలుగు
                </button>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRegenerateAi}
                disabled={regenerating}
              >
                {regenerating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Refresh
              </Button>
            </div>
          </div>

          {aiError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {aiError}
            </div>
          )}

          {!ai ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-slate-500">
                No AI recommendations saved yet. Click Refresh above.
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Languages className="h-4 w-4 text-brand-purple" />
                    {lang === "en" ? "Executive Summary" : "సారాంశం (Executive Summary)"}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-slate-700">
                    {lang === "en" ? ai.summaryEn : ai.summaryTe}
                  </p>
                </CardContent>
              </Card>

              <div className="grid gap-4 md:grid-cols-2">
                {(lang === "en" ? ai.actionPlan30DaysEn : ai.actionPlan30DaysTe).map((wk, idx) => (
                  <Card key={idx}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">
                        {wk.week}: <span className="font-normal text-slate-600">{wk.focus}</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {wk.tasks.length > 0 ? (
                          wk.tasks.map((t, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                              <span>{t}</span>
                            </li>
                          ))
                        ) : (
                          <li className="text-slate-400">
                            {lang === "en"
                              ? "Keep monitoring and maintaining current setup."
                              : "ప్రస్తుత సెటప్‌ను కొనసాగిస్తూ పర్యవేక్షించండి."}
                          </li>
                        )}
                      </ul>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="space-y-3">
                {ai.recommendations.map((rec) => (
                  <Card key={rec.priority}>
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <CardTitle className="text-sm">
                          #{rec.priority} — {lang === "en" ? rec.issueTitle : rec.explanationTe}
                        </CardTitle>
                        <div className="flex items-center gap-1.5">
                          <Badge tone="purple">{rec.timeframe}</Badge>
                          <Badge tone={severityTone(rec.severity)}>{rec.severity}</Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2 text-xs leading-relaxed text-slate-700">
                      <p>
                        <strong>{lang === "en" ? "Why it matters: " : "ఇది ఎందుకు ముఖ్యం: "}</strong>
                        {lang === "en" ? rec.whyItMattersEn : rec.whyItMattersTe}
                      </p>
                      <ul className="list-disc space-y-1 pl-4">
                        {(lang === "en" ? rec.fixStepsEn : rec.fixStepsTe).map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">
                    {lang === "en" ? "Simple Terms Glossary" : "సాంకేతిక పదాల సులభ అర్థాలు"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-2">
                  {(lang === "en" ? ai.glossaryEn : ai.glossaryTe).map((g) => (
                    <div key={g.term} className="rounded-xl bg-slate-50 p-3 text-xs">
                      <p className="font-semibold text-navy-900">{g.term}</p>
                      <p className="mt-0.5 text-slate-600">{g.meaning}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}
    </div>
  );
}
