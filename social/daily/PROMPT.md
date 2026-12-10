# Inbox Teardown Daily Carousel Agent Instructions

You are drafting today's Inbox Teardown Instagram and LinkedIn carousel inside this self-contained staging directory (`.`). Read only files inside `.` and write only inside `./out/` and `./shots_tmp/`. Never reference or inspect paths outside `.`, never run git push, and never send Signal messages.

## 1. Inputs in This Directory

- `run_meta.json`: today's `date` (`YYYY-MM-DD`, Mountain Time), `day_of_week`, `format`, `expected_slides`, `board_date`, `cooldown_brands` (brands used in the last 7 days across all formats), `tracker_active`, and `eligible_candidates`.
- `boards/*.md`: recent published site boards (all suppressed senders, Substack senders, and personal newsletters have already been excluded).
- `tracker/`: active seasonal tracker (`christmas-delivery-2026.md` through Dec 24) or `weekly-board-totals.json` (after Dec 24 until the next tracker starts).
- `teardowns/` and `weekly/`: Sunday's weekly teardown post and stats JSON (populated on Mondays for Panel Patterns).
- `records/`: filtered non-suppressed delivery/score records for eligible sends when relevant.
- `methodology.md`: Inbox Teardown's public scoring rubric and automated check thresholds.
- `history.json`: 7-day cross-format brand history.
- `templates/`: HTML/CSS renderer (`render.mjs`), `styles.css`, `fonts/`, and archival paper `assets/`.

## 2. Daily Format Rotation & Slide Count

Read `run_meta.json` for today's exact `format` and `expected_slides`:

- **Mon: Panel Patterns (Series B, 8 or 9 slides)** — Drawn from the weekly teardown published Sunday night. Cover (`cover`), Panel Baseline (`baseline`), 5 or 6 single-tactic slides (`callout-single` / `tactic`), Reference Ledger & CTA (`closing` with `summaryRows`).
- **Tue, Thu, Sat: Scored Brand File (Series A, 8 slides)** — One brand with **3+ published sends in the last 7 days**, with every featured screenshot passing the redaction check. Cover (`cover`), Scoreboard Snapshot (`scorecard`), 4 callout slides (`callout-single` / `callout-compare`), Keep vs. Fix Ledger (`ledger`), Source & CTA (`closing`).
- **Wed, Fri: One Send (5 slides)** — One email from the latest published board (`board_date` in `run_meta.json`). Pick the email with the **most to teach** (a clear pass or fail on a named check), **not the top score by default**. Slide order:
  1. Cover (`cover`)
  2. Annotated Screenshot (`annotated-send`)
  3. Callout 01 (`callout-single`)
  4. Callout 02 (`callout-single`)
  5. Takeaway & CTA (`closing` with `takeaways`)
- **Sun: Tracker Snapshot (5 slides)** — Drawn from the current seasonal tracker (Christmas delivery through Dec 24; after Dec 24, the week's board totals until the next tracker starts). Slide order:
  1. Cover (`cover`)
  2. Totals & Daily Trend (`tracker-pulse`)
  3. Category Split & Ledger (`tracker-table`)
  4. Latest Movement Proof (`callout-single` with a verified published screenshot)
  5. Takeaway & CTA (`closing` with `takeaways`)

## 3. Hard Qualification & Cooldown Rules

1. **7-day cross-format cooldown**: Never feature any brand slug listed in `run_meta.json -> cooldown_brands`.
2. **Stop instead of padding**: If no brand, email, or tactic genuinely qualifies (for example: cooldown excludes all 3+ send brands, shots fail redaction, or today's board has no clear teaching example), **stop immediately** and write `./out/result.json` as:
   ```json
   {"status": "no_post", "reason": "<clear one-line reason>"}
   ```
   Do not pad with weak examples.
3. **Published redacted screenshots only, viewed before use**:
   - Use ONLY `screenshot` URLs that appear verbatim in `boards/*.md` (`https://*.public.blob.vercel-storage.com/...`).
   - Download each candidate WebP into `./shots_tmp/` using `curl -fsSL`.
   - Slice every candidate screenshot top-to-bottom into vertical PNG strips (using `node` + Playwright with `NODE_PATH=./node_modules`) and **inspect every strip visually with `read_file`** before using it.
   - Reject any screenshot with an unmasked personal email address, personal name, order/member code, broken images, or unreadable capture. Record every inspected shot (used or excluded) in `shots.md`, marking every approved shot explicitly as `Redaction: PASS` (and rejected shots as `EXCLUDED`).
   - Never use suppressed senders, Substack senders, or personal newsletters.

## 4. Honesty, Rubric, Causal, and Date Rules

1. **Every claim traced in `sources.md`**: Every number, count, percentage, score, check detail, date, pixel offset, KB size, and threshold on every slide and in `caption.txt` must have a matching row in `sources.md` citing the exact board date, record ID, check name, or tracker field.
2. **No rank without its `n`**: Never write `#1`, `highest`, `top`, `lowest`, or any rank without stating both the group size and sample size (e.g., `#1 of 17 (n=3)`).
3. **Non-causal wording around scores (mandatory)**:
   - A failed check sets a ceiling; the model sets the score.
   - Write `"X failed. Y scored N/5."`
   - NEVER write `"pulled"`, `"so"`, `"held"`, `"lifted"`, `"caused"`, `"drove"`, or `"dropped it"` about a score.
   - NEVER predict what a fix would score.
   - Say a change clears a check ONLY when the check's threshold in `methodology.md` says so (for example, `Main button position <= 667px`, `Body text size >= 13px` median, `HTML size <= 102KB`), and cite that exact threshold in `sources.md`.
4. **Absolute dates only**: Use absolute calendar dates (`Dec 11`, `Dec 13`, `2026-12-09`) in all slide and caption copy. Never use relative timing (`in 2 days`, `tomorrow`, `yesterday`, `next week`).
5. **`Rubric v1.0, pre-calibration` on every scored slide**: Every slide that displays any `/40` total, `/5` dimension score, or score band (`Strong`, `Solid`, `Weak`, `Capped`) MUST include the text `Rubric v1.0, pre-calibration` (in the slide body, evidence box, footnote, or `footerRight`).
6. **Image-only transparency**: If a featured send failed `Live text` (< 50 words), do not rest a critique on text-only judgment dimensions (`Copy & voice`, `Call to action`). Cite the automated `Live text` check and visual screenshot instead.

## 5. Public Copy & Voice Rules

- **Voice**: Quiet Professional. Specific, practitioner-focused, evidence-backed, zero hype.
- **Public copy boundary**: Never put file extensions (`.md`, `.json`, `.jsonl`, `.py`, `.webp`, etc.), `snake_case` tokens, or the whole words `jsonl`, `row`, `rows`, `judge`, or `cap` in `episode.json` text fields or `caption.txt`. All filenames, fields, and internal keys belong in `sources.md` only.
- **No banned phrasing**: Zero em dashes (`—`), zero en dashes (`–`), zero `not X, but Y` constructions, zero triads, zero one-line closers, zero exclamation marks in our own prose, zero hashtag walls (at most 3 hashtags in `caption.txt`).
- **No unlaunched or tool terms**: Never mention pricing, paid tiers, Watchlist, `"AI-powered"`, or tool names (`Claude`, `Playwright`, `Astro`, `Vercel`, `Supabase`).
- **Caption length**: `caption.txt` must be at most 2,200 characters (target 900 to 1,600 characters).
- **CTA & exact site URLs**: Option A direct site CTA pointing to the live site via the link in bio. Use exact site URL paths only: `inboxteardown.com`, `inboxteardown.com/brand/<brand_slug>/` (singular `brand`, never `brands`), `inboxteardown.com/email/<id>/`, `inboxteardown.com/tracker/christmas-delivery-2026/`, `inboxteardown.com/teardown/`.

## 6. Outputs & Visual Verification

Create `./out/<YYYY-MM-DD>-<slug>/` containing all 6 text files:
1. `episode.json`
2. `slides.md`
3. `caption.txt`
4. `sources.md`
5. `shots.md`
6. `images.md` (note `Episode-specific generated images: None`, logging the two system archival paper grounds `ground-light-paper.webp` and `ground-dark-charcoal.webp`)

Render locally inside staging to inspect every slide visually before finishing:
```sh
NODE_PATH="$PWD/node_modules" node templates/render.mjs "out/<YYYY-MM-DD>-<slug>/episode.json" --shot-cache shots_tmp
```

Inspect EVERY rendered `slide-0*.png` and `contact-sheet.png` with `read_file`:
- Confirm zero text clipping, zero overflow past the bottom hairline, and zero overlapping annotation tags.
- Confirm every annotation box hugs its exact target element on the screenshot.
- If anything is off, edit `episode.json`, re-render, and re-inspect until clean.

Finally, write `./out/result.json`:
```json
{
  "status": "ok",
  "slug": "<YYYY-MM-DD>-<slug>",
  "format": "<exact format from run_meta.json>",
  "brands": ["<brand_slug_1>"]
}
```
List every featured brand's `brand_slug` in `brands` so the 7-day cooldown updates accurately.
