import { Share2, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function SocialAuditPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">
            Social Media Auditor
          </h1>
          <p className="text-sm text-slate-500">
            Planned for Phase 2 (public profile evaluation) and Phase 3 (authorized Meta Graph API insights).
          </p>
        </div>
        <Badge tone="purple">Phase 2 / 3 Architecture Ready</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5 text-brand-blue" />
            Instagram &amp; Facebook Completeness Scope
          </CardTitle>
          <CardDescription>
            Evaluates only publicly accessible or owner-authorized information.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs text-slate-700">
          {[
            "Profile completeness checklist",
            "Bio clarity & local keywords",
            "Website / ordering link check",
            "Posting consistency (when public/authorized)",
            "Brand name & visual consistency",
            "Future Meta OAuth insights connector",
          ].map((item) => (
            <div key={item} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              {item}
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <span>No private scraping or fabricated follower/engagement analytics. Data stays marked unavailable until connected or entered manually.</span>
      </div>
    </div>
  );
}
