# MarketMate AI

AI-powered digital marketing audit and business growth platform built for restaurants, cafes, local shops, and small businesses.

## What's Included in Phase 1 (Working MVP)
- **Landing Page**: Dark navy + white SaaS UI with purple/blue accents, hero, how it works, features, benefits, pricing, and CTAs.
- **Authentication**: Supabase Auth (signup, login, logout, password recovery, protected dashboard routes, user profile settings).
- **Business Health Dashboard**: Real scores, Recharts score trends, mobile readiness, recent audits, and top recommended actions.
- **Website SEO Auditor**: SSRF-safe custom crawler (`cheerio`) checking HTTPS, title, meta description, H1/H2, image alt text & optimization hints, broken internal/external links, canonical URL, robots meta, `robots.txt`, `sitemap.xml`, mobile viewport, internal links, and JSON-LD structured data.
- **Website Performance Auditor**: Live Google PageSpeed Insights v5 integration (mobile + desktop scores & Core Web Vitals: LCP, CLS, INP).
- **AI Recommendation Engine (English & Telugu)**: Grounded OpenAI integration (`gpt-4o-mini` default) with a strict rule-based fallback when `OPENAI_API_KEY` is not configured. Never fabricates missing metrics.
- **PDF Report Generator**: Server-side PDF export (`pdf-lib`) with scores, SEO defects, PageSpeed metrics, and 30-day action plan.
- **Audit History**: View, compare 2 reports side-by-side, and delete your own reports (enforced via Supabase RLS).
- **Phase 2 & 3 Scaffolds**: Clean architecture placeholders for Google Business Profile, Social Media, Competitors, and GA4/Search Console OAuth.

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase
1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run the migration file:
   `supabase/migrations/0001_init_marketmate.sql`
3. In **Authentication -> URL Configuration**, add:
   - Site URL: `http://localhost:3000`
   - Redirect URL: `http://localhost:3000/auth/callback`

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Required for Auth, dashboard, and saved reports.
- `PAGESPEED_API_KEY`: Recommended for reliable Google PageSpeed Insights quota. Enable **PageSpeed Insights API** in Google Cloud Console.
- `OPENAI_API_KEY`: Optional. When set, enables custom OpenAI recommendations in English & Telugu. Without it, MarketMate AI uses a deterministic rule-based engine grounded strictly in real collected data.

### 4. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### 5. Run Tests & Production Build
```bash
npm test
npm run typecheck
npm run build
```

## Security Design
- **SSRF Protection**: `src/lib/security/url-validator.ts` restricts protocols to `http`/`https`, blocks `localhost`/internal hostnames, resolves DNS to block private/loopback/link-local/CGNAT/metadata IPv4 & IPv6 ranges, and re-validates every redirect hop.
- **Row Level Security (RLS)**: Enabled on all Supabase tables (`profiles`, `audits`, `audit_issues`, `integration_connections`) so users can only access their own records.
- **Rate Limiting**: Per-user sliding window limiter on audit and AI regeneration endpoints.
- **Server-Side Secrets**: OpenAI, PageSpeed, and Supabase service role keys are never exposed to the browser.

## Deployment (Vercel)
1. Push this repository to GitHub/GitLab.
2. Import it in [Vercel](https://vercel.com).
3. Add all environment variables from `.env.example` (set `NEXT_PUBLIC_APP_URL` to your production domain).
4. Add your production callback URL (`https://your-domain.com/auth/callback`) in Supabase Auth settings.
5. Deploy.
