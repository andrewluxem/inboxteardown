import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { anyTrackerSchema, scoreboardSchema, teardownSchema } from '../src/lib/schemas';
import { frontmatter } from './helpers';

const root = join(import.meta.dirname, '..');
const content = (dir: string) => join(root, 'src/content', dir);
const mdFiles = (dir: string) => readdirSync(content(dir)).filter((f) => f.endsWith('.md'));

function issuePaths(result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }): string[] {
  return (result.error?.issues ?? []).map((i) => i.path.join('.'));
}

describe('content schemas accept the fixtures', () => {
  it.each(mdFiles('scoreboard'))('scoreboard/%s', (f) => {
    const r = scoreboardSchema.safeParse(frontmatter(join(content('scoreboard'), f)));
    expect(r.error?.issues ?? []).toEqual([]);
  });
  it.each(mdFiles('teardowns'))('teardowns/%s', (f) => {
    expect(teardownSchema.safeParse(frontmatter(join(content('teardowns'), f))).success).toBe(true);
  });
  it.each(mdFiles('tracker'))('tracker/%s', (f) => {
    const r = anyTrackerSchema.safeParse(frontmatter(join(content('tracker'), f)));
    expect(r.error?.issues ?? []).toEqual([]);
  });
});

describe('exported check names', () => {
  // The scorer checks DMARC only; a label naming SPF or DKIM overstates what was checked.
  it.each(mdFiles('scoreboard'))('scoreboard/%s names no SPF or DKIM check', (f) => {
    const day = frontmatter(join(content('scoreboard'), f)) as { emails: { checks?: { name: string }[] }[] };
    const names = day.emails.flatMap((e) => (e.checks ?? []).map((c) => c.name));
    expect(names.filter((n) => /SPF|DKIM/i.test(n))).toEqual([]);
  });
});

describe('content schemas reject a malformed scoreboard', () => {
  const bad = frontmatter(join(import.meta.dirname, 'fixtures/malformed-scoreboard.md'));
  const result = scoreboardSchema.safeParse(bad);
  const paths = issuePaths(result);

  it('fails validation', () => {
    expect(result.success).toBe(false);
  });
  it('flags the missing eighth dimension', () => {
    expect(paths).toContain('emails.0.dimensions.technical_hygiene');
  });
  it('flags a score of 6', () => {
    expect(paths).toContain('emails.0.dimensions.cta.score');
  });
  it('flags an unknown industry', () => {
    expect(paths).toContain('emails.0.industry');
  });
});

describe('content schemas reject other contract violations', () => {
  const good = frontmatter(join(content('scoreboard'), mdFiles('scoreboard')[0]!)) as {
    emails: Record<string, unknown>[];
  };
  const withEmail = (patch: Record<string, unknown>) => ({ ...good, emails: [{ ...good.emails[0], ...patch }] });

  it('rejects a non-integer score', () => {
    const e = good.emails[0] as { dimensions: Record<string, Record<string, unknown>> };
    const r = scoreboardSchema.safeParse(withEmail({ dimensions: { ...e.dimensions, cta: { ...e.dimensions.cta, score: 3.5 } } }));
    expect(r.success).toBe(false);
  });
  it('rejects an unknown dimension key', () => {
    const e = good.emails[0] as { dimensions: Record<string, unknown> };
    const r = scoreboardSchema.safeParse(withEmail({ dimensions: { ...e.dimensions, vibes: e.dimensions.cta } }));
    expect(r.success).toBe(false);
  });
  it('rejects a non URL-safe id', () => {
    expect(scoreboardSchema.safeParse(withEmail({ id: 'Has Spaces' })).success).toBe(false);
  });
  it('rejects an unknown kind', () => {
    expect(scoreboardSchema.safeParse(withEmail({ kind: 'newsletter' })).success).toBe(false);
  });
  it('accepts a correction note and rejects a malformed one', () => {
    expect(scoreboardSchema.safeParse(withEmail({ correction: { date: '2026-10-08', note: 'CTA link was fixed before send.' } })).success).toBe(true);
    expect(scoreboardSchema.safeParse(withEmail({ correction: { date: 'yesterday', note: '' } })).success).toBe(false);
  });
  it('rejects duplicate ids within a file', () => {
    expect(scoreboardSchema.safeParse({ ...good, emails: [good.emails[0], good.emails[0]] }).success).toBe(false);
  });
  it('rejects a check result outside pass, fail, unverified', () => {
    expect(scoreboardSchema.safeParse(withEmail({ checks: [{ name: 'Links resolve', result: 'warn' }] })).success).toBe(false);
  });
  it.each([
    'http://example.com/a.png',
    'https://example.com/a.png',
    'https://shots.example.com/x.png',
    'http://abc.public.blob.vercel-storage.com/x.webp',
    'https://public.blob.vercel-storage.com/x.webp',
    'https://abc.public.blob.vercel-storage.com.evil.example/x.webp',
    'https://u@abc.public.blob.vercel-storage.com/x.webp',
    'https://abc.public.blob.vercel-storage.com:8443/x.webp',
    'https://abc.public.blob.vercel-storage.com/',
    'https://abc.blob.vercel-storage.com/x.webp',
    'shots/2026-10-05/a.webp',
    '/shots/',
    '',
  ])('rejects the screenshot %j', (screenshot) => {
    expect(scoreboardSchema.safeParse(withEmail({ screenshot })).success).toBe(false);
  });
});

describe('rubric v1 contract additions', () => {
  const good = frontmatter(join(content('scoreboard'), mdFiles('scoreboard')[0]!)) as {
    emails: Record<string, unknown>[];
  };
  const withEmail = (patch: Record<string, unknown>) => ({ ...good, emails: [{ ...good.emails[0], ...patch }] });

  it('accepts an unverified check', () => {
    const r = scoreboardSchema.safeParse(
      withEmail({ checks: [{ name: 'Secondary links resolve', result: 'unverified', detail: 'HTTP 403 twice' }] }),
    );
    expect(r.error?.issues ?? []).toEqual([]);
  });
  it.each([
    'https://shots.public.blob.vercel-storage.com/2026-10-06-gap-1.png',
    'https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-10-14/2026-10-14-wayfair-1.webp',
    '/shots/2026-10-05/cinder-kitchen-1.png',
    null,
  ])('accepts the screenshot %j', (screenshot) => {
    const r = scoreboardSchema.safeParse(withEmail({ screenshot }));
    expect(r.error?.issues ?? []).toEqual([]);
  });
  it('rejects a cap with no failed check behind it', () => {
    const e = good.emails[0] as { dimensions: Record<string, Record<string, unknown>> };
    const r = scoreboardSchema.safeParse(
      withEmail({
        dimensions: { ...e.dimensions, trust: { ...e.dimensions.trust, score: 1 } },
        checks: [{ name: 'Unsubscribe present', result: 'pass' }],
      }),
    );
    expect(r.success).toBe(false);
  });
  it('accepts a cap backed by a failed check with evidence', () => {
    const e = good.emails[0] as { dimensions: Record<string, Record<string, unknown>> };
    const r = scoreboardSchema.safeParse(
      withEmail({
        dimensions: { ...e.dimensions, technical_hygiene: { ...e.dimensions.technical_hygiene, score: 1 } },
        checks: [{ name: 'Primary CTA resolves', result: 'fail', detail: 'HTTP 404 twice, browser UA' }],
      }),
    );
    expect(r.error?.issues ?? []).toEqual([]);
  });
});
