// Selection for the brand page's theme views. Every theme and word lists the
// sends that carry it (data-sends: indexes into Recent sends), so pairings,
// averages and the matching emails all come from the page itself.
const SHOWN = 4;
const SVG = 'http://www.w3.org/2000/svg';

export function initBrandThemes(doc: Document = document): void {
  const root = doc.querySelector<HTMLElement>('[data-themes]');
  if (!root) return;
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const all = <T extends Element = HTMLElement>(s: string) => [...root.querySelectorAll<T>(s)];
  const picks = all<HTMLButtonElement>('[data-pick]');
  const leaves = all<HTMLButtonElement>('.leaf');
  const tabs = all<HTMLButtonElement>('[data-view]');
  const recent = [...doc.querySelectorAll<HTMLElement>('[data-send]')];
  const total = Number(root.dataset.total);
  const sendsOf = (el: HTMLElement) => (el.dataset.sends ?? '').split(' ').filter(Boolean).map(Number);
  const mean = (sends: number[]) => (sends.reduce((sum, i) => sum + Number(recent[i]?.dataset.score), 0) / sends.length).toFixed(1);
  let picked: string | undefined;

  function drawPairs(from: HTMLElement | undefined, sends: Set<number>): void {
    const g = $<SVGGElement>('[data-pairs]');
    g.replaceChildren();
    for (const leaf of leaves) {
      const own = sendsOf(leaf);
      const shared = own.filter((i) => sends.has(i)).length;
      const count = leaf.querySelector('[data-count]')!;
      const self = leaf === from;
      leaf.classList.toggle('is-off', sends.size > 0 && !shared);
      count.textContent = sends.size && !self ? `${shared} of ${own.length}` : String(own.length);
      if (!from || self || !shared) continue;
      const [x1, y1, x2, y2] = [from.dataset.x, from.dataset.y, leaf.dataset.x, leaf.dataset.y].map(Number) as [number, number, number, number];
      const path = doc.createElementNS(SVG, 'path');
      // Same side: bow toward the middle. Across: run straight through it.
      const [c1, c2] = x1 === x2 ? [x1 + (x1 < 50 ? 14 : -14), x2 + (x2 < 50 ? 14 : -14)] : [50, 50];
      path.setAttribute('d', `M${x1} ${y1}C${c1} ${y1} ${c2} ${y2} ${x2} ${y2}`);
      path.setAttribute('style', `stroke-width: ${(1 + (7 * shared) / sends.size).toFixed(1)}px`);
      g.append(path);
    }
  }

  function list(sends: number[], limit: number): void {
    $('[data-picked-list]').replaceChildren(
      ...sends.slice(0, limit).flatMap((i) => {
        const row = recent[i];
        if (!row) return [];
        const li = doc.createElement('li');
        li.append(...[...row.children].map((c) => c.cloneNode(true)));
        return [li];
      }),
    );
    const more = $<HTMLButtonElement>('[data-more]');
    more.hidden = sends.length <= limit;
    more.textContent = `Show all ${sends.length}`;
    more.onclick = () => {
      list(sends, sends.length);
      $<HTMLAnchorElement>(`[data-picked-list] li:nth-child(${limit + 1}) a`)?.focus();
    };
  }

  function select(button: HTMLButtonElement | undefined): void {
    picked = button?.dataset.pick;
    const sends = button ? sendsOf(button) : [];
    for (const p of picks) p.setAttribute('aria-pressed', String(p.dataset.pick === picked));
    drawPairs(leaves.find((l) => l.dataset.pick === picked), new Set(sends));
    $('[data-picked]').hidden = !button;
    if (!button) return;
    const name = button.hasAttribute('data-word') ? `\u201C${picked}\u201D` : picked;
    $('[data-picked-title]').textContent = `${name}: ${sends.length} of ${total} sends`;
    const notes: string[] = [];
    if (button.dataset.peer) {
      notes.push(`${Math.round((sends.length / total) * 100)}% of sends here, ${button.dataset.peer} across the rest of ${root!.dataset.category}.`);
    }
    if (sends.length >= 3) notes.push(`These average ${mean(sends)} out of 40; all of its sends average ${mean(recent.map((_, i) => i))}.`);
    $('[data-picked-note]').textContent = notes.join(' ');
    list(sends, SHOWN);
  }

  function show(view: string): void {
    for (const t of tabs) t.setAttribute('aria-pressed', String(t.dataset.view === view));
    for (const p of all('[data-panel]')) p.hidden = p.dataset.panel !== view;
    // On a phone the calendar scrolls sideways: open it on the latest days.
    const cal = $('.cal-scroll');
    cal.scrollLeft = cal.scrollWidth;
  }

  for (const p of picks) p.addEventListener('click', () => select(p.dataset.pick === picked ? undefined : p));
  for (const t of tabs) t.addEventListener('click', () => show(t.dataset.view!));
  $('[data-clear]').addEventListener('click', () => {
    const last = picks.find((p) => p.dataset.pick === picked && p.offsetParent !== null);
    select(undefined);
    last?.focus();
  });
  $('[data-views]').hidden = false;
  for (const el of all('[data-js]')) el.hidden = false;
  show('map');
}
