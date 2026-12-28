// End to end with the tracker fixtures, in one build of a throwaway repo copy:
//   the current tracker (End-of-Year & Winter Clearance) with no content
//     file, as on the day it becomes current: its pre-start page and card;
//   tests/fixtures/tracker/eoy-winter-clearance-preview.md (kind: season,
//     published: true, its own slug): the TrackerSeason page;
//   tests/fixtures/tracker/christmas-delivery-2026.md (kind: delivery,
//     published: false, with data) at its real path: it passes the schema
//     and the board check, and the page stays public (no noindex, in the sitemap and nav, linked from the
//     home page) in the pre-start state with none of the file's data, no
//     Black Friday words and no signup form;
//   tests/fixtures/tracker/christmas-delivery-preview.md (kind: delivery,
//     published: true, its own slug): the TrackerDelivery page;
//   the finished Black Friday 2026 record, unchanged, still Final and listed
//     below the current tracker on the tracker index.
// tests/fixtures/tracker/black-friday-2026.md (a published: false Black
// Friday file) still validates as a file without `kind`.
import { execFileSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { anyTrackerSchema, deliveryTrackerSchema, scoreboardSchema, trackerSchema, type DeliveryTracker, type Tracker } from '../src/lib/schemas';
import { unknownTrackerBrands } from '../src/lib/tracker';
import { frontmatter } from './helpers';

const ROOT = new URL('..', import.meta.url).pathname;
const FIXTURE = join(ROOT, 'tests/fixtures/tracker/christmas-delivery-2026.md');
const PREVIEW = join(ROOT, 'tests/fixtures/tracker/christmas-delivery-preview.md');
const BF_FIXTURE = join(ROOT, 'tests/fixtures/tracker/black-friday-2026.md');
const TARGET = 'src/content/tracker/christmas-delivery-2026.md';
const PREVIEW_TARGET = 'src/content/tracker/christmas-delivery-preview.md';

const SEASON = join(ROOT, 'tests/fixtures/tracker/eoy-winter-clearance-preview.md');
const SEASON_TARGET = 'src/content/tracker/eoy-winter-clearance-preview.md';
/** The file the nightly publisher writes now. */
const CURRENT_TARGET = 'src/content/tracker/eoy-winter-clearance-2026-27.md';

const boardSlugs = readdirSync(join(ROOT, 'src/content/scoreboard'))
  .filter((f) => f.endsWith('.md'))
  .flatMap((f) => scoreboardSchema.parse(frontmatter(join(ROOT, 'src/content/scoreboard', f))).emails.map((e) => e.brand_slug));

describe('tracker fixtures', () => {
  const t: DeliveryTracker = deliveryTrackerSchema.parse(frontmatter(FIXTURE));
  const p: DeliveryTracker = deliveryTrackerSchema.parse(frontmatter(PREVIEW));

  it('are valid, unpublished at the real path, with every brand in board data', () => {
    expect(t.published).toBe(false);
    expect(p.published).toBe(true);
    expect(unknownTrackerBrands(t, boardSlugs)).toEqual([]);
    expect(unknownTrackerBrands(p, boardSlugs)).toEqual([]);
    expect(anyTrackerSchema.parse(frontmatter(FIXTURE))).toEqual(t);
  });

  it('describes the same tracker as the real file', () => {
    // Only the fields that never change: the nightly publisher rewrites the
    // real file's data (and a later PR flips published), and this test runs
    // in that publish's site checks.
    const fixed = (x: DeliveryTracker) => {
      const { slug, kind, title, start, end, cohort_frozen, cohort_size, recorded_since } = x;
      return { slug, kind, title, start, end, cohort_frozen, cohort_size, recorded_since };
    };
    expect(fixed(deliveryTrackerSchema.parse(frontmatter(join(ROOT, TARGET))))).toEqual(fixed(t));
  });

  it('a Black Friday file without kind validates exactly as before', () => {
    const bf: Tracker = trackerSchema.parse(frontmatter(BF_FIXTURE));
    expect(anyTrackerSchema.parse(frontmatter(BF_FIXTURE))).toEqual(bf);
  });

  it('the current tracker\'s file passes the auto-pr-scope step', () => {
    const step = parse(readFileSync(join(ROOT, '.github/workflows/auto-pr-scope.yml'), 'utf8')).jobs['auto-pr-scope'].steps[0];
    const dir = mkdtempSync(join(tmpdir(), 'scope-'));
    writeFileSync(join(dir, 'gh'), `#!/bin/sh\necho ${CURRENT_TARGET}\n`);
    chmodSync(join(dir, 'gh'), 0o755);
    const out = execFileSync('bash', ['-c', step.run], {
      env: { PATH: `${dir}:${process.env.PATH}`, HEAD_REF: 'auto/2026-12-04', PR_NUMBER: '1', REPO: 'x/y', GH_TOKEN: 'x' },
      encoding: 'utf8',
    });
    expect(out).toContain('all 1 changed files');
  });
});

describe('build with the fixtures in place', () => {
  let dist = '';
  const read = (p: string) => readFileSync(join(dist, p), 'utf8');

  // The copy lives under the repo's .tmp/ (gitignored) so it resolves
  // packages from the repo's node_modules; a symlinked node_modules breaks
  // Vite's .astro compilation.
  let copy = '';
  beforeAll(() => {
    mkdirSync(join(ROOT, '.tmp'), { recursive: true });
    copy = mkdtempSync(join(ROOT, '.tmp', 'tracker-build-'));
    for (const entry of ['astro.config.mjs', 'package.json', 'tsconfig.json', 'public', 'src']) {
      cpSync(join(ROOT, entry), join(copy, entry), { recursive: true });
    }
    cpSync(FIXTURE, join(copy, TARGET));
    cpSync(PREVIEW, join(copy, PREVIEW_TARGET));
    cpSync(SEASON, join(copy, SEASON_TARGET));
    rmSync(join(copy, CURRENT_TARGET), { force: true });
    // SHOT_SIZES=offline: this build checks tracker pages, the nav and the
    // sitemap, none of which depend on screenshot sizes. Without it the build
    // makes one Range request to Vercel Blob per screenshot (thousands), and
    // on a slow night that alone runs past this hook's limit.
    execFileSync(join(ROOT, 'node_modules/.bin/astro'), ['build'], { cwd: copy, stdio: 'pipe', env: { ...process.env, SHOT_SIZES: 'offline' } });
    dist = join(copy, 'dist');
    // A full site build: about 3 minutes alone for 3,000 pages (Dec 2026), and
    // past 5 when the other test files run beside it. The page count grows daily.
  }, 600_000);
  afterAll(() => {
    if (copy) rmSync(copy, { recursive: true, force: true });
  });

  it('has no noindex meta and no preview banner', () => {
    const html = read('tracker/christmas-delivery-2026/index.html');
    expect(html).not.toMatch(/<meta name="robots"[^>]*noindex/);
    expect(html).not.toContain('Preview, not public');
  });

  it('is in the sitemap and linked from the nav and the home page', () => {
    expect(read('sitemap-0.xml')).toContain('<loc>https://www.inboxteardown.com/tracker/christmas-delivery-2026/</loc>');
    const nav = (path: string) => read(path).match(/<nav class="nav-desktop"[\s\S]*?<\/nav>/)?.[0] ?? '';
    // The nav and the home card go to the tracker index, which links each tracker.
    for (const page of ['tracker/christmas-delivery-2026/index.html', 'tracker/index.html', 'methodology/index.html', 'index.html']) {
      expect(nav(page), page).toContain('href="/tracker/"');
      expect(nav(page), page).not.toContain('href="/tracker/christmas-delivery-2026/"');
    }
    expect(read('index.html')).toMatch(/<a class="btn btn--ghost" href="\/tracker\/"[^>]*>See the tracker<\/a>/);
  });

  it('renders the pre-start state, none of the unpublished data, no Black Friday words and no signup form', () => {
    const html = read('tracker/christmas-delivery-2026/index.html');
    // Built after Dec 1, so the pre-start words are in the past tense.
    expect(html).toContain('Tracking since <span class="accent"');
    expect(html).toContain('Tracking since Dec 1. The first update is coming soon. This page will show which brands in our inbox have promised Christmas delivery');
    expect(html).not.toContain('Tracking starts');
    expect(html).not.toContain('First update');
    expect(html).toContain('What counts');
    // Brand names (board data, some with "Black Friday" in them) are listed
    // under "Brands we track now"; the page's own words come before that.
    const copy = html.slice(0, html.indexOf('id="soon-brands"'));
    expect(copy).toContain('What counts');
    expect(copy).not.toContain('Black Friday');
    for (const leak of ['Day 3', 'Day 0', 'of 46', 'Order-by dates', 'Before Dec 1', 'Dec 21', '11:59pm PT', 'name="list"']) {
      expect(html, leak).not.toContain(leak);
    }
  });

  it('the home card shows the current tracker with its own words', () => {
    const card = read('index.html').match(/<section class="card" aria-labelledby="rail-tracker"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(card).toContain('End-of-Year &amp; Winter Clearance 2026\u201327');
    expect(card).toContain('Tracking since Dec 26');
    expect(card).not.toContain('First update');
    expect(card).toContain('have started end-of-year or winter clearance, updated daily');
    expect(card).not.toContain('Black Friday');
  });

  it('lists the current tracker first, then Christmas delivery, and the Black Friday 2026 record below it, Final', () => {
    const html = read('tracker/index.html');
    const now = html.indexOf('href="/tracker/eoy-winter-clearance-2026-27/"');
    expect(now).toBeGreaterThan(-1);
    expect(html.slice(now, html.indexOf('</li>', now))).toContain('Tracking since Dec 26. The first update is coming soon.');
    const xmas = html.indexOf('href="/tracker/christmas-delivery-2026/"');
    const bf = html.indexOf('href="/tracker/black-friday-2026/"');
    expect(xmas).toBeGreaterThan(now);
    expect(bf).toBeGreaterThan(xmas);
    expect(html).toContain('Tracking since Dec 1');
    expect(html).toContain('44 of 46 brands participated in Black Friday.');
    const row = html.slice(xmas, html.indexOf('</li>', xmas));
    expect(row).toContain('Tracking since Dec 1. The first update is coming soon.');
    expect(row).not.toContain('Tracking starts');
    expect(row).not.toContain('of 46');
    expect(read('sitemap-0.xml')).toContain('<loc>https://www.inboxteardown.com/tracker/</loc>');
  });

  it('keeps the Black Friday 2026 record page as it was: Final', () => {
    const html = read('tracker/black-friday-2026/index.html');
    expect(html).toContain('Final');
    expect(html).toContain('44 of 46</span> brands participated in Black Friday');
  });

  it('renders a published delivery tracker with TrackerDelivery', () => {
    const html = read('tracker/christmas-delivery-preview/index.html');
    expect(html).toContain('5 of 46</span> brands have named a Christmas order-by date');
    expect(html).toContain('Day 3 of 25');
    for (const heading of ['Earliest promise', 'Median order-by', 'Latest order-by', 'Delivery share, latest day', 'Order-by dates', 'Delivery emails by day', 'Order-by dates by category']) {
      expect(html, heading).toContain(heading);
    }
    expect(html).toContain('Before Dec 1'); // Purple's earliest promise
    expect(html).toContain('Dec 21, 11:59pm PCT'); // lululemon, untiered: the Order by column
    expect(html).toContain('Dec 23, 1pm EST'); // Aerie's fastest
    expect(html).toContain('Personalized items: order by Dec 10');
    expect(html).toContain('Too late to ship: same-day delivery');
    expect(html).toContain('href="https://www.usps.com/holiday/holiday-shipping-dates.htm"');
    expect(html).toContain('Priority Mail Express Dec 19');
    expect(html).not.toMatch(/\bUPS\b|FedEx/);
    expect(html).toContain('Read from email text; text inside images is not read yet.');
    expect(html).toContain('7 of 53 campaign emails on Dec 3');
    expect(html).toContain('>USPS<');
    expect(html).toContain('>Eve<');
    expect(html).not.toContain('\u2014');
    expect(html).not.toContain('name="list"');
  });

  it('gives the current tracker its own pre-start page before its first file', () => {
    const html = read('tracker/eoy-winter-clearance-2026-27/index.html');
    expect(html).toContain('End-of-Year &amp; Winter Clearance 2026\u201327');
    expect(html).toContain('Tracking since Dec 26. The first update is coming soon.');
    expect(html).toContain('that mentions an after-Christmas, end-of-year');
    expect(html).not.toMatch(/<meta name="robots"[^>]*noindex/);
    expect(html).not.toContain('name="list"');
    expect(read('sitemap-0.xml')).toContain('/tracker/eoy-winter-clearance-2026-27/</loc>');
  });

  it('renders a published season tracker with TrackerSeason', () => {
    const html = read('tracker/eoy-winter-clearance-preview/index.html');
    expect(html).toContain('2 of 4</span> brands have started end-of-year or winter clearance');
    expect(html).toContain('Day 2 of 36');
    for (const text of ['Earliest mention', 'Median headline discount', 'Before Dec 26', 'Up to 60%', 'Brands launched, cumulative', 'Volume vs. baseline by category']) {
      expect(html, text).toContain(text);
    }
    expect(html).not.toContain('\u2014');
  });

  it('builds the OG images', () => {
    expect(existsSync(join(dist, 'og/tracker/eoy-winter-clearance-2026-27.png'))).toBe(true);
    expect(existsSync(join(dist, 'og/tracker/eoy-winter-clearance-preview.png'))).toBe(true);
    expect(existsSync(join(dist, 'og/tracker/christmas-delivery-2026.png'))).toBe(true);
    expect(existsSync(join(dist, 'og/tracker/christmas-delivery-preview.png'))).toBe(true);
    expect(existsSync(join(dist, 'og/tracker/black-friday-2026.png'))).toBe(true);
  });
});
