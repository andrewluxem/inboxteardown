-- Member access for the inboxteardown-members project: admins, comps, the two
-- access checks the site calls, row security for signed-in users, and one
-- admin-only member list. The site only ever uses the publishable key plus
-- the signed-in user's session; no service-role key is needed on Vercel.

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.comps (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  reason text not null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index comps_user_id_idx on public.comps (user_id);

alter table public.admins enable row level security;
alter table public.comps enable row level security;
revoke all on public.admins, public.comps from anon, authenticated;

-- True when the signed-in user is an admin.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

-- True when the signed-in user may see the member dashboard today: a linked
-- subscription Stripe still treats as live, or an unexpired comp. A canceled
-- subscription stays 'active' in Stripe until its period ends.
create function public.has_access() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = (select auth.uid()) and s.status in ('active', 'trialing', 'past_due')
  ) or exists (
    select 1 from public.comps c
    where c.user_id = (select auth.uid()) and (c.expires_at is null or c.expires_at > now())
  );
$$;

revoke execute on function public.is_admin(), public.has_access() from public, anon;
grant execute on function public.is_admin(), public.has_access() to authenticated;

-- Members read their own rows; admins read everything. No one writes through
-- the API: the webhook and comp grants use the service role or SQL.
grant select on public.subscriptions, public.comps, public.admins, public.stripe_events to authenticated;

create policy subscriptions_select on public.subscriptions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy comps_select on public.comps for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy admins_select on public.admins for select to authenticated
  using (user_id = (select auth.uid()));
create policy stripe_events_select on public.stripe_events for select to authenticated
  using ((select public.is_admin()));

-- Admin member list: every login and every subscription, joined. Empty for
-- anyone who is not an admin.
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
  is_admin boolean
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
    exists (select 1 from public.admins a where a.user_id = u.id)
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
