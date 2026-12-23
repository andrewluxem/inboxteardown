// The paid playbooks this site links to. They are sold on Gumroad by the
// site's operator (SITE.operator), and every place that shows one says so.
// /playbooks/ lists them all, in this order; each weekly teardown ends with
// one (playbookFor below).
//
// Rules for an entry:
//   - Published listings only. A draft's URL is a 404 for everyone else.
//   - No price. Gumroad owns the price, and a copy here would go stale.
//   - The summary says only what the live listing says the buyer gets.
//
// Scorecards, brand pages and the scoreboard never show a playbook: a product
// beside one brand's score could read as part of the verdict.
export const STORE_URL = 'https://someluckproductions.gumroad.com';

export const PLAYBOOK_SLUGS = [
  'ai-campaign-qa-approval-gate',
  'brand-voice-context-system',
  'crm-offer-cost-stack-test',
  'esp-migration-run-sheet-2026',
] as const;

export type PlaybookSlug = (typeof PLAYBOOK_SLUGS)[number];

export interface Playbook {
  /** The Gumroad listing slug, after /l/. */
  slug: PlaybookSlug;
  name: string;
  /** The problem it is for, as a short line above the name. */
  useWhen: string;
  summary: string;
}

const DETAILS: Record<PlaybookSlug, Omit<Playbook, 'slug'>> = {
  'ai-campaign-qa-approval-gate': {
    name: 'AI Campaign QA and Approval Gate',
    useWhen: 'Before you hit send',
    summary:
      'Confirm that the campaign going out is the version someone approved. Includes a printable guide, a workbook for renders, links, audience and consent, and a worked Braze example, with checklists for Klaviyo and Customer.io.',
  },
  'brand-voice-context-system': {
    name: 'Brand Voice and Context System',
    useWhen: 'When drafts sound generic',
    summary:
      'Catch off-brand copy and outdated offer details before a draft goes out. Includes a printable guide, a workbook, an editable team policy, and optional AI skills.',
  },
  'crm-offer-cost-stack-test': {
    name: 'CRM Offer Cost & Stack Test',
    useWhen: 'Before a discount goes out',
    summary:
      'Test how an offer behaves at checkout before you send it, and compare what the customer pays with what you keep. Includes a six-page runbook, a workbook, and a decision record.',
  },
  'esp-migration-run-sheet-2026': {
    name: 'ESP Migration Run Sheet',
    useWhen: 'When you switch email platforms',
    summary:
      'Move email platforms in seven phases, each with owners, dates, and a sign-off gate. Includes warming schedules and rollback triggers for cutover day.',
  },
};

export const PLAYBOOKS: readonly Playbook[] = PLAYBOOK_SLUGS.map((slug) => ({ slug, ...DETAILS[slug] }));

/**
 * The listing URL, tagged with the page it was clicked on. Gumroad records a
 * visit only when source, medium and campaign are all present, and lists each
 * tagged link with its visits and sales on its UTM links page. The site sends other
 * hosts only its origin as the referrer, so `placement` is what tells pages
 * apart. Use lowercase letters, digits and hyphens; Gumroad rewrites the rest.
 */
export function playbookUrl(slug: PlaybookSlug, placement: string): string {
  const url = new URL(`/l/${slug}`, STORE_URL);
  url.search = new URLSearchParams({
    utm_source: 'inboxteardown',
    utm_medium: 'website',
    utm_campaign: 'playbooks',
    utm_content: placement,
  }).toString();
  return url.href;
}

/** A headline about what a brand offered, e.g. "50% off almost all pj's". */
const OFFER_HEADLINE = /\d\s?% off|\bdiscounts?\b|\bdeepest offer\b/i;

/**
 * The playbook a weekly teardown ends with. Its `playbook` field wins; without
 * one, a title or dek about a discount gets the offer test and any other gets
 * the QA gate. The weekly posts are written by the scorer, which does not set
 * the field, so the default has to work unattended.
 */
export function playbookFor(teardown: { title: string; dek: string; playbook?: PlaybookSlug }): Playbook {
  const slug =
    teardown.playbook ??
    (OFFER_HEADLINE.test(`${teardown.title} ${teardown.dek}`) ? 'crm-offer-cost-stack-test' : 'ai-campaign-qa-approval-gate');
  return PLAYBOOKS.find((p) => p.slug === slug)!;
}
