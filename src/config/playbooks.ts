// Some Luck Productions playbooks sold on Gumroad, shown on /playbooks/ and at
// the end of each teardown. Names, prices and contents are copied from the
// Gumroad listings by hand: change them here when a listing changes.
// Only products for email and marketing teams belong here.
export const GUMROAD_STORE = 'https://someluckproductions.gumroad.com';

export interface Playbook {
  /** The Gumroad permalink: GUMROAD_STORE + /l/ + slug. */
  slug: string;
  name: string;
  price: string;
  /** One line saying when you need it. */
  hook: string;
  contents: string;
  format: string;
}

export const PLAYBOOKS: readonly Playbook[] = [
  {
    slug: 'deliverability-stream-separation-ops-kit',
    name: 'Deliverability and Stream Separation Ops Kit',
    price: '$29',
    hook: 'For deciding which sending streams to pause, and when to restart them.',
    contents: 'Runbooks for authentication failures, deferrals, complaints and broken unsubscribes, plus an incident card and a practice case.',
    format: '8-page PDF and a 9-tab workbook',
  },
  {
    slug: 'esp-migration-run-sheet-2026',
    name: 'ESP Migration Run Sheet',
    price: '$49',
    hook: 'For moving your list to a new email platform.',
    contents: 'Seven phases with owners, dates and sign-off gates: suppressions, field mapping, flow rebuilds, warming, cutover and rollback.',
    format: '11-page PDF, an 8-tab tracker and a Claude skill',
  },
  {
    slug: 'premium-playbook-library-2026',
    name: 'Premium Playbook Library',
    price: '$149',
    hook: 'For running the team behind the email.',
    contents: '21 playbooks on hiring, leveling, performance, go-to-market and business reviews, each with a cheat sheet and a facilitator guide.',
    format: '63 PDFs, with an agent skill for each playbook',
  },
];

/** Where on the site a link sits; becomes utm_content. */
export type PlaybookPlacement = 'playbooks-page' | 'teardown-post';

/** The product link, tagged so Gumroad can tell which page sent the visit. */
export function playbookUrl(slug: string, placement: PlaybookPlacement): string {
  const url = new URL(`/l/${slug}`, GUMROAD_STORE);
  url.searchParams.set('utm_source', 'inboxteardown');
  url.searchParams.set('utm_medium', 'referral');
  url.searchParams.set('utm_campaign', 'playbooks');
  url.searchParams.set('utm_content', placement);
  return url.toString();
}
