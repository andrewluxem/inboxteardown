import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BRAND_VARIANTS, mergeBrandVariants } from '../src/lib/brand-variants';
import { brandPath, planRedirects, readBoards, builtPagePaths, readRedirectMap, variantRedirects } from '../src/lib/redirects';
import { scoreboardSchema } from '../src/lib/schemas';
import variants from '../src/data/brand-variants.json' with { type: 'json' };
import { dims, frontmatter, makeEmail } from './helpers';

const root = join(import.meta.dirname, '..');
const dir = join(root, 'src/content/scoreboard');

describe('brand-variants.json', () => {
  const listed = Object.values(variants).flatMap((b) => b.variants);

  it('lists each sender name once', () => {
    expect(new Set(listed).size).toBe(listed.length);
  });
  it('never lists a brand as a variant of another', () => {
    expect(listed.filter((v) => v in variants)).toEqual([]);
  });
});

describe('mergeBrandVariants', () => {
  const board = (emails: [id: string, slug: string, at: string, index: number, count: number][]) =>
    scoreboardSchema.parse({
      date: '2026-12-10', generated_at: '2026-12-10T08:00:00Z', rubric_version: '1.0',
      emails: emails.map(([id, brand_slug, at, send_index, send_count]) =>
        makeEmail({ id, brand: brand_slug, brand_slug, sent_at: new Date(at), send_index, send_count, dimensions: dims(3) })),
    });

  it('merges sender names, keeps ids and numbers the sends again in send order', () => {
    const day = mergeBrandVariants(board([
      ['2026-12-10-sephora-1', 'sephora', '2026-12-09T20:00:00Z', 1, 1],
      ['2026-12-10-sephora-sale-2', 'sephora-sale', '2026-12-09T22:00:00Z', 2, 2],
      ['2026-12-10-sephora-sale-1', 'sephora-sale', '2026-12-09T14:00:00Z', 1, 2],
      ['2026-12-10-everlane-1', 'everlane', '2026-12-09T15:00:00Z', 1, 1],
    ]));
    expect(day.emails.map((e) => [e.id, e.brand, e.brand_slug, e.send_index, e.send_count])).toEqual([
      ['2026-12-10-sephora-1', 'sephora', 'sephora', 2, 3],
      ['2026-12-10-sephora-sale-2', 'Sephora', 'sephora', 3, 3],
      ['2026-12-10-sephora-sale-1', 'Sephora', 'sephora', 1, 3],
      ['2026-12-10-everlane-1', 'everlane', 'everlane', 1, 1],
    ]);
  });

  it('returns a board without variants untouched', () => {
    const day = board([['2026-12-10-everlane-1', 'everlane', '2026-12-09T15:00:00Z', 1, 1]]);
    expect(mergeBrandVariants(day)).toBe(day);
  });
});

describe('the published boards, merged', () => {
  const raw = readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => scoreboardSchema.parse(frontmatter(join(dir, f))));
  const merged = readBoards(dir);

  it('keeps every email and its id', () => {
    expect(merged.map((d) => d.emails.map((e) => e.id))).toEqual(raw.map((d) => d.emails.map((e) => e.id)));
  });
  it('leaves no variant slug', () => {
    expect(merged.flatMap((d) => d.emails).filter((e) => BRAND_VARIANTS.has(e.brand_slug))).toEqual([]);
  });
  it('still follows the board rules, send order included', () => {
    for (const d of merged) {
      const r = scoreboardSchema.safeParse(JSON.parse(JSON.stringify(d)));
      expect(r.error?.issues ?? []).toEqual([]);
    }
  });
  it('redirects each old brand page whose merged page is built, and hides no live page', () => {
    const built = builtPagePaths(merged);
    const all = [...readRedirectMap(join(root, 'src/data/brand-redirects.json')), ...variantRedirects()];
    expect(new Set(all.map((r) => r.source)).size).toBe(all.length);
    const { active } = planRedirects(all, built);
    for (const [old, b] of BRAND_VARIANTS) {
      expect(built.has(brandPath(old))).toBe(false);
      expect(active.some((r) => r.source === brandPath(old))).toBe(built.has(brandPath(b.slug)));
    }
  });
});
