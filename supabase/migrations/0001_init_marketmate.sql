-- ============================================================================
-- MarketMate AI — Initial Database Schema & Row Level Security Policies
-- Run this migration in Supabase SQL Editor or via Supabase CLI:
--   supabase db push
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  business_name text,
  business_type text default 'restaurant',
  city text,
  phone text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'te')),
  plan text not null default 'free' check (plan in ('free', 'starter', 'growth', 'agency')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Trigger: keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Trigger: automatically create a profile row on auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, business_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'business_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. AUDITS
create table if not exists public.audits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  business_name text not null,
  business_type text not null default 'restaurant',
  city text,
  website_url text not null,
  status text not null default 'completed' check (status in ('pending', 'running', 'completed', 'partial', 'failed')),
  error_message text,

  -- Transparent nullable scores (NULL = Data unavailable; NEVER coerced to 0)
  overall_score numeric(5,2) check (overall_score is null or (overall_score >= 0 and overall_score <= 100)),
  seo_score numeric(5,2) check (seo_score is null or (seo_score >= 0 and seo_score <= 100)),
  performance_score numeric(5,2) check (performance_score is null or (performance_score >= 0 and performance_score <= 100)),
  accessibility_score numeric(5,2) check (accessibility_score is null or (accessibility_score >= 0 and accessibility_score <= 100)),
  best_practices_score numeric(5,2) check (best_practices_score is null or (best_practices_score >= 0 and best_practices_score <= 100)),
  local_seo_score numeric(5,2) check (local_seo_score is null or (local_seo_score >= 0 and local_seo_score <= 100)),
  social_score numeric(5,2) check (social_score is null or (social_score >= 0 and social_score <= 100)),

  mobile_friendly boolean,
  issue_count integer not null default 0,
  critical_issue_count integer not null default 0,

  -- Raw & structured payloads
  score_breakdown jsonb not null default '{}'::jsonb,
  seo_data jsonb,
  pagespeed_data jsonb,
  ai_recommendations jsonb,
  ai_source text check (ai_source is null or ai_source in ('openai', 'rule_based')),

  -- Phase 2 & 3 future-ready columns
  local_seo_data jsonb,
  social_data jsonb,
  competitor_data jsonb,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists audits_user_created_idx on public.audits (user_id, created_at desc);
create index if not exists audits_website_url_idx on public.audits (user_id, website_url);

alter table public.audits enable row level security;

create policy "Users can view their own audits"
  on public.audits for select
  using (auth.uid() = user_id);

create policy "Users can insert their own audits"
  on public.audits for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own audits"
  on public.audits for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own audits"
  on public.audits for delete
  using (auth.uid() = user_id);

drop trigger if exists audits_set_updated_at on public.audits;
create trigger audits_set_updated_at
  before update on public.audits
  for each row execute function public.set_updated_at();

-- 3. AUDIT ISSUES
create table if not exists public.audit_issues (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid not null references public.audits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('seo', 'performance', 'accessibility', 'best_practices', 'local_seo', 'social')),
  code text not null,
  title text not null,
  description text not null,
  severity text not null check (severity in ('critical', 'high', 'medium', 'low', 'pass')),
  why_it_matters text not null,
  how_to_fix text not null,
  example_code text,
  is_resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists audit_issues_audit_idx on public.audit_issues (audit_id);
create index if not exists audit_issues_user_idx on public.audit_issues (user_id);

alter table public.audit_issues enable row level security;

create policy "Users can view their own audit issues"
  on public.audit_issues for select
  using (auth.uid() = user_id);

create policy "Users can insert their own audit issues"
  on public.audit_issues for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own audit issues"
  on public.audit_issues for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own audit issues"
  on public.audit_issues for delete
  using (auth.uid() = user_id);

-- 4. INTEGRATION CONNECTIONS (Phase 2 & 3 OAuth architecture — GBP, GA4, GSC, Meta)
create table if not exists public.integration_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('google_business_profile', 'ga4', 'search_console', 'meta_instagram', 'meta_facebook')),
  status text not null default 'disconnected' check (status in ('disconnected', 'connected', 'expired', 'error')),
  account_label text,
  scopes text[] default '{}',
  metadata jsonb default '{}'::jsonb,
  connected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

alter table public.integration_connections enable row level security;

create policy "Users can manage their own integrations"
  on public.integration_connections for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists integrations_set_updated_at on public.integration_connections;
create trigger integrations_set_updated_at
  before update on public.integration_connections
  for each row execute function public.set_updated_at();
