// Pure helpers for the Stripe webhook: no Deno or network APIs, so vitest can
// import them (tests/stripe-webhook.test.ts).

/** A plan name from public.plans. Inbox's three and 'unknown' are named in this file. */
export type Plan = string;

/** The plans sold on inboxteardown.com; they come with the hand-built brief. */
export const INBOX_PLANS: ReadonlySet<Plan> = new Set(['founding_monthly', 'founding_annual', 'standard_monthly']);

export interface PriceIds {
  foundingMonthly?: string;
  foundingAnnual?: string;
  standardMonthly?: string;
  /** Other prices, from public.price_plans: price id to plan. */
  mapped?: Record<string, Plan>;
}

/** The plan a Stripe price id stands for; unknown prices are kept, not dropped. */
export function planFor(priceId: string | null | undefined, prices: PriceIds): Plan {
  if (!priceId) return 'unknown';
  if (priceId === prices.foundingMonthly) return 'founding_monthly';
  if (priceId === prices.foundingAnnual) return 'founding_annual';
  if (priceId === prices.standardMonthly) return 'standard_monthly';
  return prices.mapped && Object.hasOwn(prices.mapped, priceId) ? prices.mapped[priceId]! : 'unknown';
}

// Only the fields read here, loose enough for both the pre- and post-2025
// Stripe API shapes (current_period_end moved onto subscription items, and
// invoice.subscription moved under invoice.parent).
type Obj = Record<string, unknown>;
const str = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);
const idOf = (v: unknown): string | null => str(v) ?? (v && typeof v === 'object' ? str((v as Obj).id) : null);

export const HANDLED = new Set([
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.paid',
  'invoice.payment_failed',
]);

/** The subscription an event is about, or null when it has none. */
export function subscriptionIdFrom(event: { type: string; data: { object: Obj } }): string | null {
  const o = event.data.object;
  switch (event.type) {
    case 'checkout.session.completed':
      return o.mode === 'subscription' ? idOf(o.subscription) : null;
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      return idOf(o.id);
    case 'invoice.paid':
    case 'invoice.payment_failed': {
      const parent = o.parent as Obj | undefined;
      const details = parent?.subscription_details as Obj | undefined;
      return idOf(o.subscription) ?? idOf(details?.subscription);
    }
    default:
      return null;
  }
}

/** The subscription's price id. Every Teardown plan is one price on one item. */
export function priceIdOf(sub: Obj): string | null {
  const items = ((sub.items as Obj | undefined)?.data as Obj[] | undefined) ?? [];
  return idOf(items[0]?.price);
}

/** A buyer email from a checkout session, lowercased. */
export function sessionEmail(session: Obj): string | null {
  const details = session.customer_details as Obj | undefined;
  return lower(str(details?.email) ?? str(session.customer_email));
}

export function lower(email: string | null | undefined): string | null {
  return email ? email.trim().toLowerCase() : null;
}

export interface SubscriptionRow {
  stripe_subscription_id: string;
  stripe_customer_id: string;
  email: string | null;
  plan: Plan;
  status: string;
  price_id: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  updated_at: string;
}

/**
 * The subscriptions row for a Stripe subscription. Never carries user_id:
 * linking is a separate, later step and must not be overwritten here.
 */
export function toRow(sub: Obj, email: string | null, prices: PriceIds, now = new Date()): SubscriptionRow {
  const items = ((sub.items as Obj | undefined)?.data as Obj[] | undefined) ?? [];
  const item = items[0];
  const priceId = priceIdOf(sub);
  const end = (sub.current_period_end ?? item?.current_period_end) as number | undefined;
  return {
    stripe_subscription_id: idOf(sub.id)!,
    stripe_customer_id: idOf(sub.customer)!,
    email: lower(email),
    plan: planFor(priceId, prices),
    status: String(sub.status),
    price_id: priceId,
    current_period_end: typeof end === 'number' ? new Date(end * 1000).toISOString() : null,
    cancel_at_period_end: Boolean(sub.cancel_at_period_end),
    updated_at: now.toISOString(),
  };
}
