-- Owner alert emails from the inboxteardown-stripe-webhook edge function. A
-- row is inserted (claimed) before an alert is sent, keyed by the Stripe event
-- id, so Stripe's retries and duplicate deliveries send at most one email per
-- event. sent_at is set when Resend accepts the email; error is set when the
-- send failed (that alert is not retried). Service role only.

create table public.owner_alerts (
  stripe_event_id text primary key,
  kind text not null
    constraint owner_alerts_kind_check check (kind in ('new_member', 'payment_failed', 'cancel_scheduled', 'canceled')),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  error text
);

alter table public.owner_alerts enable row level security;
revoke all on table public.owner_alerts from anon, authenticated;
