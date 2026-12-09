# Inbox Teardown Social Design System

Visual specification for 1080 x 1350 px Instagram carousel slides (also exported without redesign for LinkedIn document PDFs and Threads multi-image posts).

## 1. Design Direction and Vibecode Guardrails

Inbox Teardown's visual identity on `inboxteardown.com` (`src/styles/tokens.css`, `src/styles/global.css`) is an editorial print scorecard: condensed uppercase display type, cool paper neutrals, square score pips, zero border radius, and burnt-rust highlights reserved for active signals. The social templates extend that exact language rather than introducing a separate social-media aesthetic.

Decisions settled before writing markup (following `vibecode-tells` design mode):

1. **Palette**: Derived directly from `src/styles/tokens.css`. Dominant light ground is cool paper (`#F4F5F7`), never pure white (`#FFFFFF`); card surfaces use a faint cool tint (`#F9FAFB`) and structural panels use `#ECEEF2`. Cover and closing slides use deep charcoal ink (`#111318`) with light paper type (`#F4F5F7`). A single brand accent (`#B93A12` on light, `#E2683C` on dark) carries annotation brackets, section slashes, and critical callouts.
2. **Typography**: Three open-licensed faces shipped directly in `social/templates/fonts/` (SIL OFL 1.1, never relying on system fonts):
   - Display: `Archivo Variable` (condensed `font-stretch: 70%`, weight `800`, uppercase, leading `0.94`) for slide headlines and wordmark.
   - Body: `IBM Plex Sans` (`400`, `500`, `600`, `700`) for practitioner takeaways and ledger copy.
   - Data / Metadata: `IBM Plex Mono` (`400`, `500`, `600`, `tabular-nums`) for eyebrows, scores, dates, email IDs, and specimen headers.
3. **Surface language**: Zero border radius (`border-radius: 0`) everywhere. Hierarchy comes from 1px and 2px solid hairline rules, flat tonal shifts (`#F4F5F7` vs. `#F9FAFB` vs. `#ECEEF2`), and disciplined negative space. Zero drop shadows, zero gradients, zero blur, zero frosted panels, zero dot grids, zero colored thick left stripes, and zero decorative icons or emojis.
4. **Proof**: Every slide is built around real published, redacted email screenshots from `src/content/scoreboard/*.md` and verifiable numbers from the nightly boards and seasonal trackers.
5. **Copy voice**: Quiet Professional. Direct, specific, practitioner-grade. Zero em dashes, zero en dashes, zero "not X, but Y" phrasing, zero exclamation marks, zero hype.
6. **Public copy boundary**: Slides and captions never name internal files, scripts, schema fields, row counts, or scorer internals. All file paths, field names, script references, and raw counts stay in `sources.md`. The renderer enforces a lint that fails any render when slide or caption text contains a file extension (e.g., `.md`, `.jsonl`, `.py`), a `snake_case` token, or any of the whole words `jsonl`, `row`, `rows`, `judge`, or `cap`.

---

## 2. Canvas, Grid, and Safe Zones

- **Dimensions**: `1080 x 1350 px` (4:5 aspect ratio, rendered at `deviceScaleFactor: 1` for crisp 1:1 pixel output).
- **Outer margin**: `64 px` left and right; `56 px` top; `52 px` bottom. Working content frame: `952 x 1242 px`.
- **Instagram 1:1 profile grid safe zone (Slide 1 only)**: Critical title, score badge, and series label sit inside the vertical band `y = 135 px` to `y = 1215 px` (the centered `1080 x 1080` square), so the profile grid thumbnail never slices off the brand name or hook.
- **Persistent chrome (every slide)**:
  - Top bar (`36 px` height, `1 px` bottom hairline): left carries the series and episode label (`SCORED BRAND FILE / NO. 01`), right carries the slide counter (`03 / 08`).
  - Bottom bar (`32 px` height, `1 px` top hairline): left carries the source citation or handle (`@INBOXTEARDOWN · INBOXTEARDOWN.COM`), right carries the email ID or rubric tag (`RUBRIC V1.0 · PRE-CALIBRATION`).

---

## 3. Color Tokens

| Token | Hex | Usage |
|---|---|---|
| `--ground` | `#F4F5F7` | Primary light slide ground (cool newsprint neutral) |
| `--surface` | `#F9FAFB` | Elevated flat data panels, scorecard rows, specimen mat |
| `--surface-2` | `#ECEEF2` | Secondary bands, table headers, specimen frame header |
| `--ink` | `#111318` | Primary text on light; cover and closing slide ground |
| `--ink-2` | `#33384A` | Body copy on light |
| `--muted` | `#4B5160` | Metadata, eyebrows, footnotes on light |
| `--rule` | `#D4D8E0` | Primary 1px hairline dividers |
| `--rule-strong` | `#111318` | Heavy 2px structural borders and specimen frames |
| `--on-dark` | `#F4F5F7` | Primary text on dark ground |
| `--on-dark-muted` | `#C9CDD6` | Secondary copy and metadata on dark ground |
| `--rule-dark` | `#2B303D` | 1px dividers on dark slides |
| `--accent` | `#B93A12` | Annotation brackets, callout indices, alert tags on light |
| `--accent-on-dark` | `#E2683C` | Wordmark slash, key stat highlights on dark |
| `--strong-fg` / `--strong-bg` | `#1E40AF` / `#E1E6EF` | Strong band (33 to 40) |
| `--solid-fg` / `--solid-bg` | `#111318` / `#E7E9EE` | Solid band (24 to 32) |
| `--weak-fg` / `--weak-bg` | `#9A3412` / `#EFE3DC` | Weak band (under 24) |
| `--capped-fg` / `--capped-bg` | `#F9FAFB` / `#111318` | Capped band (1 on Trust or Technical hygiene) |

---

## 4. Typography Scale (at 1080 x 1350 px)

All sizes enforce a phone-first legibility floor on a 390 px mobile viewport (~0.36x feed scale): **body copy at least 30 px** (~11 pt on phone) and **all labels, eyebrows, chrome, table cells, badges, and footnotes at least 22 px** (~8 pt on phone). Cut words to fit; never shrink type below these floors.

| Role | Family | Weight / Stretch | Size / Leading | Notes |
|---|---|---|---|---|
| Cover H1 | `Archivo Variable` | 800 / 70% | `86 px` / `0.92` | Uppercase, `-0.01em` tracking |
| Slide H2 | `Archivo Variable` | 800 / 70% | `52 to 56 px` / `0.94` | Uppercase, max 2 to 3 lines |
| Stat Display | `IBM Plex Mono` | 600 | `48 to 62 px` / `1.0` | `tabular-nums` |
| Callout Index | `IBM Plex Mono` | 600 | `46 px` / `1.0` | Accent `#B93A12`, zero-padded (`01`) |
| Body Copy | `IBM Plex Sans` | 400 | `30 to 31 px` / `1.36` | Hard floor `30 px`; cut words to fit |
| Table / Ledger Text | `IBM Plex Sans` | 500 | `24 to 26 px` / `1.32` | Slide 2 shows key highlights; full 8-dim table lives in `sources.md` |
| Eyebrow / Chrome / Labels / Footnotes | `IBM Plex Mono` | 500 to 600 | `22 px` / `1.25` | Hard floor `22 px` everywhere |

---

## 5. Specimen Framing and Screenshot Annotation

Published screenshots from `inboxteardown.com` are captured at 375 px mobile width (or full email width for non-responsive sends) and already have personal data redacted before upload.

### Framing Rules

- **No device bezels, no phone chrome, no tilt, no drop shadows.** Every screenshot sits flat inside a `2 px solid #111318` archival specimen frame with a `34 px` top header strip in `#ECEEF2` (`IBM Plex Mono`, `16 px`) displaying the send date, email width, and vertical crop coordinates (e.g., `DEC 01 · 375PX MOBILE · Y 0-760PX`).
- **Deterministic vertical crops**: Each screenshot is placed in an `overflow: hidden` viewport sized proportionally to its source width (`width: 100%`, `height: auto`, shifted vertically via `transform: translateY(...)` or pixel-precise crop margin). This keeps aspect ratio exact with zero stretching or distortion.
- **Readable scale**:
  - Single-specimen callout slide: specimen frame is `510 px` wide (`1.36x` native 375 px width) by `930 px` tall, sitting alongside a `406 px` editorial column (`36 px` gutter).
  - Side-by-side comparison slide: two specimen frames at `462 px` wide (`1.23x` native 375 px width) by `700 px` tall, separated by a `28 px` gutter.
  - Cover preview strip: single specimen frame (`420 px` wide) anchored in the lower-right safe area on dark ink ground, framed in `1 px solid #2B303D`.

### Annotation Grammar

Annotations live in an absolute coordinate overlay bound to the specimen viewport (expressed in percentage of the visible crop box so they remain exact regardless of image resolution):

- **Target box**: `2.5 px solid #B93A12` sharp rectangle (zero radius) with a very faint `rgba(185, 58, 18, 0.05)` wash so underlying email text stays crisp.
- **Index tag**: `28 x 28 px` solid `#B93A12` square anchored flush to the top-left corner of the target box, carrying a single uppercase letter (`A`, `B`) in `IBM Plex Mono` 600 `#F9FAFB`.
- **Annotation legend**: Matching `A` / `B` keys appear in the adjacent editorial column (or directly below each specimen on comparison slides) with one concise line describing what the bracket marks. This keeps long text off the email artwork itself.

---

## 6. Generated Imagery Policy (Nano Banana)

Generated imagery is strictly limited to subtle archival print grounds, non-brand textures, series cover art, and design-direction explorations reviewed before adoption.

- **Provider and model**: Use Nano Banana only (the newest model available in this Antigravity build: Nano Banana 3 if listed, otherwise Nano Banana Pro / `gemini-3-pro-image` for final art and Nano Banana 2.1 / `gemini-nano-banana-2.1` for drafts). When the local `generate_image` tool does not expose or report a model identifier, record that explicitly in the image log.
- **Hard boundaries**: Never generate or edit email screenshots, brand names, logos, products, scores, numbers, or slide copy. Never pass a published screenshot as an input to the image model. Published redacted screenshots are placed unaltered except for deterministic crop and proportional scale; all text and numbers are rendered in HTML/CSS.
- **Format and text rule**: Target 4:5 portrait (or center-crop the closest supported portrait ratio to 4:5) and size to `1080 x 1350 px`. No text inside generated images unless explicitly approved by the owner.
- **Vibecode review**: Inspect every generated image visually against `vibecode-tells`. Drop any asset that reads as generic AI art, decorative wallpaper, or misaligned raster grid lines, and fall back to flat color or crisp HTML/CSS rules.
- **Provenance logs**: Log every generated system asset (kept or dropped) in `docs/social/images.md`, and log every episode's generated assets in `social/episodes/<slug>/images.md` with file path, reported model name, exact prompt, and date.

---

## 7. Templates and Rendering Workflow

All template files live under `social/templates/`:

```
social/templates/
  assets/
    ground-light-paper.webp               (1080x1350 archival cool-paper ground)
    ground-dark-charcoal.webp             (1080x1350 archival charcoal ground)
  fonts/
    archivo-latin-wdth-normal.woff2       (SIL OFL 1.1)
    ibm-plex-sans-latin-{400,500,600,700}-normal.woff2  (SIL OFL 1.1)
    ibm-plex-mono-latin-{400,500,600}-normal.woff2      (SIL OFL 1.1)
    OFL-ARCHIVO.txt
    OFL-IBM-PLEX-SANS.txt
    OFL-IBM-PLEX-MONO.txt
  styles.css                              Shared design tokens & all 10 slide layouts
  render.mjs                              Node 22 + Playwright renderer + contact sheet builder
```

Supported slide types in `render.mjs`: `cover`, `scorecard`, `callout-single` (alias `tactic`), `callout-compare`, `ledger`, `baseline`, `annotated-send` (One Send Slide 2), `tracker-pulse` (Tracker Snapshot Slide 2), `tracker-table` (Tracker Snapshot Slide 3), and `closing` (with optional `takeaways` cards for 5-slide formats). Every layout enforces the 22px mono / 30px body phone-first floor and zero-radius flat hierarchy.

Render an episode from its declarative `episode.json`:

```sh
~/.nvm/versions/node/v22.23.3/bin/node social/templates/render.mjs social/episodes/<slug>/episode.json
```

The renderer outputs `slide-01.png` through `slide-0N.png` (`1080 x 1350 px`), `carousel.pdf` (LinkedIn document carousel target at `1080 x 1350 px` per page), and `contact-sheet.png` (a 4-column overview grid of every slide) inside the episode directory. It waits for `document.fonts.ready` and all image decodes before capturing each slide.
