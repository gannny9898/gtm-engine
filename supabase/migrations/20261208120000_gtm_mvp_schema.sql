-- =====================================================================
-- GTM Engine MVP schema
--
-- Tables (all owned by a user, protected by Row Level Security):
--   businesses          (already exists - we only add ownership)
--     └── business_analyses   AI analysis results for a business
--     └── icps                ICP hypotheses for a business
--           └── prospects     companies / contacts matching an ICP
--
-- Every row has a user_id that defaults to the signed-in user
-- (auth.uid()). RLS policies only let users see and change their own rows.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. businesses (existing table): add ownership + RLS
-- ---------------------------------------------------------------------
alter table public.businesses
  add column if not exists created_at timestamptz not null default now();

alter table public.businesses
  add column if not exists user_id uuid default auth.uid()
    references auth.users (id) on delete cascade;

create index if not exists businesses_user_id_idx
  on public.businesses (user_id);

alter table public.businesses enable row level security;

-- Remove any old policies (e.g. "anyone can insert") so only the
-- owner-based policies below apply.
do $$
declare
  old_policy record;
begin
  for old_policy in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'businesses'
  loop
    execute format('drop policy %I on public.businesses', old_policy.policyname);
  end loop;
end $$;

create policy "Users can view their own businesses"
  on public.businesses for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can create their own businesses"
  on public.businesses for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can update their own businesses"
  on public.businesses for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own businesses"
  on public.businesses for delete to authenticated
  using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------------
-- Helper: does the current user own this business?
-- Used by child-table policies so users cannot attach rows to someone
-- else's business.
-- ---------------------------------------------------------------------
create or replace function public.owns_business(target_business_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.businesses
    where id = target_business_id
      and user_id = (select auth.uid())
  );
$$;


-- ---------------------------------------------------------------------
-- Helper: keep updated_at current
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- ---------------------------------------------------------------------
-- 2. business_analyses
-- ---------------------------------------------------------------------
create table if not exists public.business_analyses (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  analysis    jsonb not null,
  is_demo     boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists business_analyses_business_id_idx
  on public.business_analyses (business_id, created_at desc);

alter table public.business_analyses enable row level security;

create policy "Users can view their own analyses"
  on public.business_analyses for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can create analyses for their businesses"
  on public.business_analyses for insert to authenticated
  with check (user_id = (select auth.uid()) and public.owns_business(business_id));

create policy "Users can delete their own analyses"
  on public.business_analyses for delete to authenticated
  using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------------
-- 3. icps
-- ---------------------------------------------------------------------
create table if not exists public.icps (
  id               uuid primary key default gen_random_uuid(),
  business_id      uuid not null references public.businesses (id) on delete cascade,
  analysis_id      uuid references public.business_analyses (id) on delete set null,
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,

  name             text not null,
  description      text not null default '',
  industries       text[] not null default '{}',
  company_size     text not null default '',
  geographies      text[] not null default '{}',
  buyer_personas   text[] not null default '{}',
  pain_points      text[] not null default '{}',
  buying_signals   text[] not null default '{}',
  budget_potential text not null default '',
  confidence_score integer not null default 50
                   check (confidence_score between 0 and 100),
  reasoning        text not null default '',
  evidence         text[] not null default '{}',
  assumptions      text[] not null default '{}',

  is_selected      boolean not null default false,
  is_approved      boolean not null default false,
  approved_at      timestamptz,
  is_demo          boolean not null default false,

  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists icps_business_id_idx on public.icps (business_id);

drop trigger if exists icps_set_updated_at on public.icps;
create trigger icps_set_updated_at
  before update on public.icps
  for each row execute function public.set_updated_at();

alter table public.icps enable row level security;

create policy "Users can view their own ICPs"
  on public.icps for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can create ICPs for their businesses"
  on public.icps for insert to authenticated
  with check (user_id = (select auth.uid()) and public.owns_business(business_id));

create policy "Users can update their own ICPs"
  on public.icps for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_business(business_id));

create policy "Users can delete their own ICPs"
  on public.icps for delete to authenticated
  using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------------
-- 4. prospects
-- source = where the record came from. 'demo' rows are generated sample
-- data; 'apollo' / 'clay' are reserved for future real integrations.
-- ---------------------------------------------------------------------
create table if not exists public.prospects (
  id             uuid primary key default gen_random_uuid(),
  business_id    uuid not null references public.businesses (id) on delete cascade,
  icp_id         uuid not null references public.icps (id) on delete cascade,
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,

  company_name   text not null,
  website        text,
  industry       text not null default '',
  employee_count integer check (employee_count is null or employee_count >= 0),
  location       text not null default '',

  contact_name   text not null default '',
  job_title      text not null default '',
  email          text,
  linkedin_url   text,

  match_score    integer not null default 0 check (match_score between 0 and 100),
  match_reasons  text[] not null default '{}',

  source         text not null default 'demo'
                 check (source in ('demo', 'apollo', 'clay', 'manual')),
  external_id    text,
  is_demo        boolean not null default true,

  created_at     timestamptz not null default now()
);

create index if not exists prospects_business_id_idx on public.prospects (business_id);
create index if not exists prospects_icp_id_idx on public.prospects (icp_id);

alter table public.prospects enable row level security;

create policy "Users can view their own prospects"
  on public.prospects for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can create prospects for their businesses"
  on public.prospects for insert to authenticated
  with check (user_id = (select auth.uid()) and public.owns_business(business_id));

create policy "Users can delete their own prospects"
  on public.prospects for delete to authenticated
  using (user_id = (select auth.uid()));


-- ---------------------------------------------------------------------
-- 5. API access
-- Signed-in users (including anonymous sign-ins) use the "authenticated"
-- role. RLS above limits them to their own rows. The "anon" role gets
-- no table access.
-- ---------------------------------------------------------------------
grant select, insert, update, delete on public.businesses        to authenticated;
grant select, insert, delete         on public.business_analyses to authenticated;
grant select, insert, update, delete on public.icps              to authenticated;
grant select, insert, delete         on public.prospects         to authenticated;

revoke all on public.businesses, public.business_analyses, public.icps, public.prospects from anon;
