# Watchlist founding-member fulfillment (manual, until launch)

Founding seats are sold through two Stripe Payment Links (monthly and annual).
Payment does not create an account or send anything on its own, so every order
is fulfilled by hand until member sign-in, saved watchlists and automated
digests launch. This is the process the site's promises depend on:

- the welcome page says we email within a day to confirm the 5 brands;
- the Watchlist page, welcome page and terms say the first brief arrives within
  48 hours of payment, then every Monday until launch;
- the terms and refund policy refund every founding payment automatically if
  the Watchlist has not launched by March 31, 2027.

## Daily check (every morning, about 5 minutes)

1. Stripe Dashboard > Payments: look for new Watchlist (Founding) payments
   since yesterday. Turn on Stripe's email notification for successful
   payments so a sale is never found a day late.
2. For each new subscription, note the `client_reference_id` on the Checkout
   Session. `brand-<slug>` means the buyer came from that brand's page and
   wants it on their watchlist. `page-<path>` (such as `page-pile` or
   `page-tracker-black-friday-2026`) is the free page they came from. The owner
   alert email shows only `brand-` sources, so check Stripe for the rest.
3. Update the seat count (below). Stripe limits completed sessions per link,
   not across both, so the combined count is kept by hand.

## Per order

| When | Step |
| --- | --- |
| Within 24 hours | Email the buyer from the support address: thank them, confirm the brand from `client_reference_id` if any, and ask for the rest of their 5 brands (from brands on the scoreboard) and what they want to learn from them. |
| Within 48 hours of payment | Send the first brief, prepared by hand (format below). If they haven't picked brands yet, send it on the starting brand or on the 5 brands closest to their category, and say so. |
| Every Monday until launch | Send that week's brief for their 5 brands. |
| Same day | Record the member in the tracker (below). |

The 48-hour clock starts at payment, not at their reply. Sales that land on a
Friday still need a brief by Sunday.

## The brief (manual Monday digest)

For each watched brand, from the scoreboard data:

- emails we received last week, and the change from the week before;
- the offers and discounts in them (subject lines and headline offer);
- the best and worst scoring send, with links to their teardown pages;
- anything unusual (new program, new cadence, a hard fail).

Close with two or three lines on what it means for the member's own program.
Link every claim to its teardown page. Note any collection gap that week.

## Tracker

Keep one private sheet (not in this repo) with one row per member: Stripe
customer id, plan (monthly or annual), payment date, first-brief sent date,
brands, Monday briefs sent, cancellation date. It is the source for the seat
count and for the March 31 refund if the launch slips.

## Seat count

The site advertises 25 founding seats across both plans. Until a shared
counter exists:

- set the Payment Links' "limit the number of payments" to 15 (monthly) and
  10 (annual) so Stripe can never sell more than 25 in total (lower them if
  free founding memberships, recorded in `public.comps`, count toward the 25,
  and add 1 to a link for each live test purchase made on it);
- if one plan sells out first, move unused seats to it by raising that link's
  limit and lowering the other's by the same number;
- at 25 total, deactivate both links and set `SITE.founding.monthlyLink` and
  `annualLink` to `null` in `src/config/site.ts`, which switches the page back
  to the waitlist.

## Cancellations and refunds

- Cancellation requests by email: cancel in Stripe the same business day
  ("at period end" unless they ask for a refund). The terms promise access to
  the end of the paid term, so keep sending briefs until then.
- Refund requests within 14 days of a charge: refund that charge in full and
  cancel.
- Launch deadline: if the Watchlist has not launched by March 31, 2027 (as the
  terms define it), refund every founding payment in the tracker without
  waiting to be asked. Keep enough cash on hand to cover all of them.

## Stripe settings to keep in line with the site

- Product description on both links should read: "Founding members keep their
  original subscription rate for as long as their membership remains active.
  If Watchlist has not launched by March 31, 2027, all founding membership
  payments will be automatically refunded in full."
- After-payment behavior on both links: redirect to `/founding-welcome/`, not
  Stripe's confirmation message, because that page states the 24-hour email
  and 48-hour first brief.
- Payment limits as above.
