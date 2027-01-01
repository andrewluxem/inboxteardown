// Stripe webhook for the Watchlist. It verifies each event, fetches the
// subscription's current state from Stripe (so replays and out-of-order events
// converge), and upserts public.subscriptions. A database trigger links the
// purchase to a login with the same confirmed email
// (migrations/20261230060000_link_purchases.sql).
//
// Member invites (optional): with MEMBER_INVITES=on, a live purchase with no
// login gets one Supabase invite email to set a password. Like owner alerts,
// an invite never changes the response Stripe gets.
//
// Deployed with --no-verify-jwt: Stripe sends no Supabase key; the Stripe
// signature is the authentication.
//
// Secrets (supabase secrets set): STRIPE_SECRET_KEY (a restricted key with
// read access to Customers, Checkout Sessions and Subscriptions is enough),
// STRIPE_WEBHOOK_SECRET, and the price ids STRIPE_PRICE_FOUNDING_MONTHLY,
// STRIPE_PRICE_FOUNDING_ANNUAL, STRIPE_PRICE_STANDARD_MONTHLY (optional),
// and SENTRY_DSN (optional: when set, failures are reported to Sentry).
// STRIPE_PRICES_SOCIAL and STRIPE_PRICES_TEARDOWN (optional) hold the price ids,
// comma separated, of the Social Watchlist and the all-sites membership.
//
// Owner alerts (optional): with RESEND_API_KEY and OWNER_ALERT_EMAIL set, the
// owner gets one plain-text email per new founding member, failed payment,
// scheduled cancellation and ended subscription. OWNER_ALERT_FROM overrides
// the sender (default: Resend's onboarding@resend.dev, which only delivers to
// the Resend account's own address). An alert never changes the response
// Stripe gets: a failed send is logged and reported, and the event still
// answers 200. Each Stripe event id is claimed in public.owner_alerts before
// sending, so retries and duplicate deliveries send at most one email.

import * as Sentry from 'npm:@sentry/deno@11';
import Stripe from 'npm:stripe@17';
import { ownerAlertFor, type AlertContext } from './alerts.ts';
import { inviteMember, type Purchase } from './invites.ts';
import { HANDLED, lower, priceList, sessionEmail, subscriptionIdFrom, toRow, type PriceIds } from './lib.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const WEBHOOK_SECRET = Deno.env.get('STRIPE_WEBHOOK_SECRET')!;
const PRICES: PriceIds = {
  foundingMonthly: Deno.env.get('STRIPE_PRICE_FOUNDING_MONTHLY') ?? undefined,
  foundingAnnual: Deno.env.get('STRIPE_PRICE_FOUNDING_ANNUAL') ?? undefined,
  standardMonthly: Deno.env.get('STRIPE_PRICE_STANDARD_MONTHLY') ?? undefined,
  teardown: priceList(Deno.env.get('STRIPE_PRICES_TEARDOWN')),
  social: priceList(Deno.env.get('STRIPE_PRICES_SOCIAL')),
};

// Edge functions share one isolate across requests, so Sentry's automatic
// integrations are off and each report carries only what is set on it. No
// payloads, emails or headers are sent: just the error, the event type and
// the Stripe ids.
//
// sendClientReports is off because the SDK's client-report timer calls
// Deno.unrefTimer on Supabase's edge runtime, which throws "expected f64" and
// crashed every request at boot (first live checkout, 2026-12-19). Sentry
// must never take the webhook down, so a failed init only disables reporting.
let SENTRY = false;
if (Deno.env.get('SENTRY_DSN')) {
  try {
    Sentry.init({
      dsn: Deno.env.get('SENTRY_DSN'),
      defaultIntegrations: false,
      sendClientReports: false,
      tracesSampleRate: 0,
      environment: 'production',
    });
    SENTRY = true;
  } catch (err) {
    console.error(`Sentry init failed, reporting off: ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function report(err: unknown, context: Record<string, string | null>, level: 'error' | 'warning' = 'error'): Promise<void> {
  if (!SENTRY) return;
  Sentry.withScope((scope) => {
    scope.setLevel(level);
    scope.setTag('function', 'inboxteardown-stripe-webhook');
    for (const [k, v] of Object.entries(context)) if (v) scope.setTag(k, v);
    if (err instanceof Error) Sentry.captureException(err);
    else Sentry.captureMessage(String(err));
  });
  await Sentry.flush(2000);
}

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  httpClient: Stripe.createFetchHttpClient(),
});
const crypto = Stripe.createSubtleCryptoProvider();

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') ?? '';
const OWNER_ALERT_EMAIL = Deno.env.get('OWNER_ALERT_EMAIL') ?? '';
const MEMBER_INVITES = Deno.env.get('MEMBER_INVITES') === 'on';
const OWNER_ALERT_FROM = Deno.env.get('OWNER_ALERT_FROM') || 'Inbox Teardown <onboarding@resend.dev>';

async function upsert(table: string, conflict: string, row: Record<string, unknown>): Promise<void> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?on_conflict=${conflict}`, {
    method: 'POST',
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(row),
  });
  if (!res.ok) throw new Error(`${table} upsert ${res.status}: ${await res.text()}`);
}

const restHeaders = (prefer: string) => ({
  apikey: SERVICE_ROLE_KEY,
  Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
  'Content-Type': 'application/json',
  Prefer: prefer,
});

// Claims an event for alerting. True only for the first caller: a retry or a
// concurrent duplicate delivery finds the row already there and gets false.
async function claimAlert(eventId: string, kind: string): Promise<boolean> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/owner_alerts?on_conflict=stripe_event_id`, {
    method: 'POST',
    headers: restHeaders('resolution=ignore-duplicates,return=representation'),
    body: JSON.stringify({ stripe_event_id: eventId, kind }),
  });
  if (!res.ok) throw new Error(`owner_alerts claim ${res.status}: ${await res.text()}`);
  return ((await res.json()) as unknown[]).length > 0;
}

async function markAlert(eventId: string, patch: Record<string, unknown>): Promise<void> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/owner_alerts?stripe_event_id=eq.${encodeURIComponent(eventId)}`, {
    method: 'PATCH',
    headers: restHeaders('return=minimal'),
    body: JSON.stringify(patch),
  });
  if (!res.ok) console.error(`owner_alerts update ${res.status}: ${await res.text()}`);
}

// Never throws: the webhook's answer to Stripe must not depend on email.
async function sendOwnerAlert(event: Stripe.Event, object: Record<string, unknown>, ctx: AlertContext): Promise<void> {
  try {
    const previous = (event.data as { previous_attributes?: Record<string, unknown> }).previous_attributes ?? null;
    const alert = ownerAlertFor(event.type, object, ctx, previous);
    if (!alert) return;
    if (!RESEND_API_KEY || !OWNER_ALERT_EMAIL) {
      console.log(`owner alert ${alert.kind} for ${event.id} skipped: RESEND_API_KEY or OWNER_ALERT_EMAIL not set`);
      return;
    }
    if (!(await claimAlert(event.id, alert.kind))) {
      console.log(`owner alert for ${event.id} already sent or in flight; skipping`);
      return;
    }
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
          // Resend drops a repeat of this key for 24 hours: a second guard
          // behind the owner_alerts claim.
          'Idempotency-Key': `owner-alert/${event.id}`,
        },
        body: JSON.stringify({ from: OWNER_ALERT_FROM, to: [OWNER_ALERT_EMAIL], subject: alert.subject, text: alert.text }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
      await markAlert(event.id, { sent_at: new Date().toISOString() });
      console.log(`owner alert ${alert.kind} sent for ${event.id}`);
    } catch (err) {
      // The claim stays, so a Stripe retry won't send a late duplicate; the
      // error column and Sentry say this one never went out.
      await markAlert(event.id, { error: err instanceof Error ? err.message : String(err) });
      throw err;
    }
  } catch (err) {
    console.error(`owner alert failed for ${event.type} ${event.id}: ${err instanceof Error ? err.message : String(err)}`);
    try {
      await report(err, { stripe_event_type: event.type, stripe_event_id: event.id, part: 'owner_alert' }, 'warning');
    } catch {
      // Reporting is best effort too.
    }
  }
}

// Never throws, for the same reason as sendOwnerAlert.
async function sendInvite(event: Stripe.Event, purchase: Purchase): Promise<void> {
  if (!MEMBER_INVITES) return;
  try {
    const result = await inviteMember(purchase, SUPABASE_URL, SERVICE_ROLE_KEY);
    console.log(`member invite for ${purchase.stripe_subscription_id}: ${result}`);
  } catch (err) {
    console.error(`member invite failed for ${purchase.stripe_subscription_id}: ${err instanceof Error ? err.message : String(err)}`);
    try {
      // Supabase's error text can repeat the address, so only the ids are reported.
      await report('Member invite failed', { stripe_event_type: event.type, stripe_event_id: event.id, part: 'member_invite' }, 'warning');
    } catch {
      // Reporting is best effort too.
    }
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const signature = req.headers.get('stripe-signature');
  if (!signature) return new Response('Missing signature', { status: 400 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, WEBHOOK_SECRET, undefined, crypto);
  } catch (err) {
    console.warn(`signature check failed: ${err instanceof Error ? err.message : String(err)}`);
    // One bad request is noise; a run of them means the signing secret is wrong.
    await report('Stripe webhook signature check failed', {}, 'warning');
    return new Response('Bad signature', { status: 400 });
  }

  try {
    const object = event.data.object as unknown as Record<string, unknown>;
    const subId = HANDLED.has(event.type) ? subscriptionIdFrom({ type: event.type, data: { object } }) : null;

    if (subId) {
      let sub: Stripe.Subscription;
      try {
        sub = await stripe.subscriptions.retrieve(subId, { expand: ['customer'] });
      } catch (err) {
        // Dashboard test events name subscriptions that don't exist. Record
        // the event and answer 200 so Stripe doesn't retry a payload that
        // can never succeed; a real subscription always resolves.
        if ((err as { code?: string }).code !== 'resource_missing') throw err;
        console.warn(`${event.type} ${event.id}: subscription ${subId} not found in Stripe; recorded event only`);
        await upsert('stripe_events', 'id', { id: event.id, type: event.type, stripe_subscription_id: subId });
        return new Response('ok (subscription not found)', { status: 200 });
      }
      const customer = sub.customer as Stripe.Customer | Stripe.DeletedCustomer;
      let email = 'deleted' in customer && customer.deleted ? null : lower((customer as Stripe.Customer).email);
      if (!email && event.type === 'checkout.session.completed') email = sessionEmail(object);
      const row = toRow(sub as unknown as Record<string, unknown>, email, PRICES);
      await upsert('subscriptions', 'stripe_subscription_id', { ...row });
      console.log(`recorded ${event.type} ${subId} status=${row.status} plan=${row.plan}`);
      await upsert('stripe_events', 'id', { id: event.id, type: event.type, stripe_subscription_id: subId });
      // Only after the event is recorded, so a 500 and Stripe's retry come
      // before any email; the claim keeps the retry from sending twice.
      await sendOwnerAlert(event, object, {
        subscriptionId: subId, email: row.email, plan: row.plan, status: row.status, livemode: event.livemode,
      });
      await sendInvite(event, row);
      return new Response('ok', { status: 200 });
    }

    await upsert('stripe_events', 'id', { id: event.id, type: event.type, stripe_subscription_id: subId });
    return new Response('ok', { status: 200 });
  } catch (err) {
    // 500 makes Stripe retry with backoff; the handler is safe to repeat.
    console.error(`failed ${event.type} ${event.id}: ${err instanceof Error ? err.message : String(err)}`);
    await report(err, { stripe_event_type: event.type, stripe_event_id: event.id });
    return new Response('Error', { status: 500 });
  }
});
