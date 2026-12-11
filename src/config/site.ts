// Single source for site-wide facts. Pages, the footer, the privacy page,
// astro.config.mjs, robots.txt, OG images, and the prelaunch check all read
// from here. Keep it free of import.meta.env so plain Node can import it.
export const SITE = {
  name: 'Inbox Teardown',
  // The legal entity that runs the site and takes Watchlist payments. Shown in
  // the footer and filled into the terms and refund pages as {operator}.
  operator: 'Some Luck Productions LLC',
  siteUrl: 'https://www.inboxteardown.com',
  contactEmail: 'support@inboxteardown.com',
  // Where signups are stored: the provider's display name as a plain string
  // (no link; the privacy page links to its policy separately).
  // The privacy page's "Signups are stored by {emailProvider}" renders it
  // (src/lib/site-tokens.ts). Null renders [EMAIL PROVIDER], which fails
  // prelaunch's placeholder rule.
  // Not related: signup forms post to PUBLIC_SIGNUP_ENDPOINT (Vercel env),
  // which must be set separately.
  emailProvider: 'Supabase' as string | null,
  // Must be: true at launch, and only then.
  // When true: /robots.txt becomes "User-agent: * / Allow: /" plus the
  // sitemap URL (src/pages/robots.txt.ts), and prelaunch's robots rule
  // passes. While false, robots.txt disallows everything for every crawler.
  // It changes nothing else: per-page noindex (drafts,
  // signups-soon, signed-up) and the sitemap filter work either way.
  allowIndexing: true,
  description: 'Yesterday\'s marketing email, scored on a public rubric every morning.',
  tagline: 'Scored competitive email intel',
  timezone: 'America/Denver',
  timezoneLabel: 'MT',
  // The planned monthly price as display text, shown as is on /watchlist/
  // (src/pages/watchlist.astro) with "Planned launch price..." under it;
  // nothing else reads it.
  watchlistPrice: '$39/mo',
  // Founding-member pre-sale on /watchlist/. The prices and refund date are
  // display text. The Stripe Payment Link URLs stay null until the links
  // exist; while both are null the page shows the offer with only the
  // waitlist form, so nothing points at a payment page that isn't there.
  founding: {
    monthlyPrice: '$29/mo',
    annualPrice: '$290/yr',
    seats: 25,
    refundBy: 'March 31, 2027',
    monthlyLink: 'https://buy.stripe.com/9B6aEZc9Aa0Jc8p3XN93y00' as string | null,
    annualLink: 'https://buy.stripe.com/8x2aEZ8Xo3ClgoF0LB93y01' as string | null,
  },
  // Free pages show this many days of brand history.
  freeHistoryDays: 30,
};

export const SITE_HOST = new URL(SITE.siteUrl).host;

export function mailto(subject?: string): string {
  return `mailto:${SITE.contactEmail}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
}
