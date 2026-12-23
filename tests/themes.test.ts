import { describe, expect, it } from 'vitest';
import { THEME_RULES } from '../src/config/themes';
import { copyText, copyWords, deepestDiscount, emailThemes, themeView } from '../src/lib/themes';
import { dims, makeEmail } from './helpers';

const mail = (subject: string, preheader = '', brand = 'Acme', brand_slug = 'acme') =>
  makeEmail({ subject, preheader, brand, brand_slug, dimensions: dims(3) });
const labels = (...a: Parameters<typeof mail>) => emailThemes(mail(...a)).map((t) => t.label);

describe('deepestDiscount', () => {
  it.each([
    ['up to 40% off select diamond gifts', 40],
    ['20%-30% off storewide', 30],
    ['20-30% storewide', 30],
    ['save 25% on watches | up to 50% off select gifts', 50],
    ['one last 50%-off everything haul', 50],
  ])('%s', (text, n) => expect(deepestDiscount(text)).toBe(n));
  it.each(['100% cotton', 'pay over 5 months, 0% interest', 'up to 25% back in credit', 'mortgage rates near 7%'])(
    '%s is not a discount', (text) => expect(deepestDiscount(text)).toBeUndefined());
});

describe('emailThemes', () => {
  it('reads a real subject and preheader', () => {
    expect(labels('30% Off* Select Personalized Styles | Get it by Dec. 25', 'Up to 30% off** Engagement & Wedding Rings', 'JARED Jewelers')).toEqual(
      ['Percent off', 'Christmas', 'Weddings', 'Delivery cutoff', 'Personalized items', 'Rings']);
  });
  it('ignores the brand name, nav menus and browser lines', () => {
    expect(labels('Bed Bath & Beyond is here', '', 'Bed Bath & Beyond')).toEqual([]);
    expect(labels('Winter layers', 'Men Women Kids Sale')).toEqual([]);
    expect(labels('Hello', 'If this e-mail is not displayed properly, click here. Shop Rings')).toEqual([]);
  });
  it('tells a gift from a gift card and a free gift', () => {
    expect(labels('Gifts for everyone')).toEqual(['Gifting']);
    expect(labels('Gift cards, ready to go')).toEqual(['Gift cards']);
    expect(labels('A free 5pc gift')).toEqual(['Free gift']);
  });
  it('has unique labels and stateless patterns', () => {
    expect(new Set(THEME_RULES.map((r) => r.label)).size).toBe(THEME_RULES.length);
    expect(THEME_RULES.filter((r) => /[gy]/.test(r.pattern.flags))).toEqual([]);
  });
});

describe('copyWords', () => {
  it('keeps topic words and phrases, not filler or the brand', () => {
    const w = copyWords(copyText(mail('Jared: Shop Le Vian Diamond Rings today', '', 'JARED Jewelers')), 'JARED Jewelers');
    expect(w).toContain('le vian');
    expect(w).toContain('diamond rings');
    expect([...w]).not.toEqual(expect.arrayContaining(['jared']));
    expect(w.has('today')).toBe(false);
  });
});

describe('themeView', () => {
  const mine = [...Array(4)].map(() => mail('Diamond rings, 20% off')).concat(mail('Diamond ring care'));
  const peers = ['b', 'c', 'd'].map((s) => mail('Sweaters, 20% off', '', s, s));
  it('counts, compares with peers and finds the standout', () => {
    const v = themeView(mine, peers);
    expect(v.themes.find((t) => t.label === 'Diamonds')).toMatchObject({ sends: [0, 1, 2, 3, 4], peerShare: 0 });
    expect(v.standout?.label).toBe('Diamonds');
    expect(v.depth).toEqual([20, 20, 20, 20, undefined]);
    expect(v.groups.map((g) => g.group)).toEqual(['offer', 'product']);
  });
  it('makes no comparison without three peer brands', () => {
    const v = themeView(mine, peers.slice(0, 2));
    expect(v.standout).toBeUndefined();
    expect(v.themes[0]!.peerShare).toBeUndefined();
    expect(v.words.some((w) => w.distinctive)).toBe(false);
  });
  it('draws no map under five sends, but still lists themes', () => {
    const v = themeView(mine.slice(0, 4), peers);
    expect(v.groups).toEqual([]);
    expect(v.themes.length).toBeGreaterThan(0);
  });
});
