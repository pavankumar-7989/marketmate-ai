import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  Gauge,
  PlusCircle,
  SearchCheck,
  Smartphone,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { AuditRecord } from "@/lib/audit/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/form-controls";
import { AuditHistoryTrendChart } from "@/components/dashboard/score-charts";
import { formatDate, formatScore, safeHostname } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabaseReady = isSupabaseConfigured();
  let audits: AuditRecord[] = [];

  if (supabaseReady) {
    const supabase = await createClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("audits")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(20);
        audits = (data ?? []) as AuditRecord[];
      }
    }
  }

  const latest = audits[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">
            Business Health Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Overview of your real website SEO, speed, mobile readiness, and audit history.
          </p>
        </div>
        <Button asChild>
          <Link href="/audits/new">
            <PlusCircle className="h-4 w-4" />
            Start New Audit
          </Link>
        </Button>
      </div>

      {!supabaseReady && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <p className="font-semibold">Setup required: Supabase credentials not detected</p>
          <p className="mt-1 text-amber-800">
            Copy <code className="rounded bg-amber-100 px-1.5 py-0.5">.env.example</code> to{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5">.env.local</code>, add your Supabase URL &amp; anon key, and run{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5">supabase/migrations/0001_init_marketmate.sql</code>.
            Metrics stay blank until real data is collected.
          </p>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Overall Health</span>
              <CheckCircle2 className="h-4 w-4 text-brand-purple" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {latest ? formatScore(latest.overall_score) : "Data unavailable"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ProgressBar value={latest?.overall_score ?? null} />
            <p className="mt-2 text-xs text-slate-500">
              {latest
                ? latest.score_breakdown?.overallStatus === "computed"
                  ? "Computed from available real checks"
                  : "Needs at least 2 real categories"
                : "Run an audit to see your score"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Website SEO</span>
              <SearchCheck className="h-4 w-4 text-indigo-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {latest ? formatScore(latest.seo_score) : "Data unavailable"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ProgressBar value={latest?.seo_score ?? null} />
            <p className="mt-2 text-xs text-slate-500">
              {latest ? `${latest.issue_count} actionable issue(s) found` : "No SEO crawl run yet"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Performance Score</span>
              <Gauge className="h-4 w-4 text-brand-blue" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {latest ? formatScore(latest.performance_score) : "Data unavailable"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ProgressBar value={latest?.performance_score ?? null} />
            <p className="mt-2 text-xs text-slate-500">
              {latest ? "From Google PageSpeed Insights" : "Waiting for PageSpeed data"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Mobile &amp; Audits</span>
              <Smartphone className="h-4 w-4 text-emerald-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {latest
                ? latest.mobile_friendly === null
                  ? "Data unavailable"
                  : latest.mobile_friendly
                    ? "Friendly"
                    : "Needs Fix"
                : "0 audits"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              Completed audits: <strong className="text-navy-900">{audits.length}</strong>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Detected issues:{" "}
              <strong className="text-navy-900">{latest ? latest.issue_count : 0}</strong>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Empty State or Content */}
      {!latest ? (
        <Card className="border-dashed py-12 text-center">
          <CardContent className="flex flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-50 text-brand-purple">
              <FileSearch className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-navy-900">
              No website audits yet
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              Enter your restaurant, cafe, or shop website URL to run a live SEO scan, Google PageSpeed test, and generate English &amp; Telugu recommendations.
            </p>
            <Button asChild className="mt-5">
              <Link href="/audits/new">
                Run Your First Audit
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Score Progress Trend</CardTitle>
              <CardDescription>
                Real scores recorded across your saved audit reports.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AuditHistoryTrendChart audits={audits} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Top Recommended Actions
              </CardTitle>
              <CardDescription>From your latest report ({latest.business_name})</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {latest.ai_recommendations?.topPriorityEn?.length ? (
                latest.ai_recommendations.topPriorityEn.slice(0, 4).map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700"
                  >
                    <span className="mr-1.5 font-semibold text-brand-purple">#{idx + 1}</span>
                    {item}
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">
                  No critical issues found in the latest audit.
                </p>
              )}
              <Button variant="outline" size="sm" asChild className="w-full">
                <Link href={`/audits/${latest.id}`}>
                  Open Full Report
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Audits Table */}
      {audits.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Audit Reports</CardTitle>
              <CardDescription>Click any report to view SEO findings, AI tips, and PDF download.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/audits">View all</Link>
            </Button>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="pb-3 font-medium">Business</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Overall</th>
                  <th className="pb-3 font-medium">SEO</th>
                  <th className="pb-3 font-medium">Performance</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audits.slice(0, 6).map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/60">
                    <td className="py-3 pr-3">
                      <p className="font-medium text-navy-900">{a.business_name}</p>
                      <p className="text-xs text-slate-400">{safeHostname(a.website_url)}</p>
                    </td>
                    <td className="py-3 text-xs text-slate-500">{formatDate(a.created_at)}</td>
                    <td className="py-3 font-medium">{formatScore(a.overall_score)}</td>
                    <td className="py-3 text-slate-600">{formatScore(a.seo_score)}</td>
                    <td className="py-3 text-slate-600">{formatScore(a.performance_score)}</td>
                    <td className="py-3">
                      <Badge
                        tone={
                          a.status === "completed"
                            ? "success"
                            : a.status === "partial"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {a.status}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/audits/${a.id}`}>View</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
