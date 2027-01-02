// Real admin data from the inboxteardown-members project, read with the
// signed-in admin's own session through admin_members() and row security.
import type { SupabaseClient } from '@supabase/supabase-js';
import { PRODUCT } from '../lib/members';

export interface MemberRow {
  user_id: string | null;
  email: string | null;
  signed_up_at: string | null;
  last_sign_in_at: string | null;
  stripe_subscription_id: string | null;
  stripe_customer_id: string | null;
  plan: string | null;
  status: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean | null;
  subscribed_at: string | null;
  comp_reason: string | null;
  comp_expires_at: string | null;
  is_admin: boolean;
  /** Products this login can open today; empty for a purchase with no login. */
  products: string[];
}

export interface EventRow {
  id: string;
  type: string;
  stripe_subscription_id: string | null;
  received_at: string;
}

export const PLAN_NAMES: Record<string, string> = {
  founding_monthly: 'Founding monthly',
  founding_annual: 'Founding annual',
  standard_monthly: 'Standard monthly',
  teardown_monthly: 'Teardown membership',
  social: 'Social Watchlist',
  unknown: 'Unknown price',
};

/** Monthly revenue per plan in dollars; annual spread over 12. */
export const PLAN_MONTHLY: Record<string, number> = {
  founding_monthly: 29,
  founding_annual: 290 / 12,
  standard_monthly: 39,
  unknown: 0,
};

const LIVE = new Set(['active', 'trialing', 'past_due']);

export const isPaying = (m: MemberRow) => !!m.status && LIVE.has(m.status);
export const hasComp = (m: MemberRow) => !!m.comp_reason;
/** Can open Inbox Teardown today. */
export const memberHasAccess = (m: MemberRow) => m.is_admin || m.products.includes(PRODUCT);

const PRODUCT_NAMES: Record<string, string> = { inbox: 'Inbox', page: 'Page', social: 'Social' };
export const productsLabel = (m: MemberRow) => m.products.map((p) => PRODUCT_NAMES[p] ?? p).join(', ') || 'None';

export function planLabel(m: MemberRow): string {
  if (m.plan) return PLAN_NAMES[m.plan] ?? m.plan;
  if (hasComp(m)) return 'Comp';
  if (m.is_admin) return 'Admin';
  return 'None';
}

export interface Issue {
  label: string;
  tone: 'bad' | 'warn';
}

/** What an admin should look at for this member, if anything. */
export function issueOf(m: MemberRow): Issue | null {
  if (m.status === 'past_due') return { label: 'Past due', tone: 'bad' };
  if (m.status === 'unpaid' || m.status === 'incomplete') return { label: m.status, tone: 'bad' };
  // A live subscription on a price the webhook doesn't know opens nothing.
  if (m.plan === 'unknown' && isPaying(m)) return { label: 'Unknown price', tone: 'bad' };
  if (m.stripe_subscription_id && !m.user_id) return { label: 'No login yet', tone: 'warn' };
  if (m.cancel_at_period_end && isPaying(m)) return { label: 'Canceling', tone: 'warn' };
  return null;
}

export interface AdminOverview {
  paying: number;
  mrr: number;
  arr: number;
  foundingUsed: number;
  withAccess: number;
  comps: number;
  logins: number;
}

export function adminOverview(rows: MemberRow[]): AdminOverview {
  const paying = rows.filter(isPaying);
  const mrr = paying.reduce((n, m) => n + (PLAN_MONTHLY[m.plan ?? 'unknown'] ?? 0), 0);
  return {
    paying: paying.length,
    mrr,
    arr: mrr * 12,
    foundingUsed: paying.filter((m) => m.plan?.startsWith('founding')).length,
    withAccess: rows.filter(memberHasAccess).length,
    comps: rows.filter(hasComp).length,
    logins: rows.filter((m) => m.user_id).length,
  };
}

/** Stable id for a row in URLs: the login id, else the Stripe subscription. */
export const rowId = (m: MemberRow) => m.user_id ?? m.stripe_subscription_id ?? '';

export async function loadMembers(supabase: SupabaseClient): Promise<MemberRow[]> {
  const { data, error } = await supabase.rpc('admin_members');
  if (error) throw new Error(`admin_members: ${error.message}`);
  return (data ?? []) as MemberRow[];
}

export async function loadEvents(supabase: SupabaseClient, limit = 20, subscriptionId?: string): Promise<EventRow[]> {
  let q = supabase.from('stripe_events').select('id, type, stripe_subscription_id, received_at').order('received_at', { ascending: false }).limit(limit);
  if (subscriptionId) q = q.eq('stripe_subscription_id', subscriptionId);
  const { data, error } = await q;
  if (error) throw new Error(`stripe_events: ${error.message}`);
  return (data ?? []) as EventRow[];
}

/** "Dec 16, 2026, 12:35 PM MT"-style time for an ISO timestamp, or a dash. */
export function when(iso: string | null): string {
  if (!iso) return '–';
  return new Date(iso).toLocaleString('en-US', { timeZone: 'America/Denver', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' MT';
}

export function day(iso: string | null): string {
  if (!iso) return '–';
  return new Date(iso).toLocaleDateString('en-US', { timeZone: 'America/Denver', month: 'short', day: 'numeric', year: 'numeric' });
}
