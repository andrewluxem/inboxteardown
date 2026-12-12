import { expect, it, vi } from 'vitest';
import { initScoreboardFilters } from '../src/scripts/scoreboard-filter';

it('ranks visible campaigns by capped state and total after hiding a welcome send', () => {
  function row(total: number, capped: boolean, kind = 'campaign') {
    const rank = { textContent: '' };
    return {
      dataset: { total: String(total), capped: String(capped), kind },
      hidden: false,
      rank,
      querySelector: (selector: string) => selector === '[data-rank]' ? rank : null,
    };
  }
  const rows = [row(36, false), row(24, false, 'welcome'), row(16, false), row(36, true), row(36, true)];
  const toggle = { getAttribute: () => 'true', addEventListener: vi.fn() };
  const board = {
    querySelector: (selector: string) => selector === '[data-campaigns-only]' ? toggle : null,
    querySelectorAll: (selector: string) => selector === '.row' ? rows : [],
  };
  vi.stubGlobal('document', { querySelector: (selector: string) => selector === '[data-board]' ? board : null });
  try {
    initScoreboardFilters();
    expect(rows.filter((r) => !r.hidden).map((r) => r.rank.textContent)).toEqual(['1', '2', '3', '3']);
  } finally {
    vi.unstubAllGlobals();
  }
});
