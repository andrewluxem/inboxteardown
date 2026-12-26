import { describe, expect, it } from 'vitest';
import { planFor, priceIdOf, sessionEmail, subscriptionIdFrom, toRow } from '../supabase-members/functions/inboxteardown-stripe-webhook/lib';
import { companyFrom, money, ownerAlertFor, sourceBrand, when } from '../supabase-members/functions/inboxteardown-stripe-webhook/alerts';

const prices = { foundingMonthly: 'price_fm', foundingAnnual: 'price_fa', standardMonthly: 'price_sm' };

describe('stripe webhook helpers', () => {
  it('maps price ids to plans and keeps unknown prices', () => {
    expect(planFor('price_fm', prices)).toBe('founding_monthly');
    expect(planFor('price_fa', prices)).toBe('founding_annual');
    expect(planFor('price_sm', prices)).toBe('standard_monthly');
    expect(planFor('price_other', prices)).toBe('unknown');
    expect(planFor(null, prices)).toBe('unknown');
  });

  it('maps other prices through price_plans, after the Inbox prices', () => {
    const mapped = { ...prices, mapped: { price_social: 'social', price_all: 'all_access', price_fm: 'social' } };
    expect(planFor('price_social', mapped)).toBe('social');
    expect(planFor('price_all', mapped)).toBe('all_access');
    expect(planFor('price_fm', mapped)).toBe('founding_monthly');
    expect(planFor('constructor', mapped)).toBe('unknown');
    const sub = { id: 'sub_3', customer: 'cus_3', status: 'active', items: { data: [{ price: { id: 'price_all' } }] } };
    expect(priceIdOf(sub)).toBe('price_all');
    expect(priceIdOf({})).toBeNull();
    expect(toRow(sub, null, mapped).plan).toBe('all_access');
  });

  it('finds the subscription for each handled event shape', () => {
    expect(subscriptionIdFrom({ type: 'checkout.session.completed', data: { object: { mode: 'subscription', subscription: 'sub_1' } } })).toBe('sub_1');
    expect(subscriptionIdFrom({ type: 'checkout.session.completed', data: { object: { mode: 'payment', subscription: null } } })).toBeNull();
    expect(subscriptionIdFrom({ type: 'customer.subscription.updated', data: { object: { id: 'sub_2' } } })).toBe('sub_2');
    expect(subscriptionIdFrom({ type: 'invoice.paid', data: { object: { subscription: 'sub_3' } } })).toBe('sub_3');
    expect(subscriptionIdFrom({ type: 'invoice.payment_failed', data: { object: { parent: { subscription_details: { subscription: 'sub_4' } } } } })).toBe('sub_4');
    expect(subscriptionIdFrom({ type: 'charge.refunded', data: { object: { id: 'ch_1' } } })).toBeNull();
  });

  it('reads and lowercases the checkout email', () => {
    expect(sessionEmail({ customer_details: { email: ' Buyer@Example.COM ' } })).toBe('buyer@example.com');
    expect(sessionEmail({ customer_email: 'A@B.co' })).toBe('a@b.co');
    expect(sessionEmail({})).toBeNull();
  });

  it('builds a row from either Stripe API shape and never sets user_id', () => {
    const now = new Date('2026-12-15T00:00:00Z');
    const old = toRow({ id: 'sub_1', customer: 'cus_1', status: 'active', current_period_end: 1800000000, cancel_at_period_end: false, items: { data: [{ price: { id: 'price_fm' } }] } }, 'X@Y.com', prices, now);
    expect(old).toEqual({
      stripe_subscription_id: 'sub_1', stripe_customer_id: 'cus_1', email: 'x@y.com', plan: 'founding_monthly', status: 'active',
      price_id: 'price_fm', current_period_end: '2027-01-15T08:00:00.000Z', cancel_at_period_end: false, updated_at: now.toISOString(),
    });
    expect(old).not.toHaveProperty('user_id');
    const basil = toRow({ id: 'sub_2', customer: { id: 'cus_2' }, status: 'canceled', cancel_at_period_end: true, items: { data: [{ price: { id: 'price_fa' }, current_period_end: 1800000000 }] } }, null, prices, now);
    expect(basil.plan).toBe('founding_annual');
    expect(basil.stripe_customer_id).toBe('cus_2');
    expect(basil.current_period_end).toBe('2027-01-15T08:00:00.000Z');
    expect(basil.email).toBeNull();
  });
});

describe('owner alerts', () => {
  const ctx = { subscriptionId: 'sub_9', email: 'buyer@acme.com', plan: 'founding_monthly', status: 'active', livemode: true };

  it('announces a new founding member with company, brand and the 48-hour deadline', () => {
    const session = {
      mode: 'subscription', amount_total: 2900, currency: 'usd', created: 1797670800, client_reference_id: 'brand-sephora',
      customer_details: { name: 'Pat Buyer', email: 'buyer@acme.com' },
      custom_fields: [{ key: 'companyname', label: { custom: 'Company name' }, type: 'text', text: { value: ' Acme Co ' } }],
      total_details: { amount_discount: 0 },
    };
    expect(companyFrom(session)).toBe('Acme Co');
    expect(sourceBrand(session)).toBe('sephora');
    const a = ownerAlertFor('checkout.session.completed', session, ctx)!;
    expect(a.kind).toBe('new_member');
    expect(a.subject).toBe('New founding member: Acme Co');
    expect(a.text).toContain('Charged today: $29.00');
    expect(a.text).toContain('the sephora brand page');
    expect(a.text).toContain('Founding monthly');
    expect(a.text).toContain('https://dashboard.stripe.com/subscriptions/sub_9');
    expect(a.text).toContain(`by ${when(1797670800 + 48 * 3600)}`);
    expect(ownerAlertFor('checkout.session.completed', { mode: 'payment' }, ctx)).toBeNull();
  });

  it('keeps the Inbox brief out of alerts for other plans, and explains an unmapped price', () => {
    const session = { mode: 'subscription', amount_total: 100, currency: 'usd', created: 1797670800 };
    const social = ownerAlertFor('checkout.session.completed', session, { ...ctx, plan: 'social' })!;
    expect(social.subject).toBe('New member: buyer@acme.com');
    expect(social.text).toContain('Plan: Social Teardown');
    expect(social.text).not.toContain('48-hour');
    const unknown = ownerAlertFor('checkout.session.completed', session, { ...ctx, plan: 'unknown' })!;
    expect(unknown.text).toContain('opens no site');
    expect(unknown.text).not.toContain('48-hour');
  });

  it('flags test mode and falls back to the email without a company', () => {
    const a = ownerAlertFor('checkout.session.completed', { mode: 'subscription', amount_total: 0, total_details: { amount_discount: 2900 } }, { ...ctx, livemode: false })!;
    expect(a.subject).toBe('[TEST] New founding member: buyer@acme.com');
    expect(a.text).toContain('$0.00 (after a $29.00 discount)');
    expect(a.text).toContain('dashboard.stripe.com/test/subscriptions/sub_9');
    expect(a.text).toContain('direct Payment Link');
  });

  it('reports a failed payment with the retry state', () => {
    const a = ownerAlertFor('invoice.payment_failed', { amount_due: 2900, currency: 'usd', attempt_count: 2, next_payment_attempt: null, hosted_invoice_url: 'https://invoice.stripe.com/i/x' }, { ...ctx, status: 'past_due' })!;
    expect(a.subject).toBe('Payment failed: buyer@acme.com');
    expect(a.text).toContain('Attempt: 2');
    expect(a.text).toContain('Stripe has stopped retrying');
    expect(a.text).toContain('Subscription status now: past_due');
  });

  it('alerts when a cancellation is scheduled, and not on other updates', () => {
    const sub = { cancel_at_period_end: true, cancel_at: 1800000000, cancellation_details: { reason: 'cancellation_requested', feedback: 'too_expensive' } };
    const a = ownerAlertFor('customer.subscription.updated', sub, ctx, { cancel_at_period_end: false, cancel_at: null })!;
    expect(a.kind).toBe('cancel_scheduled');
    expect(a.text).toContain('Feedback: too_expensive');
    expect(ownerAlertFor('customer.subscription.updated', sub, ctx, { status: 'incomplete' })).toBeNull();
    expect(ownerAlertFor('customer.subscription.updated', sub, ctx, null)).toBeNull();
    expect(ownerAlertFor('customer.subscription.updated', { cancel_at: 1800000000 }, ctx, { cancel_at: null })!.kind).toBe('cancel_scheduled');
  });

  it('reports an ended subscription and ignores events it has no alert for', () => {
    const a = ownerAlertFor('customer.subscription.deleted', { start_date: 1797670800, ended_at: 1800000000, cancellation_details: { comment: 'Budget cut' } }, { ...ctx, status: 'canceled' })!;
    expect(a.subject).toBe('Subscription canceled: buyer@acme.com');
    expect(a.text).toContain('Comment: Budget cut');
    expect(ownerAlertFor('invoice.paid', {}, ctx)).toBeNull();
    expect(ownerAlertFor('customer.subscription.created', {}, ctx)).toBeNull();
  });

  it('formats money and Mountain Time', () => {
    expect(money(2900, 'usd')).toBe('$29.00');
    expect(money(null, 'usd')).toBe('unknown');
    expect(when(1797670800)).toMatch(/^Dec \d+, 2026, .* (MST|MDT)$/);
  });
});
