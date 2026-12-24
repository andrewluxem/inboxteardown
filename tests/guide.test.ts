import { describe, expect, it } from 'vitest';
import type { FlatEmail } from '../src/lib/brands';
import { guideExample, scoreSpread } from '../src/lib/guide';
import type { Email } from '../src/lib/schemas';
import { dims, makeEmail } from './helpers';

const flat = (base: number, boardDate = '2026-12-01', partial: Partial<Email> = {}): FlatEmail => ({
  ...makeEmail({ dimensions: dims(base), ...partial }), boardDate, sendDate: boardDate, rubricVersion: '1.0', checksVersion: '1',
});
/** An email with everything the guide points at. */
const teachable = (id: string, base: number, boardDate?: string): FlatEmail => {
  const dimensions = dims(base);
  dimensions.design_hierarchy.source = 'both';
  return flat(base, boardDate, {
    id, dimensions,
    checks: [
      { name: 'Icon link labels', result: 'fail', detail: 'report only' },
      { name: 'Body text size', result: 'fail', detail: '12px' },
      { name: 'Main button link', result: 'unverified', detail: 'HTTP 403' },
    ],
  });
};

describe('guideExample', () => {
  it('uses the preferred email, and a failed check that can limit a score', () => {
    const x = guideExample([teachable('a', 3), teachable('b', 4)], 'a')!;
    expect(x.email.id).toBe('a');
    expect(x.both).toBe('design_hierarchy');
    expect(x.failed.name).toBe('Body text size');
  });

  it('falls back to the best, then newest, email when the preferred one is gone', () => {
    const emails = [teachable('old', 4, '2026-12-01'), teachable('new', 4, '2026-12-02'), teachable('low', 3, '2026-12-03'), flat(5)];
    expect(guideExample(emails, 'gone')!.email.id).toBe('new');
  });

  it('is undefined when nothing qualifies', () => {
    expect(guideExample([flat(4)], 'gone')).toBeUndefined();
  });
});

describe('scoreSpread', () => {
  it('counts every total between the lowest and highest, empty ones included', () => {
    const s = scoreSpread([flat(3), flat(3), flat(4, undefined, { dimensions: dims(3, { cta: 5 }) })]);
    expect(s.bars.map((b) => [b.total, b.count])).toEqual([[24, 2], [25, 0], [26, 1]]);
    expect(s.middle).toEqual([24, 24]);
  });

  it('counts a capped email as capped, not by its total', () => {
    const s = scoreSpread([flat(5, undefined, { dimensions: dims(5, { trust: 1 }) }), flat(5), flat(2)]);
    expect(s.bands).toEqual({ strong: 1, solid: 0, weak: 1, capped: 1 });
  });

  it('averages each dimension', () => {
    const s = scoreSpread([flat(2), flat(4)]);
    expect(s.dims).toHaveLength(8);
    expect(s.dims.every((d) => d.average === 3)).toBe(true);
  });
});
