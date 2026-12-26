-- Per-site access for the inboxteardown-members project. Until now any live
-- subscription opened the Inbox dashboard. Now each plan lists the Teardown
-- sites it opens, so a Social or Page member can't open Inbox and one
-- all-access plan can open all three.
--
-- Safe to run before or after the site deploys: has_access() with no argument
-- still exists and now means Inbox. Run it before deploying the webhook, which
-- reads price_plans for prices that aren't in its secrets.

-- What a plan opens. Prices and terms are not kept here.
create table public.plans (
  plan text primary key,
  sites text[] not null
    constraint plans_sites_check check (sites <@ array['inbox', 'page', 'social']),
  created_at timestamptz not null default now()
);

insert into public.plans (plan, sites) values
  ('founding_monthly', '{inbox}'),
  ('founding_annual', '{inbox}'),
  ('standard_monthly', '{inbox}'),
  ('page', '{page}'),
  ('social', '{social}'),
  ('all_access', '{inbox,page,social}'),
  -- A price nobody mapped is recorded but opens nothing.
  ('unknown', '{}');

-- Which plan a Stripe price stands for. Inbox's own prices stay in the
-- webhook's secrets, so this starts empty.
create table public.price_plans (
  price_id text primary key,
  plan text not null references public.plans (plan),
  created_at timestamptz not null default now()
);

alter table public.plans enable row level security;
alter table public.price_plans enable row level security;
revoke all on public.plans, public.price_plans from anon, authenticated;

-- The fixed list of plan names becomes a reference to plans.
alter table public.subscriptions drop constraint subscriptions_plan_check;
alter table public.subscriptions
  add constraint subscriptions_plan_fkey foreign key (plan) references public.plans (plan);

-- Free memberships are per site too. Existing ones were given for Inbox.
alter table public.comps
  add column sites text[] not null default '{inbox}'
    constraint comps_sites_check check (sites <@ array['inbox', 'page', 'social'] and cardinality(sites) > 0);

-- True when the signed-in user may open this site's member pages today: a
-- linked subscription Stripe still treats as live on a plan that includes the
-- site, or an unexpired comp that does. A canceled subscription stays
-- 'active' in Stripe until its period ends.
create function public.has_access(p_site text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.subscriptions s
    join public.plans p on p.plan = s.plan
    where s.user_id = (select auth.uid())
      and s.status in ('active', 'trialing', 'past_due')
      and p_site = any (p.sites)
  ) or exists (
    select 1 from public.comps c
    where c.user_id = (select auth.uid())
      and (c.expires_at is null or c.expires_at > now())
      and p_site = any (c.sites)
  );
$$;

revoke execute on function public.has_access(text) from public, anon;
grant execute on function public.has_access(text) to authenticated;

-- What the Inbox site calls. Replacing it keeps its existing grants.
create or replace function public.has_access() returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.has_access('inbox');
$$;
