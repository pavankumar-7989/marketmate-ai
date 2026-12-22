import { MapPin, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function LocalSeoPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">
            Google Business Profile Auditor
          </h1>
          <p className="text-sm text-slate-500">
            Planned for Phase 2 — manual GBP evaluation and future authorized Google Business Profile API sync.
          </p>
        </div>
        <Badge tone="purple">Phase 2 Architecture Ready</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-brand-purple" />
            Upcoming Local SEO Checks
          </CardTitle>
          <CardDescription>
            Database columns (`local_seo_score`, `local_seo_data`, and `integration_connections`) are already provisioned in Supabase.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-sm text-slate-700">
          {[
            "Business name & guideline compliance",
            "Primary & secondary categories",
            "Address, phone & opening hours",
            "Website & menu link verification",
            "Photo count & freshness checklist",
            "Review volume & rating trust tier",
          ].map((item) => (
            <div key={item} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              {item}
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <span>
          MarketMate AI never scrapes private Google Business Profile data. Until official GBP API OAuth credentials are connected, this module will accept manual owner input in Phase 2 and display <strong>Data unavailable</strong> otherwise.
        </span>
      </div>
    </div>
  );
}
