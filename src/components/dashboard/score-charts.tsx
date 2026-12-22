"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AuditRecord } from "@/lib/audit/types";
import { formatDate } from "@/lib/utils";

export function AuditScoreBreakdownChart({ audit }: { audit: AuditRecord }) {
  const data = [
    { name: "SEO", score: audit.seo_score },
    { name: "Performance", score: audit.performance_score },
    { name: "Accessibility", score: audit.accessibility_score },
    { name: "Best Practices", score: audit.best_practices_score },
  ].filter((item) => item.score !== null && item.score !== undefined);

  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">
        No category scores available to chart yet.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#475569" }} />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              fontSize: 12,
            }}
          />
          <Bar dataKey="score" fill="#6366f1" radius={[8, 8, 0, 0]} maxBarSize={54} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AuditHistoryTrendChart({ audits }: { audits: AuditRecord[] }) {
  const points = [...audits]
    .reverse()
    .slice(-10)
    .map((a) => ({
      date: formatDate(a.created_at),
      overall: a.overall_score,
      seo: a.seo_score,
      performance: a.performance_score,
    }))
    .filter((p) => p.overall !== null || p.seo !== null || p.performance !== null);

  if (points.length < 2) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-200 text-center text-sm text-slate-500 px-4">
        Run at least 2 audits to visualize your score trend over time.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#475569" }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#475569" }} />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              fontSize: 12,
            }}
          />
          <Line
            type="monotone"
            dataKey="seo"
            name="SEO"
            stroke="#7c3aed"
            strokeWidth={2.5}
            dot={{ r: 3 }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="performance"
            name="Performance"
            stroke="#2563eb"
            strokeWidth={2.5}
            dot={{ r: 3 }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="overall"
            name="Overall"
            stroke="#10b981"
            strokeWidth={2.5}
            dot={{ r: 3 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
