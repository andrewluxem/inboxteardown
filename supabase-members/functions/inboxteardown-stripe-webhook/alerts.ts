// Owner alerts: the plain-text emails the webhook sends the owner when a
// founding member signs up, a payment fails, or a subscription is canceled.
// Pure, like lib.ts, so vitest can import it (tests/stripe-webhook.test.ts).
// Sending, the once-per-event claim and error handling live in index.ts.

import { INBOX_PLANS } from './lib.ts';

type Obj = Record<string, unknown>;

export type AlertKind = 'new_member' | 'payment_failed' | 'cancel_scheduled' | 'canceled';

export interface OwnerAlert {
  kind: AlertKind;
  subject: string;
  text: string;
}

/** What the webhook already knows about the subscription the event is about. */
export interface AlertContext {
  subscriptionId: string;
  email: string | null;
  plan: string;
  status: string;
  livemode: boolean;
}

const str = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

const PLAN_LABEL: Record<string, string> = {
  founding_monthly: 'Founding monthly',
  founding_annual: 'Founding annual',
  standard_monthly: 'Standard monthly',
  teardown_monthly: 'Teardown membership',
  social: 'Social Watchlist',
};
const planLabel = (plan: string): string => PLAN_LABEL[plan] ?? `Unknown plan (${plan})`;

export function money(cents: number | null, currency: unknown): string {
  if (cents === null) return 'unknown';
  const code = (str(currency) ?? 'usd').toUpperCase();
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${code}`;
  }
}

/** A Stripe unix timestamp in Mountain Time, as "Dec 19, 2026, 1:07 AM MST"; the owner reads these by eye. */
export function when(seconds: number | null): string | null {
  if (seconds === null) return null;
  return new Date(seconds * 1000).toLocaleString('en-US', {
    timeZone: 'America/Denver', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  });
}

/** The value of the checkout's required "Company name" custom field, if any. */
export function companyFrom(session: Obj): string | null {
  const fields = Array.isArray(session.custom_fields) ? (session.custom_fields as Obj[]) : [];
  for (const f of fields) {
    const label = str((f.label as Obj | undefined)?.custom) ?? '';
    if (!/company/i.test(`${str(f.key) ?? ''} ${label}`)) continue;
    const value = str((f.text as Obj | undefined)?.value) ?? str((f.dropdown as Obj | undefined)?.value);
    if (value) return value.trim();
  }
  return null;
}

/** The brand a buyer came from: brand pages set client_reference_id=brand-<slug>. */
export function sourceBrand(session: Obj): string | null {
  const ref = str(session.client_reference_id);
  return ref?.startsWith('brand-') ? ref.slice('brand-'.length) : null;
}

function dashboardLink(ctx: AlertContext): string {
  return `https://dashboard.stripe.com/${ctx.livemode ? '' : 'test/'}subscriptions/${ctx.subscriptionId}`;
}

function build(kind: AlertKind, subject: string, ctx: AlertContext, lines: Array<string | null>, note?: string): OwnerAlert {
  const body = [
    ...lines.filter((l): l is string => l !== null),
    `Plan: ${planLabel(ctx.plan)}`,
    `Subscription status now: ${ctx.status}`,
    `Stripe: ${dashboardLink(ctx)}`,
  ];
  if (note) body.push('', note);
  body.push('', 'Sent by the inboxteardown-stripe-webhook edge function. One email per Stripe event.');
  return { kind, subject: `${ctx.livemode ? '' : '[TEST] '}${subject}`, text: body.join('\n') };
}

/**
 * The owner alert for a Stripe event, or null when the event needs none.
 * `previous` is event.data.previous_attributes (subscription.updated only).
 */
export function ownerAlertFor(type: string, object: Obj, ctx: AlertContext, previous?: Obj | null): OwnerAlert | null {
  const who = ctx.email ?? 'unknown email';
  switch (type) {
    case 'checkout.session.completed': {
      if (object.mode !== 'subscription') return null;
      const company = companyFrom(object);
      const brand = sourceBrand(object);
      const created = num(object.created);
      const details = object.customer_details as Obj | undefined;
      const discount = num((object.total_details as Obj | undefined)?.amount_discount);
      const inbox = INBOX_PLANS.has(ctx.plan);
      const brief = created === null
        ? 'Start the 48-hour brief: confirm their 5 brands and send the first hand-built brief.'
        : `Start the 48-hour brief: confirm their 5 brands and send the first hand-built brief by ${when(created + 48 * 3600)}.`;
      const unmapped = "The webhook doesn't recognize this price, so it opens no site. If it is a Teardown membership, add the price id to the webhook's secrets and resend this event from Stripe.";
      return build('new_member', `New ${inbox ? 'founding ' : ''}member: ${company ?? who}`, ctx, [
        `Email: ${who}`,
        `Name: ${str(details?.name) ?? 'not given'}`,
        `Company: ${company ?? 'not given'}`,
        `Charged today: ${money(num(object.amount_total), object.currency)}${discount ? ` (after a ${money(discount, object.currency)} discount)` : ''}`,
        `Came from: ${brand ? `the ${brand} brand page` : 'a direct Payment Link (no brand page)'}`,
        created === null ? null : `Bought: ${when(created)}`,
      ], inbox ? brief : ctx.plan === 'unknown' ? unmapped : undefined);
    }

    case 'invoice.payment_failed': {
      const next = num(object.next_payment_attempt);
      return build('payment_failed', `Payment failed: ${who}`, ctx, [
        `Email: ${who}`,
        `Amount due: ${money(num(object.amount_due), object.currency)}`,
        `Attempt: ${num(object.attempt_count) ?? 'unknown'}`,
        `Next retry: ${next === null ? 'none scheduled (Stripe has stopped retrying)' : when(next)}`,
        str(object.hosted_invoice_url) ? `Invoice: ${str(object.hosted_invoice_url)}` : null,
      ], 'Stripe retries on its own schedule. If retries run out the subscription is canceled and you get a cancellation alert.');
    }

    case 'customer.subscription.updated': {
      // Only the moment a cancellation gets scheduled: cancel_at_period_end
      // flips on, or a cancel_at date appears where there was none.
      if (!previous) return null;
      const flipped = 'cancel_at_period_end' in previous && !previous.cancel_at_period_end && object.cancel_at_period_end === true;
      const dated = 'cancel_at' in previous && previous.cancel_at == null && num(object.cancel_at) !== null;
      if (!flipped && !dated) return null;
      const reason = cancellationLines(object);
      return build('cancel_scheduled', `Cancellation scheduled: ${who}`, ctx, [
        `Email: ${who}`,
        `Access ends: ${when(num(object.cancel_at)) ?? 'at the end of the current period'}`,
        ...reason,
      ], 'They keep access until then. You get another email when it actually ends.');
    }

    case 'customer.subscription.deleted': {
      return build('canceled', `Subscription canceled: ${who}`, ctx, [
        `Email: ${who}`,
        `Member since: ${when(num(object.start_date)) ?? 'unknown'}`,
        `Ended: ${when(num(object.ended_at) ?? num(object.canceled_at)) ?? 'unknown'}`,
        ...cancellationLines(object),
      ]);
    }

    default:
      return null;
  }
}

function cancellationLines(sub: Obj): string[] {
  const c = sub.cancellation_details as Obj | undefined;
  const lines: string[] = [];
  if (str(c?.reason)) lines.push(`Reason: ${str(c?.reason)}`);
  if (str(c?.feedback)) lines.push(`Feedback: ${str(c?.feedback)}`);
  if (str(c?.comment)) lines.push(`Comment: ${str(c?.comment)}`);
  return lines;
}
