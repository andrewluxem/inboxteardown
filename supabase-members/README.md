# Members project (`inboxteardown-members`)

Everything here targets the dedicated Supabase project for Watchlist members,
not the shared content-pipeline project that `../supabase/` (signups) targets.
Keeping the two apart keeps member logins out of the content-pipeline user pool.

Phase 0 (December 2026) is **record only**: the Stripe webhook keeps
`public.subscriptions` current, and nothing links a subscription to a login or
emails members. Linking and invites arrive behind a flag in launch week. The
one email it does send is an owner alert to Andrew (see below).

## Contents

| Path | What |
| --- | --- |
| `migrations/20261215010000_subscriptions.sql` | `subscriptions` and `stripe_events`, RLS on, no anon/authenticated access |
| `migrations/20261219010000_owner_alerts.sql` | `owner_alerts`: one row per Stripe event an owner alert was claimed for |
| `migrations/20261226210000_site_access.sql` | `plans` (the sites each plan opens), `price_plans`, sites on comps, `has_access(site)` |
| `functions/inboxteardown-stripe-webhook/` | Edge function: verifies the Stripe signature, fetches the subscription, upserts the row |

Pure helpers live in `lib.ts` and `alerts.ts` and are tested by `tests/stripe-webhook.test.ts`.

## Setup

1. Apply the migration to the members project.
2. Deploy the function with JWT verification off (Stripe signs its requests instead):
   `supabase functions deploy inboxteardown-stripe-webhook --no-verify-jwt --project-ref <members ref>`
3. In Stripe (live mode), add a webhook endpoint at
   `https://<members ref>.supabase.co/functions/v1/inboxteardown-stripe-webhook` for
   `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`,
   `customer.subscription.deleted`, `invoice.paid` and `invoice.payment_failed`.
4. Set the secrets: `STRIPE_WEBHOOK_SECRET` (the endpoint's signing secret),
   `STRIPE_SECRET_KEY` (a restricted key with read on Customers, Checkout Sessions and
   Subscriptions), `STRIPE_PRICE_FOUNDING_MONTHLY`, `STRIPE_PRICE_FOUNDING_ANNUAL`.
   Optional: `SENTRY_DSN` to report failed events and runs of bad signatures to Sentry.
5. Send a test event from the Stripe dashboard and check `stripe_events` gets a row.

Backfill: Stripe showed no founding sales as of 2026-12-11, so there is nothing to
backfill. If any sale lands before the endpoint exists, resend its
`customer.subscription.created` event from the Stripe dashboard and the function
records it.

## Which sites a member can open

Page Teardown and Social Teardown members will use this project too. Each row in
`public.plans` lists the sites a plan opens, and each site asks
`has_access('inbox')`, `has_access('page')` or `has_access('social')` for the
signed-in user. `has_access()` with no argument means Inbox. Every membership is
one Stripe price on one subscription, so moving someone to all-access means
changing the price on their subscription, and the webhook updates their plan.

Inbox's own prices stay in the function's secrets. For any other price, add a row:

```sql
insert into public.price_plans (price_id, plan) values ('price_...', 'social');
```

A price in neither place is recorded as `unknown` and opens nothing. After adding
a missing one, resend the subscription's event from Stripe. A plan with its own
name (a founding or annual variant, for example) needs a row in `plans` first.

Rollout order: apply the migration, then deploy the function. `price_plans` is
only read for prices outside the secrets.

A free membership opens Inbox unless its `comps.sites` says otherwise.

`supabase-members/tests/site-access.sql` checks all of this against a throwaway Postgres; the
command is at the top of the file. It isn't part of CI.

## Owner alerts

The webhook emails the owner, through Resend, for four events:

| Event | Email |
| --- | --- |
| `checkout.session.completed` (subscription) | New founding member: company, email, amount, source brand page, 48-hour brief deadline |
| `invoice.payment_failed` | Payment failed: amount, attempt number, next retry, invoice link |
| `customer.subscription.updated` (cancel just scheduled) | Cancellation scheduled: when access ends, reason/feedback |
| `customer.subscription.deleted` | Subscription canceled: member since, ended, reason/feedback |

Alerts are off until both secrets are set: `RESEND_API_KEY` and `OWNER_ALERT_EMAIL`
(the address to alert; kept out of the repo). `OWNER_ALERT_FROM` is optional. Without
it the sender is `onboarding@resend.dev`, which Resend only delivers to the email the
Resend account was created with, so sign up with the alert address or verify a domain
and set `OWNER_ALERT_FROM` (for example `Inbox Teardown <alerts@mail.inboxteardown.com>`).

Guarantees: an alert is sent only after the event is recorded, never changes the
response Stripe gets (a failed send is logged, written to `owner_alerts.error` and
reported to Sentry as a warning, and the event still answers 200), and each Stripe
event id is claimed in `owner_alerts` before sending, so retries and duplicate
deliveries send at most one email. A failed send is not retried.

Check delivery: `select * from public.owner_alerts order by created_at desc;`
