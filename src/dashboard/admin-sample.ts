// SAMPLE admin data for the dashboard prototype. Every person, email address
// and payment here is invented (example.com addresses only). The real admin
// screens read members, subscriptions, comps, watchlists and job runs from the
// inboxteardown-members Supabase project on the server.

export type Plan = 'founding_monthly' | 'founding_annual' | 'standard_monthly' | 'comp';
export type Status = 'active' | 'trialing' | 'past_due' | 'canceled';

export const PLAN_LABEL: Record<Plan, string> = {
  founding_monthly: 'Founding monthly',
  founding_annual: 'Founding annual',
  standard_monthly: 'Standard monthly',
  comp: 'Comp',
};

/** Monthly recurring revenue per plan, in dollars (annual spread over 12). */
export const PLAN_MRR: Record<Plan, number> = {
  founding_monthly: 29,
  founding_annual: 290 / 12,
  standard_monthly: 39,
  comp: 0,
};

export const FOUNDING_SEATS = 25;

export interface SampleMember {
  id: string;
  email: string;
  company: string;
  plan: Plan;
  status: Status;
  joined: string;
  renews: string | null;
  cancelAtPeriodEnd: boolean;
  linked: boolean;
  lastSignIn: string | null;
  /** Indexes into the brand list the page passes in, so sample watchlists use real brands. */
  watch: number[];
  alerts: { nextMorning: boolean; mondayDigest: boolean };
  note?: string;
}

export const SAMPLE_MEMBERS: SampleMember[] = [
  { id: 'm1', email: 'dana@example.com', company: 'Example Outfitters', plan: 'founding_annual', status: 'active', joined: '2026-12-16', renews: '2027-12-16', cancelAtPeriodEnd: false, linked: true, lastSignIn: '2027-01-08', watch: [0, 1, 2, 3, 4], alerts: { nextMorning: true, mondayDigest: true } },
  { id: 'm2', email: 'lee@example.com', company: 'Sample Apparel Co', plan: 'founding_monthly', status: 'active', joined: '2026-12-18', renews: '2027-01-18', cancelAtPeriodEnd: false, linked: true, lastSignIn: '2027-01-09', watch: [0, 2, 5, 6], alerts: { nextMorning: true, mondayDigest: true } },
  { id: 'm3', email: 'sam@example.com', company: 'Demo Home Goods', plan: 'founding_monthly', status: 'past_due', joined: '2026-12-20', renews: '2027-01-20', cancelAtPeriodEnd: false, linked: true, lastSignIn: '2026-12-29', watch: [7, 8, 9], alerts: { nextMorning: false, mondayDigest: true }, note: 'Card declined on renewal; Stripe retrying' },
  { id: 'm4', email: 'alex@example.com', company: 'Placeholder Agency', plan: 'founding_monthly', status: 'active', joined: '2027-01-02', renews: '2027-02-02', cancelAtPeriodEnd: true, linked: true, lastSignIn: '2027-01-05', watch: [1, 3], alerts: { nextMorning: true, mondayDigest: false }, note: 'Canceled; access until renewal date' },
  { id: 'm5', email: 'robin@example.com', company: 'Test Beauty', plan: 'founding_annual', status: 'active', joined: '2027-01-04', renews: '2028-01-04', cancelAtPeriodEnd: false, linked: false, lastSignIn: null, watch: [], alerts: { nextMorning: true, mondayDigest: true }, note: 'Paid before launch; invite goes out in launch week' },
  { id: 'm6', email: 'jordan@example.com', company: 'Fictional Foods', plan: 'founding_monthly', status: 'canceled', joined: '2026-12-17', renews: null, cancelAtPeriodEnd: false, linked: true, lastSignIn: '2026-12-22', watch: [], alerts: { nextMorning: false, mondayDigest: false }, note: 'Refunded under the founding terms' },
  { id: 'm7', email: 'press@example.com', company: 'Example Newsletter', plan: 'comp', status: 'active', joined: '2027-01-06', renews: '2027-03-31', cancelAtPeriodEnd: false, linked: true, lastSignIn: '2027-01-07', watch: [0, 4, 10], alerts: { nextMorning: false, mondayDigest: true }, note: 'Press comp, expires Mar 31' },
  { id: 'm8', email: 'casey@example.com', company: 'Mock Retail', plan: 'standard_monthly', status: 'active', joined: '2027-01-07', renews: '2027-02-07', cancelAtPeriodEnd: false, linked: true, lastSignIn: '2027-01-09', watch: [2, 5, 11, 12, 13], alerts: { nextMorning: true, mondayDigest: true } },
];

/** Has access today: active, trialing, past_due in grace, or a live comp; canceled only until period end. */
export function hasAccess(m: SampleMember): boolean {
  return m.status === 'active' || m.status === 'trialing' || m.status === 'past_due';
}

export interface Overview {
  paying: number;
  withAccess: number;
  mrr: number;
  arr: number;
  foundingUsed: number;
  pastDue: number;
  cancelingAtPeriodEnd: number;
  unlinked: number;
  comps: number;
}

export function overview(members: SampleMember[]): Overview {
  const paying = members.filter((m) => m.plan !== 'comp' && (m.status === 'active' || m.status === 'past_due'));
  const mrr = paying.reduce((sum, m) => sum + PLAN_MRR[m.plan], 0);
  return {
    paying: paying.length,
    withAccess: members.filter(hasAccess).length,
    mrr,
    arr: mrr * 12,
    foundingUsed: members.filter((m) => m.plan.startsWith('founding') && m.status !== 'canceled').length,
    pastDue: members.filter((m) => m.status === 'past_due').length,
    cancelingAtPeriodEnd: members.filter((m) => m.cancelAtPeriodEnd).length,
    unlinked: members.filter((m) => !m.linked).length,
    comps: members.filter((m) => m.plan === 'comp').length,
  };
}

export type JobStatus = 'ok' | 'failed' | 'late';

export interface SampleJob {
  name: string;
  schedule: string;
  lastRun: string;
  status: JobStatus;
  detail: string;
}

export const SAMPLE_JOBS: SampleJob[] = [
  { name: 'Next-morning alert', schedule: 'Daily, after the board lands', lastRun: '2027-01-09 07:20 MT', status: 'ok', detail: '5 emails sent, 0 bounced' },
  { name: 'Monday digest', schedule: 'Mondays, 7:30 MT', lastRun: '2027-01-05 07:31 MT', status: 'ok', detail: '6 emails sent, 0 bounced' },
  { name: 'Screenshot rollover', schedule: 'Daily, after the board lands', lastRun: '2027-01-09 07:12 MT', status: 'ok', detail: '84 shots moved to private store, 84 public copies removed' },
  { name: 'Scorer database write', schedule: 'Daily, with the board', lastRun: '2027-01-09 07:03 MT', status: 'ok', detail: '84 emails upserted for board 2027-01-09' },
  { name: 'Stripe webhook', schedule: 'On each Stripe event', lastRun: '2027-01-09 03:14 MT', status: 'failed', detail: '1 of 23 events failed (invoice.payment_failed, retried and recorded)' },
];

export interface SampleEvent {
  at: string;
  type: string;
  member: string;
  result: 'recorded' | 'retried' | 'failed';
}

export const SAMPLE_EVENTS: SampleEvent[] = [
  { at: '2027-01-09 03:14 MT', type: 'invoice.payment_failed', member: 'sam@example.com', result: 'retried' },
  { at: '2027-01-07 10:02 MT', type: 'checkout.session.completed', member: 'casey@example.com', result: 'recorded' },
  { at: '2027-01-07 10:02 MT', type: 'customer.subscription.created', member: 'casey@example.com', result: 'recorded' },
  { at: '2027-01-04 16:40 MT', type: 'checkout.session.completed', member: 'robin@example.com', result: 'recorded' },
  { at: '2027-01-03 09:11 MT', type: 'customer.subscription.updated', member: 'alex@example.com', result: 'recorded' },
];

/** How many sample members watch each brand index, most watched first. */
export function watchCounts(members: SampleMember[]): { index: number; count: number }[] {
  const counts = new Map<number, number>();
  for (const m of members) if (hasAccess(m)) for (const i of m.watch) counts.set(i, (counts.get(i) ?? 0) + 1);
  return [...counts.entries()].map(([index, count]) => ({ index, count })).sort((a, b) => b.count - a.count || a.index - b.index);
}

export const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
