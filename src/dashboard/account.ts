// What the account page says about a member's plan. Pure, so it can be tested.
import { PLAN_NAMES, day } from './admin-data';

export interface SubRow {
  plan: string;
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}
export interface CompRow {
  expires_at: string | null;
}
export interface PlanCard {
  name: string;
  status: string;
  /** The date row, when a date means something for this plan. */
  date?: { label: string; value: string };
}

const LIVE: Record<string, string> = { active: 'Active', trialing: 'Trial', past_due: 'Payment past due' };

/**
 * What gives this member access comes first: a live subscription, then an
 * unexpired comp. An ended subscription shows only when there is neither, and
 * without a date, because Stripe keeps the old period end after a cancellation.
 * Both lists are newest first.
 */
export function planCard(subs: SubRow[], comps: CompRow[], isAdmin: boolean, now = new Date()): PlanCard {
  const live = subs.find((s) => s.status in LIVE && s.plan !== 'unknown');
  if (live) {
    return {
      name: PLAN_NAMES[live.plan] ?? live.plan,
      status: LIVE[live.status]!,
      date: { label: live.cancel_at_period_end ? 'Access ends' : 'Renews', value: day(live.current_period_end) },
    };
  }
  const comp = comps.find((c) => !c.expires_at || new Date(c.expires_at) > now);
  if (comp) return { name: 'Complimentary', status: 'Active', date: { label: 'Ends', value: comp.expires_at ? day(comp.expires_at) : 'No end date' } };
  if (isAdmin) return { name: 'Admin', status: 'Active' };
  const last = subs[0];
  return last ? { name: PLAN_NAMES[last.plan] ?? last.plan, status: 'Ended' } : { name: 'None', status: '–' };
}
