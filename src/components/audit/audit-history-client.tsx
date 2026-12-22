"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, GitCompare, Loader2, PlusCircle, Trash2 } from "lucide-react";
import type { AuditRecord } from "@/lib/audit/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatScore, safeHostname } from "@/lib/utils";

export function AuditHistoryClient({ initialAudits }: { initialAudits: AuditRecord[] }) {
  const [audits, setAudits] = useState<AuditRecord[]>(initialAudits);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  function toggleCompare(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this audit report permanently?")) return;
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/audits/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setError(data?.error || "Failed to delete report.");
        return;
      }
      setAudits((prev) => prev.filter((a) => a.id !== id));
      setCompareIds((prev) => prev.filter((x) => x !== id));
    } catch {
      setError("Network error while deleting report.");
    } finally {
      setDeletingId(null);
    }
  }

  const compared = compareIds
    .map((id) => audits.find((a) => a.id === id))
    .filter((a): a is AuditRecord => Boolean(a));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">Audit History</h1>
          <p className="text-sm text-slate-500">
            Select up to 2 reports to compare progress side-by-side, download PDFs, or delete old audits.
          </p>
        </div>
        <Button asChild>
          <Link href="/audits/new">
            <PlusCircle className="h-4 w-4" />
            New Audit
          </Link>
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {compared.length === 2 && (
        <Card className="border-purple-200 bg-purple-50/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <GitCompare className="h-4 w-4 text-brand-purple" />
              Side-by-Side Comparison
            </CardTitle>
            <CardDescription>
              Comparing {compared[0].business_name} ({formatDate(compared[0].created_at)}) vs.{" "}
              {compared[1].business_name} ({formatDate(compared[1].created_at)})
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="border-b border-purple-200/70 text-left text-xs text-slate-500">
                  <th className="pb-2">Metric</th>
                  <th className="pb-2">{compared[0].business_name} ({formatDate(compared[0].created_at)})</th>
                  <th className="pb-2">{compared[1].business_name} ({formatDate(compared[1].created_at)})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-100">
                {[
                  { label: "Overall Score", a: formatScore(compared[0].overall_score), b: formatScore(compared[1].overall_score) },
                  { label: "SEO Score", a: formatScore(compared[0].seo_score), b: formatScore(compared[1].seo_score) },
                  { label: "Performance", a: formatScore(compared[0].performance_score), b: formatScore(compared[1].performance_score) },
                  { label: "Accessibility", a: formatScore(compared[0].accessibility_score), b: formatScore(compared[1].accessibility_score) },
                  { label: "Issues Found", a: String(compared[0].issue_count), b: String(compared[1].issue_count) },
                ].map((row) => (
                  <tr key={row.label}>
                    <td className="py-2 font-medium text-slate-700">{row.label}</td>
                    <td className="py-2">{row.a}</td>
                    <td className="py-2">{row.b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {audits.length === 0 ? (
        <Card className="border-dashed py-12 text-center">
          <CardContent>
            <p className="text-sm text-slate-500">No audits saved yet.</p>
            <Button asChild className="mt-4">
              <Link href="/audits/new">
                Start Your First Audit
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="overflow-x-auto pt-5">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="pb-3 font-medium">Compare</th>
                  <th className="pb-3 font-medium">Business</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Overall</th>
                  <th className="pb-3 font-medium">SEO</th>
                  <th className="pb-3 font-medium">Performance</th>
                  <th className="pb-3 font-medium">Issues</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audits.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="py-3">
                      <input
                        type="checkbox"
                        checked={compareIds.includes(a.id)}
                        onChange={() => toggleCompare(a.id)}
                        className="h-4 w-4 rounded border-slate-300 text-brand-purple focus:ring-brand-purple"
                        aria-label={`Select ${a.business_name} for comparison`}
                      />
                    </td>
                    <td className="py-3 pr-3">
                      <p className="font-medium text-navy-900">{a.business_name}</p>
                      <p className="text-xs text-slate-400">{safeHostname(a.website_url)}</p>
                    </td>
                    <td className="py-3 text-xs text-slate-500">{formatDate(a.created_at)}</td>
                    <td className="py-3 font-semibold">{formatScore(a.overall_score)}</td>
                    <td className="py-3 text-slate-600">{formatScore(a.seo_score)}</td>
                    <td className="py-3 text-slate-600">{formatScore(a.performance_score)}</td>
                    <td className="py-3 text-slate-600">{a.issue_count}</td>
                    <td className="py-3">
                      <Badge tone={a.status === "completed" ? "success" : "warning"}>
                        {a.status}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/audits/${a.id}`}>View</Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(a.id)}
                          disabled={deletingId === a.id}
                          aria-label="Delete audit"
                          className="text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                        >
                          {deletingId === a.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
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
