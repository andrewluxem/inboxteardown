import { describe, expect, it } from 'vitest';
import { planFor, sessionEmail, subscriptionIdFrom, toRow } from '../supabase-members/functions/inboxteardown-stripe-webhook/lib';

const prices = { foundingMonthly: 'price_fm', foundingAnnual: 'price_fa', standardMonthly: 'price_sm' };

describe('stripe webhook helpers', () => {
  it('maps price ids to plans and keeps unknown prices', () => {
    expect(planFor('price_fm', prices)).toBe('founding_monthly');
    expect(planFor('price_fa', prices)).toBe('founding_annual');
    expect(planFor('price_sm', prices)).toBe('standard_monthly');
    expect(planFor('price_other', prices)).toBe('unknown');
    expect(planFor(null, prices)).toBe('unknown');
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
