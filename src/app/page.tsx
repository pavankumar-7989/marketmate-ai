import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileDown,
  Gauge,
  Globe2,
  Languages,
  MapPin,
  SearchCheck,
  Share2,
  ShieldCheck,
  Sparkles,
  Store,
  Utensils,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const FEATURES = [
  {
    icon: SearchCheck,
    title: "Website SEO Defect Scanner",
    desc: "Checks titles, meta descriptions, headings, image alt text, canonical tags, robots.txt, sitemap.xml, broken links, HTTPS, and Schema.org markup.",
    phase: "Phase 1 Live",
  },
  {
    icon: Gauge,
    title: "Google PageSpeed & Core Web Vitals",
    desc: "Pulls real mobile and desktop scores plus LCP, CLS, and INP metrics directly from Google PageSpeed Insights—explained in plain language.",
    phase: "Phase 1 Live",
  },
  {
    icon: Languages,
    title: "AI Action Plans (English & Telugu)",
    desc: "Prioritizes every real defect, explains why it matters to your revenue, and creates a step-by-step 30-day plan in beginner-friendly English & Telugu.",
    phase: "Phase 1 Live",
  },
  {
    icon: FileDown,
    title: "Executive PDF Audit Reports",
    desc: "Download clean, shareable PDF reports containing scores, technical defects, speed metrics, and prioritized fixes for your team or developer.",
    phase: "Phase 1 Live",
  },
  {
    icon: MapPin,
    title: "Google Business Profile Auditor",
    desc: "Structured checklist for hours, categories, photos, descriptions, and review trust gaps—no unauthorized scraping, ready for official GBP API.",
    phase: "Phase 2 Ready",
  },
  {
    icon: Share2,
    title: "Social & Competitor Comparison",
    desc: "Compare publicly visible website basics against local rivals and prepare authorized Meta, GA4, and Search Console OAuth dashboards.",
    phase: "Phase 2 / 3",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Enter your website URL",
    desc: "Add your business name, city, and public website link. Our SSRF-safe crawler checks only authorized public pages.",
  },
  {
    num: "02",
    title: "Real data audit runs automatically",
    desc: "We inspect HTML SEO signals and query Google PageSpeed Insights for mobile & desktop. Missing metrics stay honestly marked unavailable.",
  },
  {
    num: "03",
    title: "Get your AI fix plan & PDF",
    desc: "Review prioritized defects, switch explanations between English and Telugu, and download a PDF checklist to hand to your developer.",
  },
];

const PLANS = [
  {
    name: "Starter Free",
    price: "₹0",
    period: "/month",
    desc: "Try MarketMate AI on your restaurant or shop website.",
    features: [
      "Up to 3 website audits per month",
      "SEO defect scanner (15+ checks)",
      "Google PageSpeed Insights report",
      "English & Telugu recommendations",
      "Downloadable PDF summary",
    ],
    cta: "Start Your Free Audit",
    highlighted: false,
  },
  {
    name: "Growth",
    price: "₹999",
    period: "/month",
    desc: "Built for active restaurants, cafes, and growing local brands.",
    features: [
      "Unlimited website SEO & speed audits",
      "Full audit history & score comparison",
      "Priority AI 30-day action plans",
      "Google Business Profile audit checklist",
      "Competitor SEO comparison (Phase 2)",
    ],
    cta: "Get Started",
    highlighted: true,
  },
  {
    name: "Agency",
    price: "₹2,999",
    period: "/month",
    desc: "For digital marketers managing multiple local business clients.",
    features: [
      "Multi-business audit workspace",
      "Client-ready PDF reports",
      "GA4 & Search Console OAuth (Phase 3)",
      "Meta Insights integration (Phase 3)",
      "Dedicated onboarding support",
    ],
    cta: "Contact Sales",
    highlighted: false,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-navy-900">
      {/* Dark Navy Hero Wrapper */}
      <div className="bg-navy-950 hero-grid-bg text-white">
        <header className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
          <BrandLogo dark />
          <nav className="hidden items-center gap-7 text-sm text-slate-300 md:flex">
            <a href="#how-it-works" className="hover:text-white transition">How it works</a>
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#benefits" className="hover:text-white transition">For Local Business</a>
            <a href="#pricing" className="hover:text-white transition">Pricing</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Button variant="ghost" size="sm" asChild className="text-slate-200 hover:bg-white/10 hover:text-white">
              <Link href="/login">Log in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/signup">Sign up</Link>
            </Button>
          </div>
        </header>

        <section className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge tone="dark" className="mb-5 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5 text-purple-300" />
              Built for restaurants, cafes, local shops &amp; small businesses
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Find what holds your business back on{" "}
              <span className="bg-gradient-to-r from-purple-400 via-indigo-400 to-sky-400 bg-clip-text text-transparent">
                Google
              </span>
              . Fix it fast.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              You don&apos;t need five confusing SEO tools or an expensive agency. Enter your website URL and MarketMate AI audits your real SEO, speed, and mobile health—then gives you clear fixes in <strong className="text-white">English &amp; Telugu</strong>.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" asChild className="w-full sm:w-auto">
                <Link href="/signup">
                  Start Your Free Audit
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outlineLight" size="lg" asChild className="w-full sm:w-auto">
                <a href="#how-it-works">See how it works</a>
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Zero fabricated metrics
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe2 className="h-4 w-4 text-sky-400" /> Real PageSpeed &amp; HTML crawl
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Languages className="h-4 w-4 text-purple-400" /> English &amp; Telugu AI guidance
              </span>
            </div>
          </div>

          {/* Product Preview Card (illustrative layout — clearly labeled) */}
          <div className="mx-auto mt-14 max-w-5xl rounded-2xl border border-white/15 bg-navy-900/90 p-3 shadow-2xl shadow-purple-950/50 sm:p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                <span className="ml-2 font-medium text-slate-300">MarketMate AI — Audit Preview (Example Layout)</span>
              </div>
              <span className="hidden sm:inline text-purple-300">Sample UI structure</span>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-4">
              {[
                { label: "Overall Health", val: "—/100", sub: "Computed from real checks" },
                { label: "Website SEO", val: "15+ checks", sub: "Tags, links, schema, crawl" },
                { label: "PageSpeed", val: "Mobile & Desktop", sub: "Live Google PSI v5 API" },
                { label: "AI Guidance", val: "EN / తెలుగు", sub: "30-day action checklist" },
              ].map((item) => (
                <div key={item.label} className="glass-dark rounded-xl p-4">
                  <p className="text-xs text-slate-400">{item.label}</p>
                  <p className="mt-1.5 text-lg font-bold text-white">{item.val}</p>
                  <p className="mt-1 text-xs text-slate-400">{item.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge tone="purple">Simple 3-step workflow</Badge>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            From confusing website issues to a clear growth plan
          </h2>
          <p className="mt-3 text-slate-600">
            Designed so any restaurant or local shop owner can understand what needs fixing in under two minutes.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 transition hover:border-purple-200 hover:bg-white hover:shadow-md"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-sm font-bold text-white">
                {step.num}
              </span>
              <h3 className="mt-4 text-lg font-semibold text-navy-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Main Features */}
      <section id="features" className="border-y border-slate-100 bg-slate-50/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge tone="blue">Complete Audit Platform</Badge>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need to understand your online presence
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-brand-purple">
                      <Icon className="h-5 w-5" />
                    </div>
                    <Badge tone={f.phase.includes("Live") ? "success" : "neutral"}>
                      {f.phase}
                    </Badge>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-navy-900">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits for Restaurants & Small Businesses */}
      <section id="benefits" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <Badge tone="purple">Built for local owners</Badge>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Plain answers—not marketing jargon
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Most digital marketing tools overwhelm small business owners with charts nobody explains. MarketMate AI translates every real technical issue into business impact and simple next steps.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "Spot missing titles, broken menu links, and slow mobile pages instantly.",
                "See exact code examples ready to send to your website developer.",
                "Read explanations in both English and Telugu side-by-side.",
                "Track improvements across audit history with transparent scoring.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: Utensils,
                title: "Restaurants & Cafes",
                desc: "Fix slow menu pages, missing food photo alt tags, and local schema so hungry diners find you first.",
              },
              {
                icon: Store,
                title: "Local Shops & Boutiques",
                desc: "Verify mobile friendliness, HTTPS trust signals, and clear contact/location headings.",
              },
              {
                icon: BarChart3,
                title: "Clinics & Services",
                desc: "Understand accessibility, speed, and page clarity before spending money on ads.",
              },
              {
                icon: ShieldCheck,
                title: "Honest & Transparent",
                desc: "No fake traffic graphs, no fabricated ratings. Unavailable metrics always say Data unavailable.",
              },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <Icon className="h-6 w-6 text-brand-blue" />
                  <h3 className="mt-3 text-sm font-semibold text-navy-900">{b.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{b.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-t border-slate-100 bg-slate-50/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge tone="blue">Pricing</Badge>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Start free. Upgrade as you grow.
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              Phase 1 MVP runs completely free while you test and validate with local businesses. Payment billing rolls out in Phase 3.
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col rounded-2xl border p-7 ${
                  plan.highlighted
                    ? "border-brand-purple bg-navy-950 text-white shadow-xl shadow-purple-900/20"
                    : "border-slate-200 bg-white text-navy-900"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{plan.name}</h3>
                  {plan.highlighted && <Badge tone="dark">Popular</Badge>}
                </div>
                <p className={`mt-2 text-sm ${plan.highlighted ? "text-slate-300" : "text-slate-500"}`}>
                  {plan.desc}
                </p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tracking-tight">{plan.price}</span>
                  <span className={`text-sm ${plan.highlighted ? "text-slate-400" : "text-slate-500"}`}>
                    {plan.period}
                  </span>
                </div>
                <ul className="mt-6 flex-1 space-y-2.5">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className={`flex items-start gap-2 text-sm ${
                        plan.highlighted ? "text-slate-200" : "text-slate-600"
                      }`}
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  className="mt-8 w-full"
                  variant={plan.highlighted ? "default" : "outline"}
                  asChild
                >
                  <Link href="/signup">{plan.cta}</Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-navy-950 via-navy-900 to-indigo-950 px-6 py-14 text-center text-white sm:px-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to audit your business website?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
            Create your free account and run a real SEO, PageSpeed, and AI-guided audit in under 60 seconds.
          </p>
          <Button size="lg" asChild className="mt-7">
            <Link href="/signup">
              Start Your Free Audit
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <BrandLogo />
          <p>© {new Date().getFullYear()} MarketMate AI. Transparent digital marketing audits.</p>
        </div>
      </footer>
    </div>
  );
}
