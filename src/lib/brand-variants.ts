// One brand, many sender names: "Sephora Sale" and "Sephora Insider" are
// Sephora. The scorer's registry (email-scoreboard data/brands.json) has
// published one slug per brand since the Dec 16, 2026 board. Older boards
// keep the slug of each sender name, so the site merges them when it reads the
// boards. Email ids, and so /email/ URLs, never change; the old /brand/ URLs
// redirect (src/lib/redirects.ts).
import variants from '../data/brand-variants.json' with { type: 'json' };
import type { Email, ScoreboardDay } from './schemas';

export interface Brand {
  slug: string;
  name: string;
}

/** Old slug -> the brand it belongs to. */
export const BRAND_VARIANTS: ReadonlyMap<string, Brand> = new Map(
  Object.entries(variants).flatMap(([slug, b]) => b.variants.map((v) => [v, { slug, name: b.name }] as const)),
);

/** The same item under its merged brand, or the item itself when it has no variant slug. */
export function mergeBrand<T extends { brand: string; brand_slug: string }>(item: T): T {
  const b = BRAND_VARIANTS.get(item.brand_slug);
  return b ? { ...item, brand: b.name, brand_slug: b.slug } : item;
}

/**
 * A board with its variants merged. The exporter numbered each sender name's
 * sends on their own ("1st of 2"), so a merged brand's sends are numbered
 * again, in send order. Run this on validated boards only.
 */
export function mergeBrandVariants(day: ScoreboardDay): ScoreboardDay {
  const merged = new Set(day.emails.flatMap((e) => BRAND_VARIANTS.get(e.brand_slug)?.slug ?? []));
  if (!merged.size) return day;

  const emails = day.emails.map(mergeBrand);
  const order = new Map<Email, { send_index: number; send_count: number }>();
  for (const slug of merged) {
    const mine = emails.filter((e) => e.brand_slug === slug && e.send_index !== undefined);
    mine
      .sort((a, b) => a.sent_at.getTime() - b.sent_at.getTime() || a.id.localeCompare(b.id))
      .forEach((e, i) => order.set(e, { send_index: i + 1, send_count: mine.length }));
  }
  return { ...day, emails: emails.map((e) => ({ ...e, ...order.get(e) })) };
}
