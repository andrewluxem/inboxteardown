// Zod schemas for every content collection. This file IS the content contract
// in executable form; docs/CONTENT-CONTRACT.md describes it for humans.
// Kept free of astro:content imports so Vitest can validate fixtures directly.
import { z } from 'astro/zod';
import { INDUSTRY_KEYS } from '../config/industries';
import { PLAYBOOK_SLUGS } from '../config/playbooks';
import { SCORE_MAX, SCORE_MIN } from '../config/rubric';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Public host suffix of the Vercel Blob store that holds screenshots. */
export const BLOB_HOST_SUFFIX = '.public.blob.vercel-storage.com';

/**
 * A screenshot reference: a path under /shots/ (fixtures, files in
 * public/shots/) or an https URL on a Vercel Blob public host
 * (*.public.blob.vercel-storage.com) with no credentials, port or empty
 * path. Any other URL is refused. Same rule as the scorer's
 * site_schema_check.py.
 */
export function isScreenshotRef(v: string): boolean {
  if (!v || /\s/.test(v)) return false;
  if (/^\/shots\/\S+$/.test(v)) return true;
  let u: URL;
  try {
    u = new URL(v);
  } catch {
    return false;
  }
  return (
    u.protocol === 'https:' &&
    u.hostname.endsWith(BLOB_HOST_SUFFIX) &&
    !u.username &&
    !u.password &&
    u.port === '' &&
    u.pathname.length > 1
  );
}

/**
 * YAML parses unquoted `2026-10-07` as a Date at UTC midnight. Normalize to a
 * plain `YYYY-MM-DD` string so calendar dates never drift across time zones.
 */
export const isoDate = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a YYYY-MM-DD date'),
);

/** Full timestamps (ISO 8601 with offset). */
export const isoDateTime = z.coerce.date();

/** An ISO 8601 date-time string with a numeric offset, kept as written. */
const ISO_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?[+-]\d{2}:\d{2}$/;

export const industrySchema = z.enum(INDUSTRY_KEYS);
export const kindSchema = z.enum(['campaign', 'welcome', 'transactional']);

export const dimensionSchema = z.strictObject({
  score: z.number().int().min(SCORE_MIN).max(SCORE_MAX),
  note: z.string().min(1),
  source: z.enum(['check', 'judgment', 'both']),
});

// strictObject: a missing OR an unknown dimension fails the build.
export const dimensionsSchema = z.strictObject({
  subject_preheader: dimensionSchema,
  offer_clarity: dimensionSchema,
  design_hierarchy: dimensionSchema,
  copy_voice: dimensionSchema,
  cta: dimensionSchema,
  personalization: dimensionSchema,
  trust: dimensionSchema,
  technical_hygiene: dimensionSchema,
});

export const checkSchema = z.strictObject({
  name: z.string().min(1),
  // unverified: the check could not reach a verdict (403, 429, timeout, image-only
  // footer). Rubric v1 never penalizes it, so it renders neutral.
  result: z.enum(['pass', 'fail', 'unverified']),
  detail: z.string().optional(),
});

const emailBase = z.strictObject({
  id: z.string().regex(SLUG, 'id must be lowercase, URL-safe (a-z, 0-9, hyphens)'),
  brand: z.string().min(1),
  brand_slug: z.string().regex(SLUG, 'brand_slug must be lowercase, URL-safe'),
  industry: industrySchema,
  kind: kindSchema,
  sent_at: isoDateTime,
  // Order among the brand's sends on this board (1-based) and how many there
  // were; set by the exporter once per board, so filters never change them.
  // Absent on boards exported before Oct 28, 2026.
  send_index: z.number().int().min(1).optional(),
  send_count: z.number().int().min(1).optional(),
  // The send time in Mountain Time with its offset, e.g. 2026-10-26T14:14:00-06:00.
  sent_at_local: z.string().regex(ISO_OFFSET, 'sent_at_local must be ISO 8601 with an offset').optional(),
  subject: z.string().min(1),
  preheader: z.string().default(''),
  themes: z.array(z.string().min(1)).default([]),
  dimensions: dimensionsSchema,
  checks: z.array(checkSchema).default([]),
  // A local path under /shots/ or an https URL on the public Blob store
  // (isScreenshotRef). Real screenshots go to Blob, never into git.
  screenshot: z
    .string()
    .refine(
      isScreenshotRef,
      `screenshot must be a path under /shots/ or an https URL on *${BLOB_HOST_SUFFIX}`,
    )
    .nullable()
    .default(null),
  // Set when a score was changed after publication; shown on the scorecard.
  correction: z
    .strictObject({
      date: isoDate,
      note: z.string().min(1),
    })
    .optional(),
});

/**
 * Hard-fail evidence gate. A 1 on a capping dimension (Trust, Technical
 * hygiene) caps the email publicly, so it must be backed by at least one
 * failed check with a non-empty detail. A cap with no evidence fails the build.
 */
export const emailSchema = emailBase.superRefine((e, ctx) => {
  if ((e.send_index === undefined) !== (e.send_count === undefined)) {
    ctx.addIssue({ code: 'custom', path: ['send_index'], message: 'send_index and send_count go together' });
  } else if (e.send_index !== undefined && e.send_count !== undefined && e.send_index > e.send_count) {
    ctx.addIssue({ code: 'custom', path: ['send_index'], message: `send_index ${e.send_index} is more than send_count ${e.send_count}` });
  }
  if (e.sent_at_local !== undefined && e.send_index === undefined) {
    ctx.addIssue({ code: 'custom', path: ['sent_at_local'], message: 'sent_at_local only with send_index' });
  }
  const capped = (['trust', 'technical_hygiene'] as const).filter((k) => e.dimensions[k].score === 1);
  if (!capped.length) return;
  const evidenced = e.checks.some((c) => c.result === 'fail' && (c.detail ?? '').trim().length > 0);
  if (!evidenced) {
    capped.forEach((k) =>
      ctx.addIssue({
        code: 'custom',
        path: ['dimensions', k, 'score'],
        message: `${k} is 1 (capped) but no failed check with a detail backs it`,
      }),
    );
  }
});

export const scoreboardSchema = z
  .strictObject({
    date: isoDate,
    generated_at: isoDateTime,
    rubric_version: z.string().min(1),
    checks_version: z.string().trim().min(1).default('unknown'),
    emails: z.array(emailSchema).min(1),
  })
  .superRefine((day, ctx) => {
    const seen = new Set<string>();
    day.emails.forEach((e, i) => {
      if (seen.has(e.id)) {
        ctx.addIssue({ code: 'custom', path: ['emails', i, 'id'], message: `Duplicate email id "${e.id}"` });
      }
      seen.add(e.id);
    });
    // A brand's emails all carry send order or none do; those that do are
    // numbered 1..n, n being that brand's emails on this board.
    const byBrand = new Map<string, number[]>();
    day.emails.forEach((e, i) => byBrand.set(e.brand_slug, [...(byBrand.get(e.brand_slug) ?? []), i]));
    for (const [slug, idx] of byBrand) {
      const have = idx.filter((i) => day.emails[i]!.send_index !== undefined);
      if (!have.length) continue;
      if (have.length !== idx.length) {
        ctx.addIssue({ code: 'custom', path: ['emails', idx[0]!, 'send_index'], message: `brand ${slug}: send_index on ${have.length} of its ${idx.length} emails; all or none` });
        continue;
      }
      for (const i of idx) {
        if (day.emails[i]!.send_count !== idx.length) {
          ctx.addIssue({ code: 'custom', path: ['emails', i, 'send_count'], message: `brand ${slug} has ${idx.length} email(s) on this board` });
        }
      }
      const got = idx.map((i) => day.emails[i]!.send_index!).sort((a, b) => a - b);
      if (got.some((n, k) => n !== k + 1)) {
        ctx.addIssue({ code: 'custom', path: ['emails', idx[0]!, 'send_index'], message: `brand ${slug}: send_index must be 1..${idx.length}, once each` });
      }
    }
  });

export const teardownSchema = z.strictObject({
  title: z.string().min(1),
  number: z.number().int().positive(),
  date: isoDate,
  dek: z.string().min(1),
  read_minutes: z.number().int().positive(),
  featured_email_ids: z.array(z.string().regex(SLUG)).default([]),
  /** The playbook the post ends with; unset picks one (src/config/playbooks.ts). */
  playbook: z.enum(PLAYBOOK_SLUGS).optional(),
  draft: z.boolean().default(false),
});

const pct = z.number();

/**
 * The Black Friday tracker's recorded-since date: the first send date whose
 * scorer records carry the Black Friday match (bfcm.py). No first_mention
 * can be earlier: nothing before it is recorded. A file without `kind` is a
 * Black Friday tracker and uses this; a `kind: delivery` file carries its
 * own `recorded_since`.
 */
export const MENTIONS_RECORDED_SINCE = '2026-10-19';

export const trackerSchema = z
  .strictObject({
    slug: z.string().regex(SLUG),
    title: z.string().min(1),
    start: isoDate,
    end: isoDate,
    cohort_frozen: isoDate,
    published: z.boolean().default(false),
    cohort_size: z.number().int().positive(),
    // Additions beyond the original spec; both optional. See CONTENT-CONTRACT.md.
    updated_at: isoDateTime.optional(),
    october_avg_score: z.number().min(8).max(40).optional(),
    days: z.array(
      z.strictObject({
        date: isoDate,
        launched_cumulative: z.number().int().min(0),
        sends: z.number().int().min(0),
        sends_vs_baseline: pct, // percent change vs. baseline, e.g. 42 = +42%
      }),
    ),
    brands: z.array(
      z.strictObject({
        brand: z.string().min(1),
        brand_slug: z.string().regex(SLUG),
        first_mention: isoDate,
        discount: z.number().min(0).max(100).nullable(), // headline % off, null if none
        sends_since: z.number().int().min(0),
        avg_score: z.number().min(8).max(40),
        // Addition: true when first_mention is before start (shown as "Before <start>").
        pre_start: z.literal(true).optional(),
      }),
    ),
    categories: z.array(
      z.strictObject({
        industry: industrySchema,
        sends_vs_baseline: pct,
      }),
    ),
  })
  .superRefine((t, ctx) => {
    t.days.forEach((d, i) => {
      if (d.date < t.start || d.date > t.end) {
        ctx.addIssue({ code: 'custom', path: ['days', i, 'date'], message: `${d.date} is outside ${t.start}..${t.end}` });
      }
      if (d.launched_cumulative > t.cohort_size) {
        ctx.addIssue({ code: 'custom', path: ['days', i, 'launched_cumulative'], message: 'exceeds cohort_size' });
      }
    });
    // In date order, launched_cumulative never goes down (and no date repeats).
    const byDate = t.days.map((d, i) => ({ d, i })).sort((a, b) => a.d.date.localeCompare(b.d.date));
    byDate.forEach(({ d, i }, k) => {
      const prev = byDate[k - 1]?.d;
      if (!prev) return;
      if (prev.date === d.date) {
        ctx.addIssue({ code: 'custom', path: ['days', i, 'date'], message: `${d.date} appears more than once` });
      } else if (d.launched_cumulative < prev.launched_cumulative) {
        ctx.addIssue({
          code: 'custom',
          path: ['days', i, 'launched_cumulative'],
          message: `${d.launched_cumulative} on ${d.date} is less than ${prev.launched_cumulative} on ${prev.date}; it never decreases`,
        });
      }
    });
    // The latest day's launched count is the number of brands listed.
    const launched = byDate.at(-1)?.d.launched_cumulative ?? 0;
    if (launched !== t.brands.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['brands'],
        message: `${t.brands.length} brands listed but the latest launched_cumulative is ${launched}; they must match`,
      });
    }
    t.brands.forEach((b, i) => {
      if (b.first_mention < MENTIONS_RECORDED_SINCE) {
        ctx.addIssue({
          code: 'custom',
          path: ['brands', i, 'first_mention'],
          message: `${b.first_mention} is before ${MENTIONS_RECORDED_SINCE}, when Black Friday mentions began to be recorded`,
        });
      }
      if (b.first_mention < t.start && !b.pre_start) {
        ctx.addIssue({ code: 'custom', path: ['brands', i, 'pre_start'], message: `${b.first_mention} is before start ${t.start} but pre_start is not true` });
      }
      if (b.pre_start && b.first_mention >= t.start) {
        ctx.addIssue({ code: 'custom', path: ['brands', i, 'pre_start'], message: `pre_start is true but ${b.first_mention} is on or after start ${t.start}` });
      }
    });
  });

/**
 * A `kind: delivery` tracker (the Christmas delivery tracker, written by the
 * scorer's scripts/export_delivery_tracker.py with the delivery.py rule).
 * Which brands have promised Christmas delivery and named an order-by date.
 * See CONTENT-CONTRACT.md "Tracker, kind: delivery".
 */
export const deliveryTierSchema = z.enum(['standard', 'fast', 'unknown']);
export const fallbackSchema = z.enum(['pickup', 'same_day', 'egift']);

export const deliveryTrackerSchema = z
  .strictObject({
    slug: z.string().regex(SLUG),
    kind: z.literal('delivery'),
    title: z.string().min(1),
    start: isoDate,
    end: isoDate,
    cohort_frozen: isoDate,
    published: z.boolean().default(false),
    cohort_size: z.number().int().positive(),
    // The first send date a promise counts from (the exporter's mention_lookback).
    recorded_since: isoDate,
    updated_at: isoDateTime.optional(),
    days: z.array(
      z.strictObject({
        date: isoDate,
        promised_cumulative: z.number().int().min(0),
        order_by_cumulative: z.number().int().min(0),
        sends: z.number().int().min(0),
        delivery_sends: z.number().int().min(0),
        sends_vs_baseline: pct,
      }),
    ),
    brands: z.array(
      z.strictObject({
        brand: z.string().min(1),
        brand_slug: z.string().regex(SLUG),
        industry: industrySchema,
        first_promise: isoDate,
        pre_start: z.literal(true).optional(),
        // First send date with an order-by date that is not personalized-only.
        first_order_by: isoDate.nullable(),
        order_by: z.array(
          z.strictObject({
            date: isoDate,
            tier: deliveryTierSchema, // as stated; "unknown" when no shipping method is named
            first_seen: isoDate,
            time: z.string().min(1).nullable(), // as the email states it, e.g. "11:59pm PT"
            personalized: z.literal(true).optional(), // covers personalized or custom items only
          }),
        ),
        countdown_sends: z.number().int().min(0),
        fallbacks: z.array(fallbackSchema),
        delivery_sends: z.number().int().min(1),
        avg_score: z.number().min(8).max(40),
      }),
    ),
    categories: z.array(
      z.strictObject({
        industry: industrySchema,
        brands: z.number().int().min(0),
        order_by: z.number().int().min(0),
      }),
    ),
  })
  .superRefine((t, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });
    t.days.forEach((d, i) => {
      if (d.date < t.start || d.date > t.end) issue(['days', i, 'date'], `${d.date} is outside ${t.start}..${t.end}`);
      if (d.promised_cumulative > t.cohort_size) issue(['days', i, 'promised_cumulative'], 'exceeds cohort_size');
      if (d.order_by_cumulative > d.promised_cumulative) {
        issue(['days', i, 'order_by_cumulative'], 'exceeds promised_cumulative');
      }
      if (d.delivery_sends > d.sends) issue(['days', i, 'delivery_sends'], 'exceeds sends');
    });
    const byDate = t.days.map((d, i) => ({ d, i })).sort((a, b) => a.d.date.localeCompare(b.d.date));
    byDate.forEach(({ d, i }, k) => {
      const prev = byDate[k - 1]?.d;
      if (!prev) return;
      if (prev.date === d.date) {
        issue(['days', i, 'date'], `${d.date} appears more than once`);
        return;
      }
      for (const key of ['promised_cumulative', 'order_by_cumulative'] as const) {
        if (d[key] < prev[key]) {
          issue(['days', i, key], `${d[key]} on ${d.date} is less than ${prev[key]} on ${prev.date}; it never decreases`);
        }
      }
    });
    const latest = byDate.at(-1)?.d;
    if ((latest?.promised_cumulative ?? 0) !== t.brands.length) {
      issue(['brands'], `${t.brands.length} brands listed but the latest promised_cumulative is ${latest?.promised_cumulative ?? 0}; they must match`);
    }
    const named = t.brands.filter((b) => b.first_order_by !== null).length;
    if ((latest?.order_by_cumulative ?? 0) !== named) {
      issue(['brands'], `${named} brands have first_order_by but the latest order_by_cumulative is ${latest?.order_by_cumulative ?? 0}; they must match`);
    }
    t.brands.forEach((b, i) => {
      if (b.first_promise < t.recorded_since) {
        issue(['brands', i, 'first_promise'], `${b.first_promise} is before recorded_since ${t.recorded_since}`);
      }
      if (b.first_promise < t.start && !b.pre_start) {
        issue(['brands', i, 'pre_start'], `${b.first_promise} is before start ${t.start} but pre_start is not true`);
      }
      if (b.pre_start && b.first_promise >= t.start) {
        issue(['brands', i, 'pre_start'], `pre_start is true but ${b.first_promise} is on or after start ${t.start}`);
      }
      if (b.countdown_sends > b.delivery_sends) issue(['brands', i, 'countdown_sends'], 'exceeds delivery_sends');
      const plain = b.order_by.filter((o) => !o.personalized);
      if ((b.first_order_by === null) !== (plain.length === 0)) {
        issue(['brands', i, 'first_order_by'], `first_order_by ${b.first_order_by} with ${plain.length} order-by dates that are not personalized`);
      }
      b.order_by.forEach((o, j) => {
        if (o.first_seen < t.recorded_since || o.first_seen > o.date || o.date > t.end) {
          issue(['brands', i, 'order_by', j], `order-by ${o.date} first seen ${o.first_seen} is outside ${t.recorded_since}..${t.end} or after its date`);
        }
      });
    });
    t.categories.forEach((c, i) => {
      if (c.order_by > c.brands) issue(['categories', i, 'order_by'], 'exceeds brands');
    });
    if (t.categories.length && t.categories.reduce((n, c) => n + c.brands, 0) !== t.cohort_size) {
      issue(['categories'], 'category brands do not add up to cohort_size');
    }
  });

export const seasonMetricSchema = z.enum([
  'first_mention',
  'discount_depth',
  'order_by_dates',
  'sale_start_end_extension',
  'opt_out_emails',
  'send_volume',
]);

export const seasonThemeSchema = z.strictObject({
  slug: z.string().regex(SLUG),
  name: z.string().min(1),
  start: isoDate,
  end: isoDate,
  dates_provisional: z.boolean().default(false),
  first_mention: isoDate.nullable(),
  brand_count: z.number().int().min(0),
  send_count: z.number().int().min(0),
  median_discount: z.number().min(0).max(100).nullable(),
  top_brands: z.array(z.string().min(1)).default([]),
});

export const seasonTrackerSchema = z
  .strictObject({
    slug: z.string().regex(SLUG),
    kind: z.literal('season'),
    season: z.string().regex(SLUG),
    year: z.string().regex(/^\d{4}(?:-\d{2})?$/),
    title: z.string().min(1),
    start: isoDate,
    end: isoDate,
    deadline: isoDate,
    cohort_frozen: isoDate,
    published: z.boolean().default(false),
    dates_provisional: z.boolean().default(false),
    cohort_size: z.number().int().positive(),
    recorded_since: isoDate,
    previous_slug: z.string().regex(SLUG).optional(),
    metrics: z.array(seasonMetricSchema).min(1),
    updated_at: isoDateTime.optional(),
    days: z.array(
      z.strictObject({
        date: isoDate,
        launched_cumulative: z.number().int().min(0),
        sends: z.number().int().min(0),
        season_sends: z.number().int().min(0),
        sends_vs_baseline: pct,
        order_by_cumulative: z.number().int().min(0).optional(),
        extension_sends: z.number().int().min(0).optional(),
        opt_out_sends: z.number().int().min(0).optional(),
      }),
    ),
    brands: z.array(
      z.strictObject({
        brand: z.string().min(1),
        brand_slug: z.string().regex(SLUG),
        industry: industrySchema,
        first_mention: isoDate,
        pre_start: z.literal(true).optional(),
        discount: z.number().min(0).max(100).nullable(),
        extra_discount: z.number().min(0).max(100).optional(),
        up_to: z.literal(true).optional(),
        sends_since: z.number().int().min(0),
        season_sends: z.number().int().min(0),
        avg_score: z.number().min(8).max(40),
        first_order_by: isoDate.nullable().optional(),
        order_by: z
          .array(
            z.strictObject({
              date: isoDate,
              tier: deliveryTierSchema,
              first_seen: isoDate,
              time: z.string().min(1).nullable(),
              personalized: z.literal(true).optional(),
            }),
          )
          .optional(),
        countdown_sends: z.number().int().min(0).optional(),
        fallbacks: z.array(fallbackSchema).optional(),
        sale_start: isoDate.optional(),
        sale_end: isoDate.optional(),
        extended_at: isoDate.optional(),
        opt_out_date: isoDate.optional(),
      }),
    ),
    categories: z.array(
      z.strictObject({
        industry: industrySchema,
        brands: z.number().int().min(0),
        launched: z.number().int().min(0),
        sends_vs_baseline: pct,
        order_by: z.number().int().min(0).optional(),
      }),
    ),
    themes: z.array(seasonThemeSchema).default([]),
  })
  .superRefine((t, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });
    t.days.forEach((d, i) => {
      if (d.date < t.start || d.date > t.end) issue(['days', i, 'date'], `${d.date} is outside ${t.start}..${t.end}`);
      if (d.launched_cumulative > t.cohort_size) issue(['days', i, 'launched_cumulative'], 'exceeds cohort_size');
      if (d.season_sends > d.sends) issue(['days', i, 'season_sends'], 'exceeds sends');
    });
    const byDate = t.days.map((d, i) => ({ d, i })).sort((a, b) => a.d.date.localeCompare(b.d.date));
    byDate.forEach(({ d, i }, k) => {
      const prev = byDate[k - 1]?.d;
      if (!prev) return;
      if (prev.date === d.date) {
        issue(['days', i, 'date'], `${d.date} appears more than once`);
      } else if (d.launched_cumulative < prev.launched_cumulative) {
        issue(['days', i, 'launched_cumulative'], `${d.launched_cumulative} on ${d.date} is less than ${prev.launched_cumulative} on ${prev.date}; it never decreases`);
      }
    });
    const latest = byDate.at(-1)?.d;
    if ((latest?.launched_cumulative ?? 0) !== t.brands.length) {
      issue(['brands'], `${t.brands.length} brands listed but the latest launched_cumulative is ${latest?.launched_cumulative ?? 0}; they must match`);
    }
    t.brands.forEach((b, i) => {
      if (b.first_mention < t.recorded_since) {
        issue(['brands', i, 'first_mention'], `${b.first_mention} is before recorded_since ${t.recorded_since}`);
      }
      if (b.first_mention < t.start && !b.pre_start) {
        issue(['brands', i, 'pre_start'], `${b.first_mention} is before start ${t.start} but pre_start is not true`);
      }
      if (b.pre_start && b.first_mention >= t.start) {
        issue(['brands', i, 'pre_start'], `pre_start is true but ${b.first_mention} is on or after start ${t.start}`);
      }
    });
    t.categories.forEach((c, i) => {
      if (c.launched > c.brands) issue(['categories', i, 'launched'], 'exceeds brands');
    });
    if (t.categories.length && t.categories.reduce((n, c) => n + c.brands, 0) !== t.cohort_size) {
      issue(['categories'], 'category brands do not add up to cohort_size');
    }
  });

/**
 * Every tracker file: a file without `kind` is a Black Friday tracker and
 * validates exactly as `trackerSchema`; `kind: delivery` validates as
 * `deliveryTrackerSchema`; `kind: season` validates as `seasonTrackerSchema`.
 */
export const anyTrackerSchema = z.unknown().transform((v, ctx): AnyTracker => {
  const kind = v && typeof v === 'object' ? (v as { kind?: unknown }).kind : undefined;
  const r =
    kind === undefined
      ? trackerSchema.safeParse(v)
      : kind === 'season'
        ? seasonTrackerSchema.safeParse(v)
        : deliveryTrackerSchema.safeParse(v);
  if (r.success) return r.data;
  for (const i of r.error.issues) ctx.addIssue({ code: 'custom', path: i.path, message: i.message });
  return z.NEVER;
});

export const pageSchema = z.strictObject({
  title: z.string().min(1),
  description: z.string().min(1),
  rubric_version: z.string().optional(),
  rubric_date: z.string().optional(),
});

/**
 * src/data/brand-redirects.json, copied from the scorer
 * (audit/proposals/brand-redirects.json). Old email and brand page paths to
 * their registry paths. Which entries go live is decided at build time by
 * src/lib/redirects.ts, never by this file alone.
 */
const PAGE_PATH = /^\/(email|brand)\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/;
export const brandRedirectSchema = z.strictObject({
  source: z.string().regex(PAGE_PATH, 'source must be /email/<id>/ or /brand/<slug>/'),
  destination: z.string().regex(PAGE_PATH, 'destination must be /email/<id>/ or /brand/<slug>/'),
  permanent: z.literal(true),
});

export const brandRedirectsSchema = z
  .strictObject({
    _note: z.string().min(1),
    email_pages: z.number().int().min(0),
    brand_pages: z.number().int().min(0),
    suppressed_sends_left_out: z.number().int().min(0),
    not_in_registry: z.array(z.string()),
    redirects: z.array(brandRedirectSchema),
  })
  .superRefine((m, ctx) => {
    const kind = (path: string) => path.split('/')[1];
    const sources = new Set(m.redirects.map((r) => r.source));
    const seen = new Set<string>();
    m.redirects.forEach((r, i) => {
      const at = (key: string) => ['redirects', i, key];
      if (seen.has(r.source)) ctx.addIssue({ code: 'custom', path: at('source'), message: `Duplicate source ${r.source}` });
      seen.add(r.source);
      if (r.source === r.destination) ctx.addIssue({ code: 'custom', path: at('destination'), message: `${r.source} redirects to itself` });
      if (kind(r.source) !== kind(r.destination)) {
        ctx.addIssue({ code: 'custom', path: at('destination'), message: `${r.source} and ${r.destination} are different page types` });
      }
      if (sources.has(r.destination)) {
        ctx.addIssue({ code: 'custom', path: at('destination'), message: `${r.destination} is itself a redirect source (a chain)` });
      }
    });
    const count = (k: string) => m.redirects.filter((r) => kind(r.source) === k).length;
    if (count('email') !== m.email_pages) {
      ctx.addIssue({ code: 'custom', path: ['email_pages'], message: `email_pages is ${m.email_pages} but ${count('email')} email redirects are listed` });
    }
    if (count('brand') !== m.brand_pages) {
      ctx.addIssue({ code: 'custom', path: ['brand_pages'], message: `brand_pages is ${m.brand_pages} but ${count('brand')} brand redirects are listed` });
    }
  });

export type Email = z.infer<typeof emailSchema>;
export type ScoreboardDay = z.infer<typeof scoreboardSchema>;
export type Teardown = z.infer<typeof teardownSchema>;
export type Tracker = z.infer<typeof trackerSchema>;
export type DeliveryTracker = z.infer<typeof deliveryTrackerSchema>;
export type SeasonTracker = z.infer<typeof seasonTrackerSchema>;
export type SeasonTheme = z.infer<typeof seasonThemeSchema>;
export type AnyTracker = Tracker | DeliveryTracker | SeasonTracker;
export type Dimensions = z.infer<typeof dimensionsSchema>;
export type BrandRedirects = z.infer<typeof brandRedirectsSchema>;
export type CheckResult = z.infer<typeof checkSchema>['result'];
