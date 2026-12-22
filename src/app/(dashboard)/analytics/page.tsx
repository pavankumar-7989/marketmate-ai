import { BarChart3, Lock } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">
            Google Analytics 4 &amp; Search Console
          </h1>
          <p className="text-sm text-slate-500">
            Planned for Phase 3 via authorized Google OAuth 2.0 connections.
          </p>
        </div>
        <Badge tone="blue">Phase 3 OAuth Architecture</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-brand-blue" />
            Not Connected — Data unavailable
          </CardTitle>
          <CardDescription>
            Once OAuth credentials (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) are configured in Phase 3, this dashboard will display verified live metrics:
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs text-slate-700">
          {[
            "Website visitors (GA4)",
            "Traffic sources breakdown",
            "Organic search traffic",
            "Top landing pages",
            "Search Console queries & clicks",
            "Configured goal conversions",
          ].map((item) => (
            <div key={item} className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3.5 flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-slate-400" />
              <span>{item}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
