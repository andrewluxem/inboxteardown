# Members project (`inboxteardown-members`)

Everything here targets the dedicated Supabase project for Watchlist members,
not the shared content-pipeline project that `../supabase/` (signups) targets.
Keeping the two apart keeps member logins out of the content-pipeline user pool.

Phase 0 (December 2026) is **record only**: the Stripe webhook keeps
`public.subscriptions` current, and nothing links a subscription to a login or
emails anyone. Linking and invites arrive behind a flag in launch week.

## Contents

| Path | What |
| --- | --- |
| `migrations/20261215010000_subscriptions.sql` | `subscriptions` and `stripe_events`, RLS on, no anon/authenticated access |
| `functions/inboxteardown-stripe-webhook/` | Edge function: verifies the Stripe signature, fetches the subscription, upserts the row |

Pure helpers live in `lib.ts` and are tested by `tests/stripe-webhook.test.ts`.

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
