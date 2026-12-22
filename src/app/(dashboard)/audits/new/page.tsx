"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Globe2, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, SelectField } from "@/components/ui/form-controls";

export default function NewAuditPage() {
  const router = useRouter();
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("restaurant");
  const [city, setCity] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleStartAudit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/audits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          businessType,
          city,
          websiteUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Audit failed. Please check the URL and try again.");
        return;
      }
      router.push(`/audits/${data.audit.id}`);
    } catch {
      setError("Network error while running audit. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900">
          Start a Digital Marketing Audit
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter your public website URL and business details. MarketMate AI will run a live SEO crawl, Google PageSpeed test, and generate English &amp; Telugu recommendations.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe2 className="h-5 w-5 text-brand-purple" />
            Business &amp; Website Details
          </CardTitle>
          <CardDescription>
            Typical scan time is 10–30 seconds because we fetch live PageSpeed results.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleStartAudit} className="space-y-5">
            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="websiteUrl">Website URL *</Label>
              <Input
                id="websiteUrl"
                required
                placeholder="https://yourrestaurant.com"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                disabled={loading}
              />
              <p className="text-xs text-slate-400">
                Only public http/https websites are allowed. Localhost and private IP addresses are automatically blocked for security.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="businessName">Business Name *</Label>
                <Input
                  id="businessName"
                  required
                  placeholder="e.g., Spice Garden Biryani"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  disabled={loading}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="businessType">Business Category</Label>
                <SelectField
                  id="businessType"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  disabled={loading}
                >
                  <option value="restaurant">Restaurant / Biryani</option>
                  <option value="cafe">Cafe / Coffee Shop</option>
                  <option value="bakery">Bakery / Desserts</option>
                  <option value="local_shop">Local Retail Shop</option>
                  <option value="salon">Salon / Spa</option>
                  <option value="clinic">Clinic / Healthcare</option>
                  <option value="service">Local Service Business</option>
                  <option value="other">Other</option>
                </SelectField>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="city">City / Area (optional)</Label>
              <Input
                id="city"
                placeholder="e.g., Anantapur, Hyderabad, Vijayawada"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                We never fabricate missing scores. If Google PageSpeed rate-limits or a metric isn&apos;t returned, your report honestly shows <strong>Data unavailable</strong>.
              </span>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing SEO, PageSpeed &amp; AI Plan...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Start Audit
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
