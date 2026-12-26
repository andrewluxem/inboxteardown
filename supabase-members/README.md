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
| `migrations/20261216010000_member_access.sql` | `admins`, `comps`, the access functions and member read policies |
| `migrations/20261226010000_product_access.sql` | Per-product access: `plan_products`, `comps.products`, `has_access(product)` |
| `migrations/20261226020000_watchlists.sql` | `watchlist_brands`: saved brands, 5 per login, own rows only |
| `migrations/20261226213000_social_plan.sql` | The `social` plan, which opens Social only |
| `migrations/20261219010000_owner_alerts.sql` | `owner_alerts`: one row per Stripe event an owner alert was claimed for |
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

## Access by product

Inbox, Page and Social Teardown share this project. Each site calls
`has_access('<product>')` with its own product (`inbox`, `page` or `social`).

- `plan_products` says what each plan opens. A plan with no row, including
  `unknown`, opens nothing.
- Founding plans open Inbox only.
- A comp opens the products it lists, Inbox by default:
  `insert into public.comps (user_id, reason, products, expires_at) values ('<user id>', 'Alpha tester', '{inbox}', '2027-02-28');`
- `social` is the Social Watchlist and opens Social only. `teardown_monthly` is the
  planned membership for all three sites.
- The webhook maps prices to those two plans from the optional secrets
  `STRIPE_PRICES_SOCIAL` and `STRIPE_PRICES_TEARDOWN` (price ids, comma separated). Set
  the secret before selling a price. If one sells first it is recorded as `unknown`:
  set the secret, then resend the event from Stripe.

Apply new migrations one at a time from this repo. The live migration versions differ
from these file names, so `supabase db push` would try to run old ones again.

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
