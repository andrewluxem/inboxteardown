-- Per-product access. One members project serves Inbox, Page and Social
-- Teardown, so each site asks about its own product instead of one yes/no for
-- everything. Plans and comps list the products they open; a price the
-- webhook doesn't recognize ('unknown') opens nothing.

-- Which products each plan opens. A plan with no row opens nothing.
create table public.plan_products (
  plan text not null,
  product text not null
    constraint plan_products_product_check check (product in ('inbox', 'page', 'social')),
  primary key (plan, product)
);

alter table public.plan_products enable row level security;
revoke all on public.plan_products from anon, authenticated;

-- Founding plans are Inbox-only for good: the March 31, 2027 refund promise
-- must never depend on Page or Social. teardown_monthly is the planned
-- all-sites membership; nothing sells it yet and the webhook never writes it.
insert into public.plan_products (plan, product) values
  ('founding_monthly', 'inbox'),
  ('founding_annual', 'inbox'),
  ('standard_monthly', 'inbox'),
  ('teardown_monthly', 'inbox'),
  ('teardown_monthly', 'page'),
  ('teardown_monthly', 'social');

alter table public.subscriptions drop constraint subscriptions_plan_check;
alter table public.subscriptions add constraint subscriptions_plan_check
  check (plan in ('founding_monthly', 'founding_annual', 'standard_monthly', 'teardown_monthly', 'unknown'));

-- Comps name their products. Existing comps become Inbox-only.
alter table public.comps add column products text[] not null default '{inbox}'
  constraint comps_products_check check (cardinality(products) > 0 and products <@ array['inbox', 'page', 'social']);

-- True when the signed-in user may open this product today: a linked
-- subscription Stripe still treats as live on a plan that includes it, or an
-- unexpired comp that names it.
create function public.has_access(product text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.subscriptions s
    join public.plan_products pp on pp.plan = s.plan
    where s.user_id = (select auth.uid())
      and s.status in ('active', 'trialing', 'past_due')
      and pp.product = has_access.product
  ) or exists (
    select 1 from public.comps c
    where c.user_id = (select auth.uid())
      and (c.expires_at is null or c.expires_at > now())
      and has_access.product = any (c.products)
  );
$$;

revoke execute on function public.has_access(text) from public, anon;
grant execute on function public.has_access(text) to authenticated;

-- The old no-argument check now means Inbox, so deploys built before this
-- migration keep working.
create or replace function public.has_access() returns boolean
language sql stable security definer set search_path = ''
as $$ select public.has_access('inbox'); $$;

-- Same admin list, plus the products each login can open today (empty for a
-- purchase that isn't linked to a login). A new return column needs a drop.
drop function public.admin_members();
create function public.admin_members()
returns table (
  user_id uuid,
  email text,
  signed_up_at timestamptz,
  last_sign_in_at timestamptz,
  stripe_subscription_id text,
  stripe_customer_id text,
  plan text,
  status text,
  current_period_end timestamptz,
  cancel_at_period_end boolean,
  subscribed_at timestamptz,
  comp_reason text,
  comp_expires_at timestamptz,
  is_admin boolean,
  products text[]
)
language sql stable security definer set search_path = ''
as $$
  select
    u.id,
    coalesce(u.email::text, s.email),
    u.created_at,
    u.last_sign_in_at,
    s.stripe_subscription_id,
    s.stripe_customer_id,
    s.plan,
    s.status,
    s.current_period_end,
    s.cancel_at_period_end,
    s.created_at,
    c.reason,
    c.expires_at,
    exists (select 1 from public.admins a where a.user_id = u.id),
    array(
      select pp.product from public.subscriptions s2
      join public.plan_products pp on pp.plan = s2.plan
      where s2.user_id = u.id and s2.status in ('active', 'trialing', 'past_due')
      union
      select unnest(c2.products) from public.comps c2
      where c2.user_id = u.id and (c2.expires_at is null or c2.expires_at > now())
      order by 1
    )
  from auth.users u
  full join public.subscriptions s on s.user_id = u.id
  left join lateral (
    select c.reason, c.expires_at from public.comps c
    where c.user_id = u.id and (c.expires_at is null or c.expires_at > now())
    order by c.created_at desc limit 1
  ) c on true
  where (select public.is_admin())
  order by coalesce(s.created_at, u.created_at) desc;
$$;

revoke execute on function public.admin_members() from public, anon;
grant execute on function public.admin_members() to authenticated;
