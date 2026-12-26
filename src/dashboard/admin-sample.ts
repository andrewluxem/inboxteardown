// SAMPLE data for the admin Jobs health page, until alert and digest jobs
// exist. Every address here is invented (example.com only).

export const FOUNDING_SEATS = 25;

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

export const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
