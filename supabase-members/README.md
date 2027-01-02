# Members project (`inboxteardown-members`)

Everything here targets the dedicated Supabase project for Watchlist members,
not the shared content-pipeline project that `../supabase/` (signups) targets.
Keeping the two apart keeps member logins out of the content-pipeline user pool.

The Stripe webhook keeps `public.subscriptions` current, and the database links each
purchase to the login with the same confirmed email. Invites to members are off until
`MEMBER_INVITES` is set (see "Logins for paying members"). The webhook can also send
owner alerts to Andrew (see below).

## Contents

| Path | What |
| --- | --- |
| `migrations/20261215010000_subscriptions.sql` | `subscriptions` and `stripe_events`, RLS on, no anon/authenticated access |
| `migrations/20261216010000_member_access.sql` | `admins`, `comps`, the access functions and member read policies |
| `migrations/20261226010000_product_access.sql` | Per-product access: `plan_products`, `comps.products`, `has_access(product)` |
| `migrations/20261226020000_watchlists.sql` | `watchlist_brands`: saved brands, 5 per login, own rows only |
| `migrations/20261226213000_social_plan.sql` | The `social` plan, which opens Social only |
| `migrations/20261219010000_owner_alerts.sql` | `owner_alerts`: one row per Stripe event an owner alert was claimed for |
| `migrations/20261230060000_link_purchases.sql` | Links purchases to logins by confirmed email; `member_invites`, one row per invited purchase |
| `functions/inboxteardown-stripe-webhook/` | Edge function: verifies the Stripe signature, fetches the subscription, upserts the row |

Pure helpers live in `lib.ts`, `alerts.ts` and `invites.ts` and are tested by
`tests/stripe-webhook.test.ts` and `tests/member-invites.test.ts`.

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

## Member pages on the live site

Vercel previews always have the member pages. Production has `/login/` and `/app/`, never
`/admin/`, once `PUBLIC_MEMBERS_SUPABASE_URL` and `PUBLIC_MEMBERS_SUPABASE_KEY` are set for
Production in Vercel (same values as Preview) and the site is redeployed. Before that:

1. In Supabase Auth, turn public sign-ups off.
2. Check that the updated privacy page is live.

To take the pages down, remove either setting from Production and redeploy.

### Add a tester

1. Supabase > Authentication > Users > Add user, with their email, a strong password and
   Auto Confirm on.
2. Give them access with an end date:
   `insert into public.comps (user_id, reason, products, expires_at) select id, 'Alpha tester', '{inbox}', '2027-02-28' from auth.users where email = 'tester@example.com';`
3. Send them the address and password separately. They can change the password on their account page.

To end access early, delete their `comps` row. To delete the account and its watchlist, delete the user.

## Logins for paying members

With invites on, a purchase leads to a login like this:

1. The webhook records the purchase. If a login already has that email, confirmed, the
   database links them and no invite is sent.
2. Otherwise Supabase emails an invite that opens `/set-password/`.
3. Setting a password confirms the email, which links the purchase and opens `/app/`.

An expired invite is not a dead end: `/forgot-password/` sends the same person a new link.
Someone who paid with a different email than their login is linked by hand:
`update public.subscriptions set user_id = '<user id>' where stripe_subscription_id = '<sub id>';`

To turn invites on:

1. Apply `20261230060000_link_purchases.sql`.
2. In Supabase > Authentication, set the site URL to `https://www.inboxteardown.com`, keep
   public sign-ups off, set the minimum password length to 10, and set up custom SMTP.
   Supabase's built-in sender only delivers to the project's own team.
3. Point both email templates at the site. The default links would skip `/set-password/`,
   and an email scanner opening one would use it up:
   - Invite user: `{{ .SiteURL }}/set-password/?token_hash={{ .TokenHash }}&type=invite`
   - Reset password: `{{ .SiteURL }}/set-password/?token_hash={{ .TokenHash }}&type=recovery`
4. Deploy the webhook, then set its `MEMBER_INVITES` secret to `on`.
5. For anyone who paid earlier, resend their `customer.subscription.created` event from Stripe.

Check invites: `select * from public.member_invites order by created_at desc;`. A failed
invite is not retried. Fix the cause in `error`, delete the row and resend the Stripe event.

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
