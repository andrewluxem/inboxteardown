// What a send is about, from its subject and preheader, and the brand-page
// views built from it: the theme map, the 30-day calendar and the word list.
// Everything is derived at build time; nothing here touches a score.
import { PERCENT_OFF, THEME_GROUPS, THEME_GROUP_KEYS, THEME_RULES, type ThemeGroup } from '../config/themes';
import type { Email } from './schemas';

type Copy = Pick<Email, 'subject' | 'preheader' | 'brand'>;

/**
 * Text that lands in the preheader but says nothing about the send: "view in
 * browser" lines, and the nav menu or footer some brands' emails run into it.
 * Left in, a menu reading "Men Women Kids Sale" would tag every send as kids.
 */
const BOILERPLATE = /\b(?:is this e-?mail|if this e-?mail|this e-?mail is|having trouble|e-?mail not) .*$|\bmen women kids sale\b|\bshop now new in best sellers\b.*$|\btop (?:deals gift guide|picks for you)\b.*$|\bbrowser view plan a cruise\b.*$|\bsample, shop & discover more at your local store\b\.?|\bview (?:this |it )?(?:e-?mail )?(?:in|on|with) (?:a |your |the )?(?:web )?browser\b/g;

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[*^†‡§™®©]/g, '')
    .replace(/[\u200B-\u200F\u034F\u00AD\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Subject and preheader as one matchable line, without the brand's own name. */
export function copyText(e: Copy): string {
  const name = normalize(e.brand);
  const own = new RegExp(`(?<![a-z0-9])${escape(name)}(?:'s)?(?![a-z0-9])`, 'g');
  const clean = (s: string) => normalize(s).replace(BOILERPLATE, ' ').replace(own, ' ').replace(/ +/g, ' ').trim();
  return [clean(e.subject), clean(e.preheader)].filter(Boolean).join(' | ');
}

/**
 * The deepest percent-off the copy names, or undefined. "20-30% off" is 30.
 * A bare percentage ("100% cotton", "5% back", "0% APR") is not a discount.
 */
export function deepestDiscount(text: string): number | undefined {
  const found: number[] = [];
  for (const m of text.matchAll(/(\d{1,3})\s?%[\s-]?(off\b|(?:site|store)[ -]?wide\b|savings\b|discount\b)?/g)) {
    const n = Number(m[1]);
    const before = text.slice(Math.max(0, m.index - 24), m.index);
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 6);
    const saving = /\b(?:save|saving|savings|take)\b[^|.!]*$/.test(before) && !/^\s*(?:back|cash)/.test(after);
    if ((m[2] || saving) && n > 0 && n < 100) found.push(n);
  }
  return found.length ? Math.max(...found) : undefined;
}

export interface Theme {
  label: string;
  group: ThemeGroup;
}

/** The themes one send carries. */
export function emailThemes(e: Copy): Theme[] {
  const text = copyText(e);
  const out: Theme[] = deepestDiscount(text) !== undefined ? [{ label: PERCENT_OFF, group: 'offer' }] : [];
  for (const r of THEME_RULES) if (r.pattern.test(text)) out.push({ label: r.label, group: r.group });
  return out;
}

/** Shares below this many sends are noise, so no map or comparison is drawn. */
export const MIN_SENDS_FOR_MAP = 5;
const MIN_PEER_BRANDS = 3;
const MAP_PER_GROUP = 6;
const CALENDAR_ROWS = 10;
const CLOUD_WORDS = 32;

export interface ThemeStat extends Theme {
  /** Indexes into the brand's sends, newest first. */
  sends: number[];
  /** Share of the category's other sends that carry it; absent with too few peers. */
  peerShare?: number;
}

export interface WordStat {
  word: string;
  sends: number[];
  /** At least twice as common here as in the category's other sends. */
  distinctive: boolean;
}

export interface ThemeView {
  /** Every theme found, most sends first. */
  themes: ThemeStat[];
  /** The map's branches: each group's top themes. Empty with too few sends. */
  groups: { group: ThemeGroup; label: string; themes: ThemeStat[] }[];
  calendar: ThemeStat[];
  /** Deepest percent-off per send, by send index. */
  depth: (number | undefined)[];
  words: WordStat[];
  /** The theme that most sets the brand apart from its category. */
  standout?: ThemeStat;
}

const STOP = new Set(
  ("a about after all almost also am an and any are as at be because been before best but by can come day days did do does don't each else even ever every everyone everything " +
    "for from get gets getting go going gone good got grab great had has have he hello her here here's hey hi him his how i i'm if in including inside into is isn't it it's its just keep last left let let's like ll " +
    "look love made make makes many may me men miss more most much must my need never new next no not now of off on once one only open or orders order our out over own perfect plus ready really right s save savings see select " +
    "she shop shopping so some something soon start starts starting still such t take than that that's the their them then there there's these they they'll they're this those through time to today tomorrow tonight too top " +
    "two under until up us use very via want was way we we're we've week well were what what's when where which while who why will with women won't xoxo year yes yet you you'll you're your yours " +
    "ends end add added big bigger biggest check click deal deals find final hours lot price prices sale sales shipping style styles item items today's within without " +
    "already away back better chance dec december doesn't during enjoy entire event exclusions extended extra fast few first free friend gift gifts gifting give giving gotta happens happening hurry included know less list little live " +
    "might nearly november online pst purchase score season sets spend spent stock stop store stores storewide sitewide thing things tick tock till use view waiting wrap yourself").split(' '),
);

/** Words and two-word phrases in one send, each once. */
export function copyWords(text: string, brand = ''): Set<string> {
  // "JARED Jewelers" also writes "Jared": the brand's own words aren't topics.
  const own = new Set(normalize(brand).split(/[^a-z0-9']+/));
  const out = new Set<string>();
  for (const part of text.split(/[|.!?:;,()+&\u2022/]|\s-\s|-(?=\s)/)) {
    const tokens = part.split(/\s+/).map((w) => w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '').replace(/'s$/, ''));
    const ok = tokens.map((w) => /^[a-z][a-z'-]+$/.test(w) && !STOP.has(w) && !own.has(w));
    tokens.forEach((w, i) => {
      if (ok[i] && w.length > 2) out.add(w);
      if (ok[i] && ok[i + 1]) out.add(`${w} ${tokens[i + 1]}`);
    });
  }
  return out;
}

interface Read { themes: Theme[]; words: Set<string>; depth: number | undefined }
const cache = new WeakMap<Copy, Read>();
/** Each email is read once per build, though every peer brand's page needs it. */
function read(e: Copy): Read {
  let r = cache.get(e);
  if (!r) {
    const text = copyText(e);
    cache.set(e, (r = { themes: emailThemes(e), words: copyWords(text, e.brand), depth: deepestDiscount(text) }));
  }
  return r;
}

const bySize = <T extends { sends: number[] }>(name: (t: T) => string) => (a: T, b: T) =>
  b.sends.length - a.sends.length || name(a).localeCompare(name(b));

/**
 * One brand's theme views. `sends` is the brand's window, newest first (the
 * order the page lists them); `peers` is the same window's sends from the
 * category's other brands.
 */
export function themeView(sends: Email[], peers: Email[]): ThemeView {
  const reads = sends.map(read);
  const peerReads = new Set(peers.map((e) => e.brand_slug)).size >= MIN_PEER_BRANDS ? peers.map(read) : undefined;
  const share = (has: (r: Read) => boolean) => (peerReads ? peerReads.filter(has).length / peerReads.length : undefined);

  const found = new Map<string, ThemeStat>();
  reads.forEach((r, i) => {
    for (const t of r.themes) {
      const stat = found.get(t.label) ?? { ...t, sends: [] };
      stat.sends.push(i);
      found.set(t.label, stat);
    }
  });
  const themes = [...found.values()].sort(bySize((t) => t.label));
  for (const t of themes) t.peerShare = share((r) => r.themes.some((x) => x.label === t.label));
  const depth = reads.map((r) => r.depth);
  if (sends.length < MIN_SENDS_FOR_MAP) return { themes, groups: [], calendar: [], depth, words: [] };

  // With plenty of sends, a theme seen once is a one-off, not a habit.
  const min = sends.length >= 15 ? 2 : 1;
  const groups = THEME_GROUP_KEYS.map((group) => ({
    group,
    label: THEME_GROUPS[group],
    themes: themes.filter((t) => t.group === group && t.sends.length >= min).slice(0, MAP_PER_GROUP),
  })).filter((g) => g.themes.length);

  const counts = new Map<string, number[]>();
  reads.forEach((r, i) => r.words.forEach((w) => counts.set(w, [...(counts.get(w) ?? []), i])));
  // "ring" and "rings" are one word, under whichever form is used more.
  for (const [word, s] of [...counts]) {
    const plural = counts.get(`${word}s`);
    if (!plural) continue;
    const [keep, drop] = plural.length >= s.length ? [`${word}s`, word] : [word, `${word}s`];
    counts.set(keep, [...new Set([...plural, ...s])].sort((a, b) => a - b));
    counts.delete(drop);
  }
  const repeated = [...counts].filter(([, s]) => s.length >= 2).map(([word, s]) => ({ word, sends: s }));
  // "le" and "vian" add nothing beside "le vian": drop a word mostly used inside a listed phrase.
  const phrases = repeated.filter((w) => w.word.includes(' '));
  const words = repeated
    .filter((w) => w.word.includes(' ') || !phrases.some((p) => p.word.split(' ').includes(w.word) && p.sends.length >= w.sends.length * 0.7))
    .sort(bySize((w) => w.word))
    .slice(0, CLOUD_WORDS)
    .map((w) => {
      const peer = share((r) => r.words.has(w.word) || r.words.has(`${w.word}s`) || r.words.has(w.word.replace(/s$/, '')));
      return { ...w, distinctive: peer !== undefined && w.sends.length >= 3 && w.sends.length / sends.length >= 2 * peer };
    })
    .sort((a, b) => a.word.localeCompare(b.word));

  const lead = (t: ThemeStat) => t.sends.length / sends.length - (t.peerShare ?? 0);
  const standout = peerReads && themes.filter((t) => t.sends.length >= 3).sort((a, b) => lead(b) - lead(a))[0];
  return {
    themes, groups, calendar: themes.filter((t) => t.sends.length >= min).slice(0, CALENDAR_ROWS), depth, words,
    standout: standout && lead(standout) > 0.1 ? standout : undefined,
  };
}
