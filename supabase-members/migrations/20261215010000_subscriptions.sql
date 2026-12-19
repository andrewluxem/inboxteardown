-- Members project (inboxteardown-members), phase 0: a record of Stripe
-- subscriptions, written only by the inboxteardown-stripe-webhook edge
-- function with the service role. Nothing is linked to a login yet: user_id
-- stays null until linking is switched on in launch week, and the webhook
-- never writes it. anon and authenticated get no access; member read policies
-- arrive with login in phase 1.

create table public.subscriptions (
  stripe_subscription_id text primary key,
  stripe_customer_id text not null,
  email text
    constraint subscriptions_email_lower check (email = lower(email)),
  user_id uuid references auth.users (id) on delete set null,
  plan text not null
    constraint subscriptions_plan_check check (plan in ('founding_monthly', 'founding_annual', 'standard_monthly', 'unknown')),
  status text not null
    constraint subscriptions_status_check check (status in (
      'incomplete', 'incomplete_expired', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused'
    )),
  price_id text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_email_idx on public.subscriptions (email);
create index subscriptions_customer_idx on public.subscriptions (stripe_customer_id);
create index subscriptions_user_idx on public.subscriptions (user_id);

alter table public.subscriptions enable row level security;
revoke all on table public.subscriptions from anon, authenticated;

-- Every Stripe event the webhook handled, for auditing and replay checks.
create table public.stripe_events (
  id text primary key,
  type text not null,
  stripe_subscription_id text,
  received_at timestamptz not null default now()
);

alter table public.stripe_events enable row level security;
revoke all on table public.stripe_events from anon, authenticated;
