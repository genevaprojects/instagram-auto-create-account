-- Flow+ 2027: Year Ahead Movement
--
-- Runs in the SAME Supabase project as Flow+. It only adds tables that start
-- with y27_ and one function. It does not alter, read or drop anything else,
-- and it is safe to run twice.

-- 1. Charts a signed-in person chose to keep -------------------------------

create table if not exists public.y27_charts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  -- The encrypted reading link. Birth details can only be read by the app server.
  reading_id  text not null check (char_length(reading_id) between 40 and 200),
  label       text not null default '' check (char_length(label) <= 60),
  created_at  timestamptz not null default now(),
  unique (user_id, reading_id)
);

alter table public.y27_charts enable row level security;

drop policy if exists "y27_charts own select" on public.y27_charts;
create policy "y27_charts own select" on public.y27_charts
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "y27_charts own insert" on public.y27_charts;
create policy "y27_charts own insert" on public.y27_charts
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "y27_charts own delete" on public.y27_charts;
create policy "y27_charts own delete" on public.y27_charts
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.y27_charts from anon;
revoke all on public.y27_charts from authenticated;
grant select, insert, delete on public.y27_charts to authenticated;

-- 2. Written readings, cached by chart, language and year ------------------
-- No birth details here: chart_hash is a one-way hash of the pillars.

create table if not exists public.y27_readings (
  chart_hash  text not null,
  lang        text not null check (lang in ('en', 'zh')),
  year        smallint not null,
  scope       text not null check (scope in ('preview', 'full')),
  model       text not null,
  content     jsonb not null,
  created_at  timestamptz not null default now(),
  primary key (chart_hash, lang, year, scope)
);

alter table public.y27_readings enable row level security;
revoke all on public.y27_readings from anon, authenticated;

-- 3. What has been paid for ------------------------------------------------

create table if not exists public.y27_entitlements (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid references auth.users (id) on delete set null,
  email                    text,
  kind                     text not null check (kind in ('blueprint', 'pro')),
  -- Keyed hash of the birth date a one-time blueprint belongs to. Null for pro.
  birth_key                text,
  status                   text not null default 'active',
  current_period_end       timestamptz,
  stripe_checkout_session  text not null unique,
  stripe_customer          text,
  stripe_subscription      text,
  stripe_payment_intent    text,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  check (kind = 'pro' or birth_key is not null)
);

create index if not exists y27_entitlements_user on public.y27_entitlements (user_id);
create index if not exists y27_entitlements_email on public.y27_entitlements (lower(email));
create index if not exists y27_entitlements_sub on public.y27_entitlements (stripe_subscription);
create index if not exists y27_entitlements_pi on public.y27_entitlements (stripe_payment_intent);

alter table public.y27_entitlements enable row level security;

drop policy if exists "y27_entitlements own select" on public.y27_entitlements;
create policy "y27_entitlements own select" on public.y27_entitlements
  for select to authenticated using ((select auth.uid()) = user_id);

revoke all on public.y27_entitlements from anon;
revoke all on public.y27_entitlements from authenticated;
grant select on public.y27_entitlements to authenticated;

-- 4. Rate limit for the AI route -------------------------------------------

create table if not exists public.y27_rate_limits (
  bucket      text primary key,
  hits        integer not null default 0,
  expires_at  timestamptz not null
);

alter table public.y27_rate_limits enable row level security;
revoke all on public.y27_rate_limits from anon, authenticated;

-- Counts one hit and says whether the caller is still inside the limit.
create or replace function public.y27_hit_rate_limit(p_bucket text, p_limit integer, p_seconds integer)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  with old as (
    delete from public.y27_rate_limits where expires_at < now() - interval '1 day' and bucket <> p_bucket
  )
  insert into public.y27_rate_limits as r (bucket, hits, expires_at)
  values (p_bucket, 1, now() + make_interval(secs => p_seconds))
  on conflict (bucket) do update set
    hits       = case when r.expires_at < now() then 1 else r.hits + 1 end,
    expires_at = case when r.expires_at < now() then excluded.expires_at else r.expires_at end
  returning hits <= p_limit;
$$;

revoke all on function public.y27_hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.y27_hit_rate_limit(text, integer, integer) to service_role;

-- The app server works through service_role.
grant select, insert, update, delete on
  public.y27_charts, public.y27_readings, public.y27_entitlements, public.y27_rate_limits to service_role;
