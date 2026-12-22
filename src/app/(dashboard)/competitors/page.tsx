import { Users, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function CompetitorsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">
            Competitor Analysis
          </h1>
          <p className="text-sm text-slate-500">
            Planned for Phase 2 — manually enter competitor website URLs for real side-by-side SEO &amp; PageSpeed comparisons.
          </p>
        </div>
        <Badge tone="purple">Phase 2 Architecture Ready</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-brand-purple" />
            Planned Comparison Matrix
          </CardTitle>
          <CardDescription>
            Reuses the exact SSRF-safe SEO crawler and PageSpeed client from Phase 1.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs text-slate-700">
          {[
            "Page title & keyword comparison",
            "Meta description length & CTA check",
            "Heading hierarchy (H1/H2)",
            "Mobile viewport & HTTPS parity",
            "PageSpeed mobile/desktop gap",
            "Structured data presence",
          ].map((item) => (
            <div key={item} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              {item}
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <span>MarketMate AI never invents competitor traffic, revenue, or ad-spend numbers.</span>
      </div>
    </div>
  );
}
