// Stripe webhook for the Watchlist, phase 0: RECORD ONLY. It verifies each
// event, fetches the subscription's current state from Stripe (so replays and
// out-of-order events converge), and upserts public.subscriptions. It does
// not link subscriptions to logins and sends no invites; both arrive behind a
// flag in launch week.
//
// Deployed with --no-verify-jwt: Stripe sends no Supabase key; the Stripe
// signature is the authentication.
//
// Secrets (supabase secrets set): STRIPE_SECRET_KEY (a restricted key with
// read access to Customers, Checkout Sessions and Subscriptions is enough),
// STRIPE_WEBHOOK_SECRET, and the price ids STRIPE_PRICE_FOUNDING_MONTHLY,
// STRIPE_PRICE_FOUNDING_ANNUAL, STRIPE_PRICE_STANDARD_MONTHLY (optional),
// and SENTRY_DSN (optional: when set, failures are reported to Sentry).

import * as Sentry from 'npm:@sentry/deno@11';
import Stripe from 'npm:stripe@17';
import { HANDLED, lower, sessionEmail, subscriptionIdFrom, toRow, type PriceIds } from './lib.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const WEBHOOK_SECRET = Deno.env.get('STRIPE_WEBHOOK_SECRET')!;
const PRICES: PriceIds = {
  foundingMonthly: Deno.env.get('STRIPE_PRICE_FOUNDING_MONTHLY') ?? undefined,
  foundingAnnual: Deno.env.get('STRIPE_PRICE_FOUNDING_ANNUAL') ?? undefined,
  standardMonthly: Deno.env.get('STRIPE_PRICE_STANDARD_MONTHLY') ?? undefined,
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
