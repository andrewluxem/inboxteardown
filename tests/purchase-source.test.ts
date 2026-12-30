import { describe, expect, it } from 'vitest';
import { pageSource } from '../src/lib/purchase-source';

const O = 'https://www.inboxteardown.com';

describe('pageSource', () => {
  it('names the free page a visitor came from', () => {
    expect(pageSource(`${O}/`, O)).toBe('page-home');
    expect(pageSource(`${O}/pile/`, O)).toBe('page-pile');
    expect(pageSource(`${O}/tracker/black-friday-2026/?x=1#top`, O)).toBe('page-tracker-black-friday-2026');
    expect(pageSource(`${O}/brand/sephora/`, O)).toBe('page-brand-sephora');
  });

  it('ignores other sites, direct visits, and legal, member and checkout pages', () => {
    for (const r of ['', 'nonsense', 'https://www.google.com/', 'http://www.inboxteardown.com/pile/', `${O}/terms/`, `${O}/refunds/`, `${O}/watchlist/`, `${O}/login/`, `${O}/app/account/`]) {
      expect(pageSource(r, O)).toBeNull();
    }
  });

  it('drops a path Stripe would reject', () => {
    expect(pageSource(`${O}/a%20b/`, O)).toBeNull();
    expect(pageSource(`${O}/${'a'.repeat(191)}/`, O)).toBeNull();
  });
});
