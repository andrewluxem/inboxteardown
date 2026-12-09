#!/usr/bin/env node
/**
 * Render an Inbox Teardown social carousel episode to 1080x1350 PNGs
 * plus a 4-column contact-sheet.png using Playwright Chromium.
 *
 * Usage:
 *   node social/templates/render.mjs social/episodes/<slug>/episode.json
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STYLES_URL = pathToFileURL(path.join(__dirname, 'styles.css')).href;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

let SHOT_CACHE_DIR = null;

function resolveImageSrc(src, episodeDir) {
  if (!src) return '';
  if (src.startsWith('https://')) {
    const u = new URL(src);
    if (!u.hostname.endsWith('.public.blob.vercel-storage.com')) {
      throw new Error(`Refusing non-Blob remote screenshot host: ${u.hostname}`);
    }
    if (SHOT_CACHE_DIR) {
      const localPath = path.join(SHOT_CACHE_DIR, path.basename(u.pathname));
      return pathToFileURL(localPath).href;
    }
    return src;
  }
  const abs = path.isAbsolute(src) ? src : path.resolve(episodeDir, src);
  return pathToFileURL(abs).href;
}

function renderPips(score, max = 5, accent = false) {
  const cls = accent ? 'pips pips--accent' : 'pips';
  const items = [];
  for (let i = 1; i <= max; i++) {
    items.push(`<span class="${i <= score ? 'on' : ''}"></span>`);
  }
  return `<span class="${cls}" aria-label="${score} of ${max}">${items.join('')}</span>`;
}

function renderAnnotations(annotations = []) {
  return annotations.map((a) => {
    const boxCls = a.light ? 'annot-box annot-box--light' : 'annot-box';
    const tagPos = [
      a.tagSide === 'right' ? 'annot-tag--right' : '',
      a.tagVertical === 'bottom' ? 'annot-tag--bottom' : '',
    ].filter(Boolean).join(' ');
    const style = `top:${a.top}%;left:${a.left}%;width:${a.width}%;height:${a.height}%;`;
    return `<div class="${boxCls}" style="${style}">`
      + (a.label ? `<span class="annot-tag ${tagPos}">${esc(a.label)}</span>` : '')
      + `</div>`;
  }).join('');
}

function renderSpecimen(spec, episodeDir) {
  const imgUrl = resolveImageSrc(spec.src, episodeDir);
  // cropTopPct shifts the natural image vertically relative to the rendered width.
  // If cropTopPx and sourceWidth are supplied, we compute exact percentage of image width
  // and shift via margin-top: -(cropTopPx / sourceWidth * 100)%.
  let imgStyle = '';
  if (typeof spec.cropTopPx === 'number' && typeof spec.sourceWidth === 'number') {
    const shiftPct = (spec.cropTopPx / spec.sourceWidth) * 100;
    imgStyle = `margin-top:-${shiftPct.toFixed(3)}%;`;
  } else if (typeof spec.cropTopPct === 'number') {
    imgStyle = `margin-top:-${spec.cropTopPct}%;`;
  }
  const vpStyle = spec.viewportHeight ? `height:${spec.viewportHeight}px;flex:none;` : '';
  return `
    <div class="specimen">
      <div class="specimen-bar">
        <span>${esc(spec.barLeft || '')}</span>
        <span>${esc(spec.barRight || '')}</span>
      </div>
      <div class="specimen-viewport" style="${vpStyle}">
        <img class="specimen-img" src="${esc(imgUrl)}" style="${imgStyle}" alt="${esc(spec.alt || '')}">
        ${renderAnnotations(spec.annotations)}
      </div>
    </div>
  `;
}

function renderChromeTop(ep, idx, total, slide) {
  const center = ep.series_sublabel
    ? `${ep.series_label} / ${ep.series_sublabel}`
    : (ep.episode_number != null
      ? `${ep.series_label} / NO. ${pad2(ep.episode_number)}`
      : ep.series_label);
  const right = slide?.counterText || `${pad2(idx)} / ${pad2(total)}`;
  return `
    <header class="chrome-top">
      <span class="brand-mark">INBOX<span class="slash">/</span>TEARDOWN</span>
      <span>${esc(center)}</span>
      <span>${esc(right)}</span>
    </header>
  `;
}

function renderChromeBottom(ep, slide) {
  const left = slide.footerLeft || ep.footer_left || '@INBOXTEARDOWN · INBOXTEARDOWN.COM';
  const right = slide.footerRight || ep.footer_right || 'RUBRIC V1.0 · PRE-CALIBRATION';
  return `
    <footer class="chrome-bottom">
      <span>${esc(left)}</span>
      <span>${esc(right)}</span>
    </footer>
  `;
}

function renderCover(slide, ep, episodeDir) {
  const statsHtml = (slide.stats || []).map((st) => `
    <div class="cover-stat">
      <div class="cover-stat-val">${esc(st.value)}${st.suffix ? `<small>${esc(st.suffix)}</small>` : ''}</div>
      <div class="cover-stat-label">${esc(st.label)}</div>
    </div>
  `).join('');

  const headlineHtml = (slide.headlineParts || []).map((p) => (
    p.accent ? `<span class="accent-word">${esc(p.text)}</span>` : esc(p.text)
  )).join('');

  return `
    <main class="slide-body cover-body">
      <div>
        <div class="cover-kicker">
          <span class="eyebrow eyebrow--accent">${esc(slide.kicker)}</span>
          ${slide.badge ? `<span class="badge badge--dark-solid">${esc(slide.badge)}</span>` : ''}
        </div>
        <h1 class="display cover-title">${headlineHtml || esc(slide.headline)}</h1>
        <p class="cover-dek">${esc(slide.dek)}</p>
      </div>
      <div class="cover-lower">
        <div class="cover-metrics">
          <div class="cover-stat-row">${statsHtml}</div>
          <div class="cover-rubric-note">${esc(slide.rubricNote || 'Rubric v1.0 (pre-calibration). All claims trace to published nightly scoreboards.')}</div>
        </div>
        <div class="cover-preview">
          ${slide.specimen ? renderSpecimen(slide.specimen, episodeDir) : ''}
        </div>
      </div>
    </main>
  `;
}

function renderScorecard(slide) {
  const kpisHtml = (slide.kpis || []).map((k) => `
    <div class="snap-kpi">
      <span class="snap-kpi-label">${esc(k.label)}</span>
      <span class="snap-kpi-val">${esc(k.value)}</span>
    </div>
  `).join('');

  const rowsHtml = (slide.sends || []).map((s) => `
    <tr>
      <td class="col-date">${esc(s.date)}</td>
      <td>${esc(s.subject)}</td>
      <td class="col-flag ${s.cutoff ? 'flag-yes' : 'flag-no'}">${esc(s.cutoffLabel || (s.cutoff ? 'YES' : 'NO'))}</td>
      <td class="col-score">${esc(s.score)}</td>
    </tr>
  `).join('');

  const dimsHtml = (slide.dimensions || []).map((d) => `
    <div class="dim-row">
      <span class="dim-name">${esc(d.name)}</span>
      <span class="dim-right">
        ${renderPips(Math.round(d.score), 5, Boolean(d.highlight))}
        <span class="dim-num">${esc(d.display || `${d.score}/5`)}</span>
      </span>
    </div>
  `).join('');

  return `
    <main class="slide-body">
      <div class="snap-head">
        <div>
          <div class="eyebrow eyebrow--accent">${esc(slide.kicker)}</div>
          <h2 class="display">${esc(slide.headline)}</h2>
        </div>
        ${slide.badge ? `<span class="badge badge--${esc(slide.band || 'solid')}">${esc(slide.badge)}</span>` : ''}
      </div>
      <div class="snap-kpi-strip">${kpisHtml}</div>
      <table class="send-table">
        <thead>
          <tr>
            <th>Sent</th>
            <th>Subject line</th>
            <th>${esc(slide.flagColTitle || 'Cutoff')}</th>
            <th style="text-align:right;">Score</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="dim-panel">
        <div>
          <div class="dim-panel-title">
            <span class="eyebrow">${esc(slide.dimHeading || '8-DIMENSION PROFILE (DELIVERY SENDS)')}</span>
            <span class="eyebrow">${esc(slide.dimRange || 'SCALE 1 TO 5')}</span>
          </div>
          <div class="dim-grid">${dimsHtml}</div>
        </div>
        <div class="rubric-footnote">${esc(slide.footnote || 'Rubric v1.0, pre-calibration. Band thresholds: Strong 33-40, Solid 24-32, Weak under 24.')}</div>
      </div>
    </main>
  `;
}

function renderCalloutSingle(slide, episodeDir) {
  const paras = (slide.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join('');
  const legend = (slide.legend || []).length ? `
    <div class="callout-legend">
      ${slide.legend.map((item) => `
        <div class="legend-item">
          <span class="legend-key">${esc(item.key)}</span>
          <span class="legend-text">${esc(item.text)}</span>
        </div>
      `).join('')}
    </div>
  ` : '';

  const evidence = slide.evidence ? `
    <div class="evidence-box">
      <div class="evidence-label">${esc(slide.evidence.label)}</div>
      <div class="evidence-val">${esc(slide.evidence.value)}</div>
    </div>
  ` : '';

  return `
    <main class="slide-body">
      <div class="callout-split">
        <div class="callout-copy">
          <div>
            <div class="callout-index-row">
              <span class="callout-num">${esc(slide.index)}</span>
              <span class="callout-dim">${esc(slide.dimension)}</span>
            </div>
            <h2 class="display callout-title">${esc(slide.headline)}</h2>
            <div class="callout-paragraphs">${paras}</div>
            ${legend}
          </div>
          ${evidence}
        </div>
        <div class="callout-stage">
          ${renderSpecimen(slide.specimen, episodeDir)}
        </div>
      </div>
    </main>
  `;
}

function renderCalloutCompare(slide, episodeDir) {
  const colsHtml = (slide.columns || []).map((col) => `
    <div class="compare-col">
      <div class="compare-col-meta">
        <span class="eyebrow">${esc(col.metaLeft)}</span>
        <span class="badge badge--${esc(col.band || 'solid')}">${esc(col.badge)}</span>
      </div>
      ${renderSpecimen(col.specimen, episodeDir)}
      <div class="compare-caption">
        <strong>${esc(col.captionLead)}</strong> ${esc(col.captionBody)}
      </div>
    </div>
  `).join('');

  return `
    <main class="slide-body">
      <div class="compare-head">
        <div class="compare-head-left">
          <div class="eyebrow eyebrow--accent">${esc(slide.index)} · ${esc(slide.dimension)}</div>
          <h2 class="display">${esc(slide.headline)}</h2>
          <p class="compare-dek">${esc(slide.dek)}</p>
        </div>
      </div>
      <div class="compare-grid">${colsHtml}</div>
    </main>
  `;
}

function renderLedger(slide) {
  const renderCol = (col, isFix) => `
    <div class="ledger-col ${isFix ? 'ledger-col--fix' : ''}">
      <div class="ledger-col-title">${esc(col.title)}</div>
      ${(col.items || []).map((it) => `
        <div class="ledger-item">
          <div class="ledger-item-head">${esc(it.tag)}</div>
          <div class="ledger-item-title">${esc(it.title)}</div>
          <div class="ledger-item-body">${esc(it.body)}</div>
        </div>
      `).join('')}
    </div>
  `;

  return `
    <main class="slide-body">
      <div class="ledger-head">
        <div class="eyebrow eyebrow--accent">${esc(slide.kicker)}</div>
        <h2 class="display">${esc(slide.headline)}</h2>
        ${slide.dek ? `<p class="ledger-dek">${esc(slide.dek)}</p>` : ''}
      </div>
      <div class="ledger-cols">
        ${renderCol(slide.left, false)}
        ${renderCol(slide.right, true)}
      </div>
      ${slide.footerNote ? `<div class="ledger-footer-note">${esc(slide.footerNote)}</div>` : ''}
    </main>
  `;
}

function renderBaseline(slide) {
  const cells = (slide.cells || []).map((c) => `
    <div class="baseline-cell">
      <div class="baseline-val">${esc(c.value)}</div>
      <div class="baseline-label">${esc(c.label)}</div>
      <div class="baseline-note">${esc(c.note)}</div>
    </div>
  `).join('');

  return `
    <main class="slide-body">
      <div class="ledger-head">
        <div class="eyebrow eyebrow--accent">${esc(slide.kicker)}</div>
        <h2 class="display">${esc(slide.headline)}</h2>
        ${slide.dek ? `<p class="ledger-dek">${esc(slide.dek)}</p>` : ''}
      </div>
      <div class="baseline-grid">${cells}</div>
      ${slide.footerNote ? `<div class="ledger-footer-note">${esc(slide.footerNote)}</div>` : ''}
    </main>
  `;
}

function renderClosing(slide) {
  const tableHtml = (slide.summaryRows || []).length ? `
    <table class="closing-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Brand</th>
          <th>Tactic</th>
          <th style="text-align:right;">Score</th>
        </tr>
      </thead>
      <tbody>
        ${slide.summaryRows.map((r) => `
          <tr>
            <td class="mono-cell">${esc(r.num)}</td>
            <td>${esc(r.brand)}</td>
            <td>${esc(r.tactic)}</td>
            <td class="mono-cell" style="text-align:right;">${esc(r.score)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  ` : '';

  const linksHtml = (slide.links || []).map((lk) => `
    <div class="closing-link-card">
      <div>
        <div class="closing-link-label">${esc(lk.label)}</div>
        <div class="closing-link-url">${esc(lk.url)}</div>
      </div>
      <span class="badge badge--dark-solid">${esc(lk.tag || 'LIVE')}</span>
    </div>
  `).join('');

  const takeawaysHtml = (slide.takeaways || []).length ? `
    <div class="closing-takeaways">
      ${slide.takeaways.map((tk) => `
        <div class="closing-takeaway-card">
          ${tk.tag ? `<div class="closing-takeaway-tag">${esc(tk.tag)}</div>` : ''}
          <div class="closing-takeaway-title">${esc(tk.title)}</div>
          ${tk.body ? `<div class="closing-takeaway-body">${esc(tk.body)}</div>` : ''}
        </div>
      `).join('')}
    </div>
  ` : '';

  const headlineCls = (slide.takeaways || []).length
    ? 'display closing-headline closing-headline--compact'
    : 'display closing-headline';

  return `
    <main class="slide-body closing-body">
      <div>
        <div class="eyebrow eyebrow--accent">${esc(slide.kicker)}</div>
        <h2 class="${headlineCls}">${esc(slide.headline)}</h2>
        ${slide.dek ? `<p class="closing-dek">${esc(slide.dek)}</p>` : ''}
      </div>
      ${takeawaysHtml}
      ${tableHtml}
      ${linksHtml ? `<div class="closing-links">${linksHtml}</div>` : ''}
      ${slide.cta ? `
        <div class="closing-cta-box">
          <div class="closing-cta-kicker">${esc(slide.cta.kicker)}</div>
          <div class="closing-cta-text">${esc(slide.cta.text)}</div>
        </div>
      ` : ''}
      <div class="closing-meta">${esc(slide.meta)}</div>
    </main>
  `;
}

function renderAnnotatedSend(slide, episodeDir) {
  const checksHtml = (slide.checks || []).map((c) => {
    const status = (c.status || 'neutral').toLowerCase();
    const pillCls = status === 'pass'
      ? 'check-pill--pass'
      : (status === 'fail' ? 'check-pill--fail' : 'check-pill--neutral');
    return `
      <div class="check-row">
        <div>
          <div class="check-name">${esc(c.name)}</div>
          ${c.detail ? `<div class="check-detail">${esc(c.detail)}</div>` : ''}
        </div>
        <span class="check-pill ${pillCls}">${esc(c.badge || status.toUpperCase())}</span>
      </div>
    `;
  }).join('');

  const legendHtml = (slide.legend || []).length ? `
    <div class="callout-legend" style="margin-top:0;">
      ${slide.legend.map((item) => `
        <div class="legend-item">
          <span class="legend-key">${esc(item.key)}</span>
          <span class="legend-text">${esc(item.text)}</span>
        </div>
      `).join('')}
    </div>
  ` : '';

  return `
    <main class="slide-body">
      <div class="snap-head">
        <div>
          <div class="eyebrow eyebrow--accent">${esc(slide.kicker)}</div>
          <h2 class="display">${esc(slide.headline)}</h2>
        </div>
        ${slide.badge ? `<span class="badge badge--${esc(slide.band || 'solid')}">${esc(slide.badge)}</span>` : ''}
      </div>
      <div class="send-split">
        <div class="send-stage">
          ${renderSpecimen(slide.specimen, episodeDir)}
        </div>
        <div class="send-dossier">
          <div class="dossier-meta-card">
            <div class="eyebrow">${esc(slide.subjectLabel || 'SUBJECT & PREHEADER')}</div>
            <div class="dossier-subject">${esc(slide.subject)}</div>
            ${slide.preheader ? `<div class="dossier-preheader">${esc(slide.preheader)}</div>` : ''}
          </div>
          <div class="check-list">
            <div class="check-list-head">
              <span class="eyebrow">${esc(slide.checksHeading || 'NAMED CHECKS')}</span>
              <span class="eyebrow">${esc(slide.checksSub || '')}</span>
            </div>
            ${checksHtml}
          </div>
          ${legendHtml}
          <div class="rubric-footnote" style="margin-top:0;">${esc(slide.footnote || 'Rubric v1.0, pre-calibration.')}</div>
        </div>
      </div>
    </main>
  `;
}

function renderTrackerPulse(slide) {
  const kpisHtml = (slide.kpis || []).map((k) => `
    <div class="pulse-kpi ${k.accent ? 'pulse-kpi--accent' : ''}">
      <span class="pulse-kpi-label">${esc(k.label)}</span>
      <span class="pulse-kpi-val">${esc(k.value)}</span>
      ${k.note ? `<span class="pulse-kpi-note">${esc(k.note)}</span>` : ''}
    </div>
  `).join('');

  const bars = slide.bars || [];
  const maxVal = Math.max(1, Number(slide.barMax) || Math.max(...bars.map((b) => Number(b.value) || 0), 1));
  const barsHtml = bars.map((b) => {
    const pct = Math.max(4, Math.min(100, Math.round(((Number(b.value) || 0) / maxVal) * 100)));
    return `
      <div class="pulse-bar-col">
        <div class="pulse-bar-val">${esc(b.display ?? b.value)}</div>
        <div class="pulse-bar-track">
          <div class="pulse-bar-fill ${b.accent ? 'pulse-bar-fill--accent' : ''}" style="height:${pct}%;"></div>
        </div>
        <div class="pulse-bar-label">${esc(b.label)}</div>
        ${b.sub !== undefined ? `<div class="pulse-bar-sub">${esc(b.sub)}</div>` : ''}
      </div>
    `;
  }).join('');

  return `
    <main class="slide-body">
      <div class="ledger-head">
        <div class="eyebrow eyebrow--accent">${esc(slide.kicker)}</div>
        <h2 class="display">${esc(slide.headline)}</h2>
        ${slide.dek ? `<p class="ledger-dek">${esc(slide.dek)}</p>` : ''}
      </div>
      <div class="pulse-kpi-grid">${kpisHtml}</div>
      <div class="pulse-chart-panel">
        <div class="pulse-chart-head">
          <span class="eyebrow">${esc(slide.chartTitle || 'DAILY TREND')}</span>
          <span class="eyebrow">${esc(slide.chartRange || '')}</span>
        </div>
        <div class="pulse-bars" style="grid-template-columns:repeat(${Math.max(1, bars.length)}, 1fr);">
          ${barsHtml}
        </div>
        ${slide.footnote ? `<div class="rubric-footnote">${esc(slide.footnote)}</div>` : ''}
      </div>
    </main>
  `;
}

function renderTrackerTable(slide) {
  const catsHtml = (slide.categories || []).length ? `
    <div class="cat-strip">
      ${slide.categories.map((c) => `
        <div class="cat-cell ${c.accent ? 'cat-cell--accent' : ''}">
          <span class="cat-name">${esc(c.label)}</span>
          <span class="cat-val">${esc(c.value)}</span>
          ${c.note ? `<span class="cat-note">${esc(c.note)}</span>` : ''}
        </div>
      `).join('')}
    </div>
  ` : '';

  const cols = slide.columns || ['Brand', 'Order-By', 'Sends', 'Avg Score'];
  const rowsHtml = (slide.rows || []).map((r) => `
    <tr>
      <td class="col-brand">${esc(r.col1)}</td>
      <td class="col-mono ${r.accent ? 'col-accent' : ''}">${esc(r.col2)}</td>
      <td class="col-mono">${esc(r.col3)}</td>
      <td class="col-mono col-right">${esc(r.col4)}</td>
    </tr>
  `).join('');

  return `
    <main class="slide-body">
      <div class="snap-head">
        <div>
          <div class="eyebrow eyebrow--accent">${esc(slide.kicker)}</div>
          <h2 class="display">${esc(slide.headline)}</h2>
        </div>
        ${slide.badge ? `<span class="badge badge--${esc(slide.band || 'solid')}">${esc(slide.badge)}</span>` : ''}
      </div>
      ${catsHtml}
      <div class="tracker-table-wrap">
        <table class="tracker-table">
          <thead>
            <tr>
              <th>${esc(cols[0])}</th>
              <th>${esc(cols[1])}</th>
              <th>${esc(cols[2])}</th>
              <th style="text-align:right;">${esc(cols[3])}</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        ${slide.footnote ? `<div class="ledger-footer-note">${esc(slide.footnote)}</div>` : ''}
      </div>
    </main>
  `;
}

function renderMethodSplit(slide, episodeDir) {
  const stepsHtml = (slide.steps || []).map((st) => `
    <div class="method-step ${st.accent ? 'method-step--accent' : ''}">
      <div class="method-step-head">
        <span class="method-step-num">${esc(st.num)}</span>
        ${st.tag ? `<span class="method-step-tag">${esc(st.tag)}</span>` : ''}
      </div>
      <div class="method-step-title">${esc(st.title)}</div>
      <div class="method-step-body">${esc(st.body)}</div>
    </div>
  `).join('');

  return `
    <main class="slide-body">
      <div class="snap-head">
        <div>
          <div class="eyebrow eyebrow--accent">${esc(slide.kicker)}</div>
          <h2 class="display">${esc(slide.headline)}</h2>
        </div>
        ${slide.badge ? `<span class="badge badge--${esc(slide.band || 'solid')}">${esc(slide.badge)}</span>` : ''}
      </div>
      <div class="method-split">
        <div class="method-steps">${stepsHtml}</div>
        <div class="method-proof">
          ${renderSpecimen(slide.specimen, episodeDir)}
          ${slide.proofCaption ? `
            <div class="method-proof-caption">
              <strong>${esc(slide.proofCaption.lead)}</strong> ${esc(slide.proofCaption.body)}
            </div>
          ` : ''}
        </div>
      </div>
    </main>
  `;
}

function renderRubricGrid(slide) {
  const dimsHtml = (slide.dimensions || []).map((d) => `
    <div class="rubric-dim-card ${d.capped ? 'rubric-dim-card--cap' : ''}">
      <div class="rubric-dim-top">
        <span class="rubric-dim-num">${esc(d.num)}</span>
        <span class="rubric-dim-flag">${esc(d.flag)}</span>
      </div>
      <div class="rubric-dim-name">${esc(d.name)}</div>
      <div class="rubric-dim-desc">${esc(d.desc)}</div>
    </div>
  `).join('');

  return `
    <main class="slide-body">
      <div class="snap-head">
        <div>
          <div class="eyebrow eyebrow--accent">${esc(slide.kicker)}</div>
          <h2 class="display">${esc(slide.headline)}</h2>
        </div>
        ${slide.badge ? `<span class="badge badge--${esc(slide.band || 'solid')}">${esc(slide.badge)}</span>` : ''}
      </div>
      <div class="rubric-dims">${dimsHtml}</div>
      <div class="precal-box">
        <div>
          <div class="eyebrow eyebrow--accent">${esc(slide.precalTitle)}</div>
          <div class="precal-body" style="margin-top:8px;">${esc(slide.precalBody)}</div>
        </div>
        <div class="precal-bands">${esc(slide.bandsLine)}</div>
      </div>
    </main>
  `;
}

function renderScheduleShowcase(slide, episodeDir) {
  const itemsHtml = (slide.formats || []).map((f) => `
    <div class="schedule-card ${f.accent ? 'schedule-card--accent' : ''}">
      <div class="schedule-days">${esc(f.days)}</div>
      <div class="schedule-title">${esc(f.title)}</div>
      <div class="schedule-body">${esc(f.body)}</div>
    </div>
  `).join('');

  const tr = slide.tracker;
  const statsHtml = (tr?.stats || []).map((st) => `
    <div>
      <div class="tracker-mini-val">${esc(st.value)}</div>
      <div class="tracker-mini-label">${esc(st.label)}</div>
    </div>
  `).join('');

  return `
    <main class="slide-body">
      <div class="ledger-head">
        <div class="eyebrow eyebrow--accent">${esc(slide.kicker)}</div>
        <h2 class="display">${esc(slide.headline)}</h2>
        ${slide.dek ? `<p class="ledger-dek">${esc(slide.dek)}</p>` : ''}
      </div>
      <div class="schedule-split">
        <div class="schedule-list">${itemsHtml}</div>
        <div class="schedule-tracker">
          <div class="tracker-mini-card">
            <div class="eyebrow eyebrow--accent">${esc(tr.kicker)}</div>
            <div class="tracker-mini-title">${esc(tr.title)}</div>
            <div class="tracker-mini-stats">${statsHtml}</div>
          </div>
          ${renderSpecimen(slide.specimen, episodeDir)}
        </div>
      </div>
    </main>
  `;
}

function buildSlideHtml(slide, idx, total, ep, episodeDir) {
  const dark = slide.type === 'cover' || slide.type === 'closing';
  let inner = '';
  switch (slide.type) {
    case 'cover':
      inner = renderCover(slide, ep, episodeDir);
      break;
    case 'scorecard':
      inner = renderScorecard(slide);
      break;
    case 'callout-single':
    case 'tactic':
      inner = renderCalloutSingle(slide, episodeDir);
      break;
    case 'callout-compare':
      inner = renderCalloutCompare(slide, episodeDir);
      break;
    case 'ledger':
      inner = renderLedger(slide);
      break;
    case 'baseline':
      inner = renderBaseline(slide);
      break;
    case 'annotated-send':
      inner = renderAnnotatedSend(slide, episodeDir);
      break;
    case 'tracker-pulse':
      inner = renderTrackerPulse(slide);
      break;
    case 'tracker-table':
      inner = renderTrackerTable(slide);
      break;
    case 'method-split':
      inner = renderMethodSplit(slide, episodeDir);
      break;
    case 'rubric-grid':
      inner = renderRubricGrid(slide);
      break;
    case 'schedule-showcase':
      inner = renderScheduleShowcase(slide, episodeDir);
      break;
    case 'closing':
      inner = renderClosing(slide);
      break;
    default:
      throw new Error(`Unknown slide type: ${slide.type}`);
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="${esc(STYLES_URL)}">
</head>
<body>
  <div class="slide ${dark ? 'slide--dark' : ''}">
    ${renderChromeTop(ep, idx, total, slide)}
    ${inner}
    ${renderChromeBottom(ep, slide)}
  </div>
</body>
</html>`;
}

function buildContactSheetHtml(ep, slideFiles) {
  const cols = slideFiles.length === 5 ? 5 : (slideFiles.length === 6 ? 3 : 4);
  const rows = Math.ceil(slideFiles.length / cols);
  const thumbW = cols === 5 ? 360 : (cols === 3 ? 460 : 420);
  const thumbH = cols === 5 ? 450 : (cols === 3 ? 575 : 525);
  const gap = 28;
  const padX = 48;
  const padTop = 96;
  const padBot = 48;
  const width = padX * 2 + cols * thumbW + (cols - 1) * gap;
  const height = padTop + rows * (thumbH + 34) + (rows - 1) * gap + padBot;

  const cards = slideFiles.map((sf, i) => `
    <div class="sheet-card">
      <div class="sheet-meta">SLIDE ${pad2(i + 1)} · ${esc(sf.role)}</div>
      <img src="${esc(pathToFileURL(sf.path).href)}" width="${thumbW}" height="${thumbH}" alt="Slide ${i + 1}">
    </div>
  `).join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="${esc(STYLES_URL)}">
  <style>
    html, body {
      width: ${width}px;
      height: ${height}px;
      background: #ECEEF2;
      color: #111318;
      overflow: hidden;
    }
    .sheet {
      padding: 36px ${padX}px ${padBot}px ${padX}px;
    }
    .sheet-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      border-bottom: 2px solid #111318;
      padding-bottom: 14px;
      margin-bottom: 24px;
      font-family: var(--font-mono);
      text-transform: uppercase;
      letter-spacing: 0.07em;
    }
    .sheet-title {
      font-family: var(--font-display);
      font-stretch: 70%;
      font-weight: 800;
      font-size: 32px;
    }
    .sheet-grid {
      display: grid;
      grid-template-columns: repeat(${cols}, ${thumbW}px);
      gap: ${gap}px;
    }
    .sheet-card {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .sheet-meta {
      font-family: var(--font-mono);
      font-size: 14px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #4B5160;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .sheet-card img {
      display: block;
      border: 1px solid #111318;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="sheet-head">
      <span class="sheet-title">${esc(ep.series_label)}${ep.episode_number != null ? ` / NO. ${pad2(ep.episode_number)}` : ''}: ${esc(ep.title)}</span>
      <span>${slideFiles.length} SLIDES · 1080X1350 · CONTACT SHEET</span>
    </div>
    <div class="sheet-grid">${cards}</div>
  </div>
</body>
</html>`;

  return { html, width, height };
}

function lintPublicCopy(ep, captionText) {
  const rxExt = /\b[\w-]+\.(md|json|jsonl|py|mjs|js|ts|css|html|webp|png|jpg|jpeg|pdf|txt|sh|yaml|yml)\b/gi;
  const rxSnake = /\b[a-z][a-z0-9]*_[a-z0-9_]+\b/g;
  const rxWords = /\b(jsonl|row|rows|judge|cap)\b/gi;
  const rxDashes = /[\u2013\u2014]/g;
  const skipKeys = new Set(['src', 'alt', 'role', 'type', 'band', 'tagSide', 'tagVertical', 'status', 'counterText']);
  const hits = [];

  function checkStr(where, text) {
    for (const [kind, rx] of [
      ['file extension', rxExt],
      ['snake_case', rxSnake],
      ['internal term', rxWords],
      ['em/en dash', rxDashes],
    ]) {
      rx.lastIndex = 0;
      let m;
      while ((m = rx.exec(text)) !== null) {
        hits.push(`${where} [${kind}]: "${m[0]}" in "${text.slice(0, 100)}"`);
      }
    }
  }

  function walk(obj, where) {
    if (typeof obj === 'string') {
      checkStr(where, obj);
    } else if (Array.isArray(obj)) {
      obj.forEach((v, idx) => walk(v, `${where}[${idx}]`));
    } else if (obj && typeof obj === 'object') {
      for (const [k, v] of Object.entries(obj)) {
        if (skipKeys.has(k)) continue;
        walk(v, `${where}.${k}`);
      }
    }
  }

  (ep.slides || []).forEach((sl, idx) => walk(sl, `slide-${pad2(idx + 1)}`));
  if (captionText) {
    captionText.split(/\r?\n/).forEach((line, idx) => checkStr(`caption.txt:${idx + 1}`, line));
  }
  if (hits.length) {
    throw new Error(`Public copy lint failed (${hits.length} violation(s)):\n  - ${hits.join('\n  - ')}`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  let inputArg = null;
  let onlySlides = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--shot-cache' && args[i + 1]) {
      SHOT_CACHE_DIR = path.resolve(args[i + 1]);
      i++;
    } else if (args[i] === '--slides' && args[i + 1]) {
      onlySlides = new Set(args[i + 1].split(',').map((s) => Number(s.trim())));
      i++;
    } else if (!args[i].startsWith('--')) {
      inputArg = args[i];
    }
  }
  if (!inputArg) {
    console.error('Usage: node social/templates/render.mjs <path-to-episode.json> [--shot-cache <dir>] [--slides 1,3]');
    process.exit(2);
  }
  const episodePath = path.resolve(inputArg);
  const episodeDir = path.dirname(episodePath);
  const ep = JSON.parse(await fs.readFile(episodePath, 'utf8'));
  let captionText = '';
  try {
    captionText = await fs.readFile(path.join(episodeDir, 'caption.txt'), 'utf8');
  } catch {}
  lintPublicCopy(ep, captionText);
  const total = ep.slides.length;

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });

  const slideFiles = [];
  for (let i = 0; i < total; i++) {
    const slide = ep.slides[i];
    const slideNum = i + 1;
    const outPng = path.join(episodeDir, `slide-${pad2(slideNum)}.png`);
    if (!onlySlides || onlySlides.has(slideNum)) {
      const html = buildSlideHtml(slide, slideNum, total, ep, episodeDir);
      const tmpHtml = path.join(episodeDir, `.slide-${pad2(slideNum)}.tmp.html`);
      await fs.writeFile(tmpHtml, html, 'utf8');
      await page.goto(pathToFileURL(tmpHtml).href, { waitUntil: 'networkidle' });
      await page.evaluate(async () => {
        await document.fonts.ready;
        const imgs = Array.from(document.images);
        await Promise.all(imgs.map((img) => (
          img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; })
        )));
      });
      await page.screenshot({ path: outPng });
      await fs.unlink(tmpHtml);
      console.log(`rendered ${path.relative(process.cwd(), outPng)}`);
    } else {
      console.log(`kept     ${path.relative(process.cwd(), outPng)}`);
    }
    slideFiles.push({ path: outPng, role: slide.role || slide.type });
  }

  // LinkedIn document carousel PDF (1080x1350px multi-page vector/image PDF)
  const pdfHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <style>
    @page { size: 1080px 1350px; margin: 0; }
    html, body { margin: 0; padding: 0; background: #111318; }
    .pdf-page { width: 1080px; height: 1350px; page-break-after: always; break-after: page; overflow: hidden; }
    .pdf-page:last-child { page-break-after: auto; break-after: auto; }
    .pdf-page img { display: block; width: 1080px; height: 1350px; }
  </style>
</head>
<body>
  ${slideFiles.map((sf, i) => `<div class="pdf-page"><img src="${esc(pathToFileURL(sf.path).href)}" alt="Slide ${i + 1}"></div>`).join('\n')}
</body>
</html>`;
  const pdfPage = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  const tmpPdf = path.join(episodeDir, '.carousel.tmp.html');
  await fs.writeFile(tmpPdf, pdfHtml, 'utf8');
  await pdfPage.goto(pathToFileURL(tmpPdf).href, { waitUntil: 'networkidle' });
  const outPdf = path.join(episodeDir, 'carousel.pdf');
  await pdfPage.pdf({
    path: outPdf,
    width: '1080px',
    height: '1350px',
    printBackground: true,
    margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
  });
  await fs.unlink(tmpPdf);
  console.log(`rendered ${path.relative(process.cwd(), outPdf)}`);

  // Contact sheet
  const sheet = buildContactSheetHtml(ep, slideFiles);
  const sheetPage = await browser.newPage({
    viewport: { width: sheet.width, height: sheet.height },
    deviceScaleFactor: 1,
  });
  const tmpSheet = path.join(episodeDir, '.contact-sheet.tmp.html');
  await fs.writeFile(tmpSheet, sheet.html, 'utf8');
  await sheetPage.goto(pathToFileURL(tmpSheet).href, { waitUntil: 'networkidle' });
  await sheetPage.evaluate(() => document.fonts.ready);
  const outSheet = path.join(episodeDir, 'contact-sheet.png');
  await sheetPage.screenshot({ path: outSheet });
  await fs.unlink(tmpSheet);
  console.log(`rendered ${path.relative(process.cwd(), outSheet)}`);

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
