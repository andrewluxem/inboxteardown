---
title: "Privacy"
description: "What Inbox Teardown collects when you sign up, buy a founding membership or use a member account, who stores it, and how to ask for deletion."
---

## What we collect

When you sign up, the form sends two things: the email address you type in, and which list you joined (the newsletter, the Watchlist waitlist, or the Black Friday tracker alert). The signup form has no other fields to fill in. The form also has a hidden field that only spam bots fill in; it is empty when you submit.

With your signup we also record the time you signed up and the page you signed up from (its path, without any query string). We do not store your IP address with your signup, and there is no confirmation email to click.

## Who stores it

Signups are stored by {emailProvider}, in a database table that only this site's signup service can read or write. See [Supabase's privacy policy](https://supabase.com/privacy).

Payments are processed and stored by Stripe, as described under Payments below.

## Payments

Founding memberships are sold through Stripe. When you buy, Stripe's checkout page collects your name, email address, company name if you give one, billing details and card information. We never see or store your full card number. Stripe shares with us your name, email, company, the plan you bought, your payment status, and the brand and last four digits of your card. We use these to provide the Watchlist, send receipts and service notices, handle refunds, and keep the tax and accounting records we are required to keep. Stripe handles this data under its own privacy policy: https://stripe.com/privacy

To cancel or ask a billing question, email support@inboxteardown.com. If you ask us to delete your data, we delete what we hold except payment records we are required to keep.

## Member accounts

Member accounts are set up by us, for members and for testers we invite. For each account we store your email address, a one-way hash of your password (never the password itself), when the account was created and last used to sign in, the access it has, and the brands you save to your watchlist. We use this to sign you in and show you your watchlist. Accounts are stored by Supabase, separately from newsletter signups.

If a member page fails, an error report goes to [Sentry](https://sentry.io/privacy/) with the error, the page address and your account's ID. We do not add your email address, password or cookies to it.

To have your account and watchlist deleted, email {contactEmail}.

## Cookies

The public pages of this site do not set cookies and do not store anything in your browser.

If you sign in to a member account, we set cookies that keep you signed in. They are used only for that, cannot be read by scripts on the page, and are removed when you sign out. If you don't sign out, your browser can keep them for up to 400 days.

The fonts are served from this site, not from a font service.

## Analytics

The site uses Vercel Web Analytics, and no other analytics or third-party scripts. Its script is loaded from this site's own domain, and it reports page views to Vercel.

Vercel Web Analytics uses no third-party cookies and records page views anonymously. To tell visitors apart, it uses a hash of the incoming request, which is discarded after 24 hours. For each page view it stores the time, the URL, the referrer, filtered query parameters, your location to the city level, and your operating system, browser and device type. See [Vercel's Web Analytics privacy documentation](https://vercel.com/docs/analytics/privacy-policy).

## Hosting

The site is hosted on Vercel. As with any website, loading a page sends your browser's request, including your IP address, to the host.

Vercel processes that request data, including your IP address, to serve the site. See [Vercel's privacy notice](https://vercel.com/legal/privacy-notice).

## Unsubscribe and deletion

To unsubscribe or to have your address deleted, email {contactEmail}. We handle unsubscribe and deletion requests within 30 days.

## About the emails we score

A dedicated inbox subscribes to brands' public marketing email. The scores on this site are commentary on that email.

## Contact

Questions about this page: {contactEmail}.

## Effective date

This policy takes effect on December 27, 2026.
