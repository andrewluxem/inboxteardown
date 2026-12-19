// Share images for the Pile page: the same dark card as the OG images, in
// social sizes. Every image is rebuilt from the boards on each deploy, so the
// "yesterday" card is new every morning, and each one names the page it came
// from so a repost leads back to it.
import { SITE_HOST } from '../config/site';
import { formatLong, formatShort } from './dates';
import { C, el, loadFonts, ogEngines, type Node } from './og';
import type { VolumeStats } from './volume';

export const SHARE_SIZES = {
  /** Instagram and LinkedIn feed, 4:5. */
  portrait: { width: 1080, height: 1350, label: 'Portrait 1080 × 1350 (Instagram, LinkedIn)' },
  /** X, Bluesky, LinkedIn link-free posts, 16:9. */
  landscape: { width: 1200, height: 675, label: 'Landscape 1200 × 675 (X, Bluesky, LinkedIn)' },
  /** Link preview. */
  og: { width: 1200, height: 630, label: 'Link preview 1200 × 630' },
} as const;
export type ShareSize = keyof typeof SHARE_SIZES;

export const SHARE_CARDS = {
  month: 'Last 30 days, as a list',
  yesterday: 'Yesterday in our inbox',
  total: 'The running total',
  senders: 'Who sends the most',
  daily: 'Every day, charted',
  'every-day': 'The every-day club',
} as const;
export type ShareCard = keyof typeof SHARE_CARDS;

export const PILE_PATH = '/pile/';
export const sharePath = (card: ShareCard, size: Exclude<ShareSize, 'og'>) => `/share/pile/${card}-${size}.png`;

const count = (n: number) => n.toLocaleString('en-US');
const mono = { fontFamily: 'IBM Plex Mono', textTransform: 'uppercase', letterSpacing: 2 } as const;
const display = { fontFamily: 'Archivo Narrow', fontWeight: 700, textTransform: 'uppercase', lineHeight: 0.92 } as const;

interface Frame {
  width: number;
  height: number;
  /** Scale for type and spacing; 1 at 1200 wide. */
  k: number;
  tall: boolean;
}

function frame(size: ShareSize): Frame {
  const { width, height } = SHARE_SIZES[size];
  return { width, height, k: width / 1200, tall: height > width };
}

function shell(f: Frame, eyebrow: string, body: Node[], footStat: string): Node {
  const s = (n: number) => Math.round(n * f.k * (f.tall ? 1.12 : 1));
  const pad = f.tall ? `${s(72)}px ${s(64)}px ${s(60)}px` : `${s(48)}px ${s(64)}px ${s(40)}px`;
  return el('div', { width: f.width, height: f.height, display: 'flex', flexDirection: 'column', backgroundColor: C.ink, padding: pad }, [
    el('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }, [
      el('div', { display: 'flex', ...display, fontSize: s(34), color: C.onDark, letterSpacing: 1 }, [
        el('span', {}, 'INBOX'),
        el('span', { color: C.accentOnDark }, '/'),
        el('span', {}, 'TEARDOWN'),
      ]),
      el('div', { ...mono, fontWeight: 500, fontSize: s(20), color: C.onDarkMuted }, eyebrow),
    ]),
    el('div', { display: 'flex', flexDirection: 'column', flexGrow: 1, justifyContent: 'center', paddingTop: s(24), paddingBottom: s(24) }, body),
    el('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: `2px solid ${C.ink2}`, paddingTop: s(20) }, [
      el('div', { ...mono, fontWeight: 600, fontSize: s(22), color: C.onDark }, footStat),
      el('div', { ...mono, fontWeight: 600, fontSize: s(22), color: C.accentOnDark, textTransform: 'none', letterSpacing: 1 }, `${SITE_HOST}${PILE_PATH}`),
    ]),
  ]);
}

/** Headline words as flex items, so the line wraps and accent words keep their color. */
function words(text: string, size: number, color = C.onDark): Node {
  return el(
    'div',
    { display: 'flex', flexWrap: 'wrap', ...display, fontSize: size, color },
    text.split(/\s+/).map((w) => el('span', { marginRight: Math.round(size * 0.22) }, w)),
  );
}

function bigNumber(f: Frame, value: string, caption: string): Node[] {
  const s = (n: number) => Math.round(n * f.k);
  return [
    el('div', { display: 'flex', ...display, fontSize: s(f.tall ? 340 : 260), color: C.accentOnDark, lineHeight: 0.85, letterSpacing: -2 }, value),
    el('div', { display: 'flex', marginTop: s(f.tall ? 36 : 18) }, [words(caption, s(f.tall ? 84 : 62))]),
  ];
}

/** Horizontal bars, one per row, longest first. */
function barList(f: Frame, rows: { name: string; value: number; note?: string }[]): Node {
  const s = (n: number) => Math.round(n * f.k);
  const max = Math.max(...rows.map((r) => r.value));
  const rowH = f.tall ? s(70) : s(40);
  const font = f.tall ? s(34) : s(24);
  const nameW = f.tall ? s(440) : s(350);
  const barMax = f.width - nameW - s(64) * 2 - s(130);
  return el(
    'div',
    { display: 'flex', flexDirection: 'column' },
    rows.map((r) =>
      el('div', { display: 'flex', alignItems: 'center', height: rowH, marginBottom: s(f.tall ? 14 : 6) }, [
        el('div', { display: 'flex', width: nameW, paddingRight: s(16), ...display, fontSize: Math.round(font * 1.25), color: C.onDark, letterSpacing: 0.5 }, r.name),
        el('div', { display: 'flex', width: Math.max(6, Math.round((barMax * r.value) / max)), height: Math.round(rowH * 0.62), backgroundColor: C.accentOnDark }),
        el('div', { display: 'flex', ...mono, fontWeight: 600, fontSize: font, color: C.onDark, marginLeft: s(14) }, count(r.value)),
      ]),
    ),
  );
}

function dailyChart(f: Frame, v: VolumeStats): Node {
  const s = (n: number) => Math.round(n * f.k);
  const chartW = f.width - s(64) * 2;
  const chartH = f.tall ? s(640) : s(250);
  const gap = Math.max(2, s(4));
  const barW = Math.max(3, Math.floor((chartW - gap * (v.days.length - 1)) / v.days.length));
  const max = v.peakDay.sends!;
  const peakIdx = v.days.indexOf(v.peakDay);
  const labelLeft = Math.min(Math.max(0, peakIdx * (barW + gap) - s(260)), chartW - s(420));
  return el('div', { display: 'flex', flexDirection: 'column' }, [
    el('div', { display: 'flex', position: 'relative', height: s(f.tall ? 110 : 50) }, [
      el('div', { display: 'flex', position: 'absolute', left: labelLeft, bottom: s(10), ...mono, fontWeight: 600, fontSize: s(f.tall ? 30 : 22), color: C.onDark, letterSpacing: 0 },
        `${count(max)} on ${v.peakDay.label ?? formatShort(v.peakDay.date)}`),
    ]),
    el(
      'div',
      { display: 'flex', alignItems: 'flex-end', height: chartH, borderBottom: `2px solid ${C.onDarkMuted}` },
      v.days.map((d, i) =>
        el('div', {
          display: 'flex',
          width: barW,
          marginRight: i === v.days.length - 1 ? 0 : gap,
          height: d.sends === null ? s(3) : Math.max(2, Math.round((chartH * d.sends) / max)),
          backgroundColor: d.sends === null ? C.ink2 : d === v.peakDay || d.label ? C.accentOnDark : C.onDarkMuted,
        }),
      ),
    ),
    el('div', { display: 'flex', justifyContent: 'space-between', marginTop: s(12), ...mono, fontWeight: 500, fontSize: s(f.tall ? 24 : 18), color: C.onDarkMuted }, [
      el('span', {}, formatShort(v.first)),
      el('span', {}, formatShort(v.last)),
    ]),
  ]);
}

export function shareTree(card: ShareCard, size: ShareSize, v: VolumeStats): Node {
  const f = frame(size);
  const s = (n: number) => Math.round(n * f.k);
  const since = formatShort(v.first);
  switch (card) {
    case 'month':
      return monthCard(f, v);
    case 'yesterday': {
      const top = v.latest.top[0]!;
      const body = bigNumber(f, count(v.latest.sends!), `marketing emails hit our inbox ${v.latest.label ? `on ${v.latest.label}` : 'yesterday'}`);
      if (f.tall) {
        body.push(el('div', { display: 'flex', marginTop: s(56) }, [barList(f, v.latest.top.slice(0, 4).map((b) => ({ name: b.name, value: b.sends })))]));
      }
      return shell(f, formatLong(v.latest.date), body, `${v.latest.brands} brands · most from ${top.name} (${top.sends})`);
    }
    case 'total':
      return shell(f, `Since ${since}`, bigNumber(f, count(v.emails), `marketing emails from ${v.brands} brands`),
        `Peak: ${count(v.peakDay.sends!)} on ${v.peakDay.label ?? formatShort(v.peakDay.date)}`);
    case 'senders': {
      const n = f.tall ? 10 : 7;
      return shell(f, `Since ${since}`, [
        words('Who emails the most', s(f.tall ? 96 : 64)),
        el('div', { display: 'flex', marginTop: s(f.tall ? 40 : 20) }, [barList(f, v.leaderboard.slice(0, n).map((b) => ({ name: b.name, value: b.sends })))]),
      ], `Emails to our inbox since ${since}`);
    }
    case 'daily':
      return shell(f, `${since} to ${formatShort(v.last)}`, [
        words(`${count(v.emails)} emails, day by day`, s(f.tall ? 96 : 54)),
        el('div', { display: 'flex', marginTop: s(f.tall ? 40 : 12) }, [dailyChart(f, v)]),
      ], `${count(Math.round(v.recentPerDay))} a day this week`);
    case 'every-day': {
      const n = f.tall ? 9 : 5;
      return shell(f, `Since ${since}`, [
        words(`${v.everyDay.length} brands emailed every single day`, s(f.tall ? 96 : 62)),
        el('div', { display: 'flex', marginTop: s(f.tall ? 40 : 20) }, [
          barList(f, [...v.everyDay].sort((a, b) => b.sends - a.sends).slice(0, n).map((b) => ({ name: b.name, value: b.sends }))),
        ]),
      ], `Not one day off · bars: total emails`);
    }
  }
}

/** "how many emails brands sent us in the last 30 days:" then "brand - n" lines, for pasting as a text post. */
export function monthListText(v: VolumeStats, n = 20): string {
  const lines = v.month.rows.slice(0, n).map((r) => `${r.name.toLowerCase()} - ${r.sends}`);
  return [`how many emails brands sent us in the last 30 days:`, '', ...lines, '', `(${formatShort(v.month.start)} to ${formatShort(v.month.end)}, counted daily at ${SITE_HOST}${PILE_PATH})`].join('\n');
}

/** A plain text-post look: sans type, lowercase list, almost no chrome. */
function monthCard(f: Frame, v: VolumeStats): Node {
  const s = (n: number) => Math.round(n * f.k);
  const cols = f.tall ? 1 : 2;
  const perCol = f.tall ? 16 : 8;
  const rows = v.month.rows.slice(0, cols * perCol);
  const font = f.tall ? s(48) : s(31);
  const sans = { fontFamily: 'IBM Plex Sans', fontWeight: 400, fontSize: font, color: C.onDark, lineHeight: 1.18 };
  const column = (part: typeof rows) =>
    el('div', { display: 'flex', flexDirection: 'column', width: cols === 1 ? '100%' : '50%' }, part.map((r) =>
      el('div', { display: 'flex', marginBottom: s(f.tall ? 10 : 8) }, [
        el('span', {}, `${r.name.toLowerCase()} - `),
        el('span', { fontWeight: 600, color: C.accentOnDark, marginLeft: s(8) }, String(r.sends)),
      ])));
  const pad = f.tall ? `${s(76)}px ${s(64)}px ${s(56)}px` : `${s(48)}px ${s(64)}px ${s(36)}px`;
  return el('div', { width: f.width, height: f.height, display: 'flex', flexDirection: 'column', backgroundColor: '#101010', padding: pad, ...sans }, [
    el('div', { display: 'flex', fontSize: Math.round(font * 1.04), marginBottom: s(f.tall ? 30 : 22) }, 'how many emails brands sent us in the last 30 days:'),
    el('div', { display: 'flex', flexGrow: 1 }, cols === 1 ? [column(rows)] : [column(rows.slice(0, perCol)), column(rows.slice(perCol))]),
    el('div', { display: 'flex', justifyContent: 'space-between', fontFamily: 'IBM Plex Mono', fontWeight: 500, fontSize: s(f.tall ? 24 : 20), color: C.onDarkMuted }, [
      el('span', {}, `${formatShort(v.month.start)} to ${formatShort(v.month.end)} · ${v.month.rows.length} brands`),
      el('span', { color: C.onDark }, `${SITE_HOST}${PILE_PATH}`),
    ]),
  ]);
}

export async function renderSharePng(card: ShareCard, size: ShareSize, v: VolumeStats): Promise<Uint8Array> {
  const { width, height } = SHARE_SIZES[size];
  const { satori, Resvg } = ogEngines();
  const svg = await satori(shareTree(card, size, v) as unknown as Parameters<typeof satori>[0], { width, height, fonts: loadFonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng();
}
