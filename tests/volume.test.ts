import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { scoreboardSchema, type ScoreboardDay } from '../src/lib/schemas';
import { biggestDays, retailLabel, volumeStats } from '../src/lib/volume';
import { dims, frontmatter, makeEmail } from './helpers';

function board(date: string, sends: [slug: string, subject?: string][]): ScoreboardDay {
  return {
    date,
    generated_at: new Date(`${date}T13:00:00Z`),
    rubric_version: '1.0',
    checks_version: 'unknown',
    emails: sends.map(([slug, subject = 'Hello']) => makeEmail({ brand: slug.toUpperCase(), brand_slug: slug, subject, dimensions: dims(3) })),
  };
}

describe('retailLabel', () => {
  it('finds Black Friday and Cyber Monday', () => {
    expect(retailLabel('2026-11-27')).toBe('Black Friday');
    expect(retailLabel('2026-11-30')).toBe('Cyber Monday');
    expect(retailLabel('2025-11-28')).toBe('Black Friday');
    expect(retailLabel('2025-12-01')).toBe('Cyber Monday');
    expect(retailLabel('2026-11-26')).toBeUndefined();
  });
});

describe('volumeStats', () => {
  // Boards cover the day before their date; Oct 3 has no board (a gap).
  const stats = volumeStats([
    board('2026-10-02', [['a', '40% off'], ['a'], ['b']]),
    board('2026-10-03', [['a'], ['b', 'Take 25 % off']]),
    board('2026-10-05', [['a'], ['c'], ['c'], ['c']]),
  ]);

  it('counts send days, with an unpublished day as a gap', () => {
    expect(stats.first).toBe('2026-10-01');
    expect(stats.last).toBe('2026-10-04');
    expect(stats.days.map((d) => d.sends)).toEqual([3, 2, null, 4]);
    expect(stats.coveredDays).toBe(3);
    expect(stats.emails).toBe(9);
    expect(stats.brands).toBe(3);
    expect(stats.peakDay.date).toBe('2026-10-04');
    expect(stats.recentPerDay).toBe(3);
    expect(stats.percentSubjects).toBe(2);
    expect(stats.latest.top).toEqual([{ slug: 'c', name: 'C', sends: 3 }, { slug: 'a', name: 'A', sends: 1 }]);
    expect(stats.month.start).toBe('2026-09-05');
    expect(stats.month.rows.map((r) => [r.slug, r.sends])).toEqual([['a', 4], ['c', 3], ['b', 2]]);
  });

  it('rates each brand over the covered days since its first send', () => {
    const [a, c, b] = stats.leaderboard;
    expect(a).toMatchObject({ slug: 'a', sends: 4, daysTracked: 3, daysWithSend: 3, peak: { date: '2026-10-01', sends: 2 } });
    expect(c).toMatchObject({ slug: 'c', sends: 3, daysTracked: 1, perDay: 3 });
    expect(b).toMatchObject({ slug: 'b', sends: 2, daysTracked: 3, daysWithSend: 2 });
    expect(biggestDays(stats, 1)[0]?.slug).toBe('c');
  });

  it('keeps short histories out of the every-day club', () => {
    expect(stats.everyDay).toEqual([]);
  });
});

describe('volumeStats on the published boards', () => {
  const dir = 'src/content/scoreboard';
  const boards = readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => scoreboardSchema.parse(frontmatter(`${dir}/${f}`)));
  const stats = volumeStats(boards);

  it('adds up to every email on every board', () => {
    expect(stats.emails).toBe(boards.reduce((n, b) => n + b.emails.length, 0));
    expect(stats.days.reduce((n, d) => n + (d.sends ?? 0), 0)).toBe(stats.emails);
    expect(stats.leaderboard.reduce((n, b) => n + b.sends, 0)).toBe(stats.emails);
  });

  it('only puts brands with a send on every covered day in the club', () => {
    for (const b of stats.everyDay) expect(b.daysWithSend).toBe(b.daysTracked);
  });
});
