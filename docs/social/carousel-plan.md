# Inbox Teardown Instagram Carousel Plan

Working branch: `social/carousel-series` (`andrewluxem/inboxteardown`).
Primary handle: `@inboxteardown` (Instagram first, then LinkedIn document carousels and Threads).
Target audience: lifecycle, CRM, and ecommerce email marketers.
Voice: Quiet Professional. Specific, practitioner-focused, evidence-backed, no hype.

## 0. Data Inventory (Read-Only Audit, 2026-12-09)

All paths verified on `opti` without modifying the cron checkout (`~/workspace/email-scoreboard`).

| Asset | Location on `opti` | Date Range / Volume | Notes |
|---|---|---|---|
| Nightly send records | `~/workspace/email-scoreboard/out/records/sends.jsonl` | 2026-10-07 to 2026-12-09 (3,650 sends) | Master send metadata and judgment provenance |
| Per-dimension scores | `~/workspace/email-scoreboard/out/records/scores.jsonl` | 2026-10-07 to 2026-12-09 (29,200 rows; 8 per send) | Rubric v1.0 scores, notes, and sources |
| Check results | `~/workspace/email-scoreboard/out/records/check_results.jsonl` | 2026-10-07 to 2026-12-09 (83,855 rows) | Automated HTML, link, DMARC, and layout checks |
| Cron daily boards | `~/workspace/email-scoreboard/out/site/scoreboard/*.md` | 2026-10-07 to 2026-12-09 (59 files) | Includes internal keys dropped at publish |
| Published site boards | `~/workspace/inboxteardown-social/src/content/scoreboard/*.md` | 2026-10-13 to 2026-12-09 (55 daily boards; 3,223 sends) | Public source of truth; board D covers D-1 sends |
| Christmas tracker records | `~/workspace/email-scoreboard/out/records/delivery.jsonl` | Send days 2026-11-01 to 2026-12-08 (2,443 rows) | Rule `delivery-1` plus shadow OCR |
| Christmas tracker config & page | `~/workspace/email-scoreboard/data/tracker-christmas-delivery-2026.json` and `src/content/tracker/christmas-delivery-2026.md` | Cohort frozen 2026-12-04 (46 brands); daily series 2026-12-01 to 2026-12-08 | Published live at `/tracker/christmas-delivery-2026/` |
| Weekly teardown stats & posts | `~/workspace/email-scoreboard/out/weekly/*.json` and `src/content/teardowns/*.md` | Weeks of 2026-10-25 to 2026-11-29 (6 weekly posts, No. 1 to No. 6) | Generated Sundays 18:30 MT via `scripts/weekly_teardown.sh` |
| Published redacted screenshots | `screenshot` field on each email in `src/content/scoreboard/*.md` | 3,110 of 3,223 published sends (96.5%) | Served from `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/<board>/<site_id>.webp` |

### Christmas Tracker Candidates (Dec 1 to Dec 8, 2026, Suppressed Senders Excluded)

All senders matched by `data/suppress.json`, all Substack domains, and all personal newsletters are excluded. Across Dec 1 to Dec 8, the 46-brand cohort sent 492 published emails (average 10.7 sends per brand). Seventeen brands have promised Christmas delivery, and 10 have named a non-personalized order-by date.

Brands with 2 or more captured shipping-cutoff or countdown emails since Dec 1 (Series A candidates):

| Brand | Published Sends (Dec 1 to 8) | Cutoff / Countdown Emails | Cutoff Emails with Published Shot | Stated Cutoff Date(s) | Avg Delivery Score |
|---|---|---|---|---|---|
| Williams Sonoma | 21 | 14 | 13 | Dec 19, 6AM PT | 25.1 / 40 |
| DICK'S Sporting Goods (incl. Deal Days) | 9 (published) | 15 (9 Deal Days, 6 main/sale) | 6 | Dec 18 | 23.9 / 40 |
| Our Place | 13 | 5 | 5 | Dec 16 | 23.4 / 40 |
| ZALES | 13 | 4 (5 delivery total; pickup + same-day fallbacks) | 4 | Dec 17 | 26.6 / 40 |
| Aerie | 6 | 4 | 2 | Dec 21 std (9am EST), Dec 22 and Dec 23 fast (1pm EST) | 22.8 / 40 |
| JARED Jewelers | 10 | 3 | 3 | Dec 10 and Dec 11, 11:59 PM ET (personalized only) | 29.0 / 40 |
| KAY | 7 | 3 | 2 | Dec 23 (2pm) and Dec 11 (11:59PM ET personalized) | 25.3 / 40 |
| lululemon | 4 | 3 | 3 | Dec 21, 11:59pm PCT | 30.3 / 40 |

Pilot 1 selection: **lululemon**. It leads all 17 brands on the Christmas Delivery Tracker at `30.3/40` average while sending only 4 emails in 8 days (less than half the cohort average of 10.7), all 3 cutoff screenshots are published at true 375px mobile width with zero broken images and verified redaction (`you@example.com`), and the emails surface two concrete flaws practitioners can learn from immediately (a buried cutoff module with a repeated `11:59pm PCT` typo, and a Dec 8 score drop from 31 to 29 when stacked red buttons tripped the `Single main button` check).

---

## 1. Series Concept

Both series use numbered episodes so saves and team shares compound across posts. Both draw strictly from published Inbox Teardown scoreboards, active seasonal trackers, and the Sunday weekly teardown stats file.

### Series A: Scored Brand File

- **Model**: Single-brand dissection (modeled on the numbered send-behavior hook plus 4 callouts format, differentiated by Inbox Teardown's 8-dimension rubric and automated check evidence).
- **Episode naming**: `Scored Brand File, No. 01: <Brand>`
- **One-line promise**: One tracked retail brand's recent email sequence, scored on our 8-dimension rubric with annotated mobile screenshots showing what held up and what slipped.
- **Angle**: Open with a verifiable send-behavior contrast from the nightly panel (volume vs. cohort average, cutoff timing, or discount cadence), show the full 8-dimension scorecard, then walk through 4 concrete observations tied to specific screenshots and automated checks.
- **Cadence**: Weekly on **Tuesday** (candidate pulled automatically from Sunday's weekly run and prior 7 boards; reviewed Monday; posted Tuesday morning MT).

### Series B: Panel Patterns

- **Model**: Multi-brand numbered tactic roundup (modeled on the numbered holiday-email list format, grounded in what the scoreboard actually observed that week rather than curated inspiration).
- **Episode naming**: `Panel Patterns, No. 01: <N> <topic> tactics from <M> retail brands`
- **One-line promise**: A numbered field roundup of real email tactics observed across our tracked retail panel this week, with one annotated screenshot and rubric score per tactic.
- **Angle**: Lead with a concrete count from the panel (`N` is 5 to 6, matching the number of distinct, well-evidenced tactics observed that week; never padded to 10 with weak examples). Each slide isolates one tactic, names the brand, shows its rubric total and band, and annotates the exact module on the published screenshot.
- **Cadence**: Weekly on **Thursday** (built from the same Sunday weekly dataset and active seasonal tracker; reviewed Wednesday; posted Thursday morning MT).

### Series C: One Send (5 Slides)

- **Model**: Single-email teardown from the latest published board, focused on the email with the most to teach (a clear pass or fail on a named check), not the top score by default.
- **Episode naming**: `One Send / YYYY-MM-DD: <Brand>` (or `One Send / No. NN` for format pilots)
- **One-line promise**: One email from today's board, dissected through its annotated mobile screenshot, two concrete check-backed callouts, and one practitioner takeaway.

### Series D: Tracker Snapshot (5 Slides)

- **Model**: Weekly 5-slide state-of-the-panel snapshot from the active seasonal tracker (Christmas delivery through Dec 24; after that, the week's board totals until the next tracker starts).
- **Episode naming**: `Tracker Snapshot / YYYY-MM-DD: <Tracker or Board Week>` (or `Tracker Snapshot / No. NN` for format pilots)
- **One-line promise**: Where the tracked cohort stands this week, how daily activity moved, how categories and cutoffs split, and one published screenshot from the latest movement.

### Daily Format Rotation (Owner Decision, Changeable)

The automated daily drafting job (`inbox-teardown-social-daily.timer`, 07:30 America/Denver) drafts one carousel per morning for manual review on Signal (nothing posts automatically, and the job never opens a PR, merges, or touches `main`):

| Day | Format | Slide Count | Source & Selection Rule |
|---|---|---|---|
| **Mon** | Panel Patterns (Series B) | 8 to 9 | From the weekly teardown published Sunday night. |
| **Tue, Thu, Sat** | Scored Brand File (Series A) | 8 | A brand with 3+ published sends in the last 7 days, every shot passing the redaction check. |
| **Wed, Fri** | One Send | 5 | One email from the latest board with the most to teach (clear pass or fail on a named check), not the top score by default. |
| **Sun** | Tracker Snapshot | 5 | From the current seasonal tracker (Christmas delivery through Dec 24; after that, the week's board totals until the next tracker starts). |

Cross-format cooldown rule: **no brand appears in two posts within 7 days**, across all formats. History is tracked in `social/daily/history.json`. If no candidate qualifies on a given morning, the job stops and reports why instead of padding.

### Launch Cadence (Owner Decision)

Sunday's weekly teardown (`scripts/weekly_teardown.sh`, 18:30 MT) produces `out/weekly/<week>.json` covering Sun to Sat. Initial manual pilots launched at 2 episodes per week; the daily drafting rotation above supersedes manual drafting cadence once approved and enabled (owner can adjust day assignments or pause days at any time). Each episode exports slide PNGs plus a LinkedIn document carousel (`carousel.pdf`).

---

## 2. Slide Architecture

Canvas size for all slides: **1080 x 1350 px** (4:5 Instagram portrait, also native for LinkedIn document PDFs and Threads). Safe margins keep critical text inside the central 1080 x 1080 square on Slide 1 so the Instagram 1:1 profile grid crop stays intact.

### Series A: Scored Brand File (8 Slides)

| Slide | Role | Contents |
|---|---|---|
| 1 | Cover / Hook | Dark ink ground (`#111318`). Series eyebrow (`SCORED BRAND FILE / NO. 01`), condensed uppercase brand and send-behavior headline, one-line panel contrast, average rubric score badge (`30.3/40 · SOLID`), `Rubric v1.0, pre-calibration` tag, and a crisp cropped preview strip from one published mobile screenshot. |
| 2 | Scoreboard Snapshot | Light cool-paper ground (`#F4F5F7`). Date window, send count vs. cohort average, table of every captured send in the window (date, subject, cutoff flag, total score), and the 8-dimension 1-to-5 pip breakdown showing the highest and lowest dimensions. Includes the pre-calibration disclosure line. |
| 3 | Callout 01 | First practitioner observation (e.g., send discipline or above-the-fold hierarchy). Numbered index (`01`), rubric dimension and score, 2 to 3 short sentences, framed crop of the published screenshot with hairline callout markers and leader lines, plus send date and email ID in the footer strip. |
| 4 | Callout 02 | Second observation (e.g., single CTA vs. competing buttons, showing a direct before/after comparison across two sends when the data supports it). Same structured split, annotated screenshot crop(s), and exact automated check detail. |
| 5 | Callout 03 | Third observation (e.g., shipping cutoff placement and live-text execution). Annotated screenshot crop showing exact scroll depth or module position and verbatim copy. |
| 6 | Callout 04 | Fourth observation (e.g., detail catch, technical hygiene pass, or recurring template flaw). Annotated screenshot crop plus check evidence. |
| 7 | Keep vs. Fix Ledger | Two-column editorial table (`Keep` / `Fix`) with 2 concrete items per column so practitioners have a scannable save-worthy summary. Plain numbered rows, no checkmark icons. |
| 8 | Source & CTA | Dark ink ground (`#111318`). Direct URLs to the brand page and active tracker (`inboxteardown.com/brand/<slug>/`, `inboxteardown.com/tracker/christmas-delivery-2026/`), coverage window, `Rubric v1.0 (pre-calibration)` note, and the selected CTA block. |

### Series B: Panel Patterns (8 to 9 Slides)

| Slide | Role | Contents |
|---|---|---|
| 1 | Cover / Hook | Dark ink ground (`#111318`). Eyebrow (`PANEL PATTERNS / NO. 01`), numeric headline (`6 shipping cutoff tactics from 46 retail brands`), date window, and a side-by-side preview crop of two distinct modules from the week. |
| 2 | Panel Baseline | Light cool-paper ground (`#F4F5F7`). Four flat typographic stat cells from the tracker or weekly JSON (e.g., brands promising delivery, brands naming an order-by date, median cutoff date, delivery share of sends) plus methodology note (`Read from email text; image-only text noted separately`). |
| 3 to 7 (or 8) | Tactic 01 to 0N | One tactic per slide (5 to 6 slides). Large monospace index (`01`), concise tactic name, brand name, score badge (`26/40 · SOLID`), framed crop of that brand's published screenshot highlighting the exact tactic module, and 2 sentences explaining the execution detail plus any failed automated check. |
| Final | Reference Ledger & CTA | Dark ink ground (`#111318`). Compact 1-line-per-tactic reference table (tactic, brand, cutoff/detail, score) designed for team saves, followed by the tracker URL (`inboxteardown.com/tracker/...`) and CTA block. |

### One Send (5 Slides)

| Slide | Role | Contents |
|---|---|---|
| 1 | Cover / Hook | Dark ink ground (`#111318`). Eyebrow (`ONE SEND / <DATE>`), score badge (`29/40 · SOLID`), uppercase headline naming the specific pass or fail lesson, 3 headline metrics, `Rubric v1.0, pre-calibration` disclosure, and a cropped preview strip from the published screenshot. |
| 2 | Annotated Screenshot | Light cool-paper ground (`#F4F5F7`, layout `annotated-send`). Full top-half annotated mobile specimen on the left paired with an email dossier on the right: subject and preheader, pass/fail list for the named checks, `A`/`B` annotation legend, and `Rubric v1.0, pre-calibration` disclosure. |
| 3 | Callout 01 | Light ground (`callout-single`). First focused teaching observation with zoomed annotated crop, legend, check evidence box, and `Rubric v1.0, pre-calibration` footer tag. |
| 4 | Callout 02 | Light ground (`callout-single`). Second focused teaching observation (or contrast between passed hygiene and failed mobile layout) with zoomed crop, check evidence box, and `Rubric v1.0, pre-calibration` footer tag. |
| 5 | Takeaway & CTA | Dark ink ground (`#111318`, layout `closing` with `takeaways`). Two concise practitioner takeaway cards grounded in the email's checks, direct URLs to the brand page and board, CTA block, and `Rubric v1.0, pre-calibration` footer note. |

### Tracker Snapshot (5 Slides)

| Slide | Role | Contents |
|---|---|---|
| 1 | Cover / Hook | Dark ink ground (`#111318`). Eyebrow (`TRACKER SNAPSHOT / <WINDOW>`), cohort badge (`46 BRANDS · 492 SENDS`), headline with current tracker count, 3 headline stats, `Rubric v1.0, pre-calibration` disclosure, and a cropped screenshot from the latest day's movement. |
| 2 | Tracker Pulse & Trend | Light cool-paper ground (`#F4F5F7`, layout `tracker-pulse`). 2x2 KPI grid (promises, named order-by dates, median cutoff, delivery share) above a pure HTML/CSS daily progression bar chart (adapts cleanly to weekly board totals after Dec 24). |
| 3 | Category & Cutoff Ledger | Light cool-paper ground (`#F4F5F7`, layout `tracker-table`). 3-column category split strip above a clean editorial table of cutoff dates, send counts, and average scores (with sample size `n` and `Rubric v1.0, pre-calibration` disclosure). |
| 4 | Latest Movement Proof | Light ground (`callout-single`). Annotated published screenshot from the latest tracker movement showing how a real cutoff or delivery promise rendered on mobile, paired with its rubric score and check evidence. |
| 5 | Takeaway & CTA | Dark ink ground (`#111318`, layout `closing` with `takeaways`). Two concrete watchpoints grounded in the tracker totals, direct tracker URL (`inboxteardown.com/tracker/...`), CTA block, and `Rubric v1.0, pre-calibration` disclosure. |

### Presenting Rubric Scores Honestly While Pre-Calibration

Inbox Teardown runs `rubric_version: "1.0"` (pre-calibration). Every episode enforces four score-presentation rules:

1. **Explicit version disclosure**: Both Slide 1 (compact tag) and Slide 2 / Final Slide (footer note) state `Rubric v1.0, pre-calibration`. Scores are framed as structured panel observations, never as universal grades or conversion predictors.
2. **Evidence alongside every number**: Whenever a total or dimension score appears, pair it with the concrete check detail or email evidence that produced it (e.g., `Single main button: fail, 3 of 4 buttons identical` or `Technical hygiene: 5/5, 8 checks passed`).
3. **Band language matches the site**: Use the exact bands from `src/config/rubric.ts` (`Strong` 33 to 40, `Solid` 24 to 32, `Weak` under 24, `Capped` when Trust or Technical hygiene is 1). Never invent letter grades or percentiles.
4. **Image-only transparency**: Following `docs/teardown-pipeline.md`, when a featured email fails the 50-word live-text threshold, never rest a critique on LLM text dimensions (`Copy & voice`, `Call to action`). Cite the automated live-text check and visual screenshot instead, and label the send as image-heavy.

---

## 3. CTA Decision and Tradeoff (Comment-Keyword vs. Direct Site CTA)

Both reference accounts end on a comment-keyword lead magnet. That tactic changes both reach mechanics and brand positioning, so it is left as an owner decision rather than assumed.

| Dimension | Option A: Direct Site CTA (e.g., "Full scorecards at inboxteardown.com/brand/lululemon, link in bio") | Option B: Comment-Keyword Lead Magnet (e.g., "Comment CUTOFF for the 46-brand shipping cutoff table") | Option C: Phased Hybrid (Recommended for 6-episode test) |
|---|---|---|---|
| Algorithmic reach | Lower comment velocity; Instagram does not make caption URLs clickable. | Higher comment count triggers broader feed distribution; DM delivers a clickable link directly. | Establishes an uninflated baseline on Episodes 1 to 3, then isolates the comment-keyword lift on Episodes 4 to 6. |
| Brand voice fit | Matches Quiet Professional positioning with zero growth-hacker friction. | Risks reading like generic influencer lead-gen unless the asset is strictly factual data (a CSV or live table) and copy stays dry. | Preserves voice while testing whether a practitioner data asset earns DMs without hype. |
| Operational overhead | Zero extra tools or social logins. | Needs either manual DM replies (feasible under ~30 comments/post) or a Meta-connected DM tool (ManyChat, paid tier + account auth). | Zero tooling needed for Pilots 1 to 3; manual DM test only if Option C is approved for Episodes 4 to 6. |
| Traffic quality | High intent (only motivated readers tap profile then bio link). | Higher click volume via DM link, mixed with lower-intent freebie seekers. | Measures both intent and click volume side by side. |

**Owner decision**: Use **Option A (Direct Site CTA)** for Pilots 1 to 3, pointing Instagram bio traffic through December to `inboxteardown.com/tracker/christmas-delivery-2026/?utm_source=instagram&utm_medium=social&utm_campaign=carousel` (no `/social` landing page). Comment-keyword testing (Option C) is decided at Episode 4. The closing slide template keeps the CTA block modular so switching at Episode 4 is a single JSON field edit.

---

## 4. Production Pipeline (Design Only; Not Wired)

Nothing in this session modifies `weekly_teardown.sh`, `daily_cron.sh`, `auto_publish.sh`, crontab, or any systemd user unit.

### Repo and Folder Ownership

| Component | Repo | Path | Why Here |
|---|---|---|---|
| Strategy, design system, metrics log | `andrewluxem/inboxteardown` | `docs/social/` | Lives next to `docs/CONTENT-CONTRACT.md` and brand documentation. |
| HTML/CSS slide templates, vendored fonts, Playwright renderer | `andrewluxem/inboxteardown` | `social/templates/` | Shares brand tokens (`src/styles/tokens.css`), font licenses (`@fontsource/*`), Node 22, and Playwright (`devDependencies`) already in this repo. |
| Candidate selector & editorial linter (future) | `andrewluxem/inboxteardown` | `social/scripts/` | Reads published `src/content/scoreboard/`, `src/content/tracker/`, and `src/content/teardowns/` directly from this repo, with optional read-only `--weekly-json` flag pointing to `~/workspace/email-scoreboard/out/weekly/<week>.json`. |
| Episode assets and source logs | `andrewluxem/inboxteardown` | `social/episodes/<slug>/` | Commits rendered PNGs and `carousel.pdf` for the 3 pilots only. In recurring production, git commits only `episode.json`, `slides.md`, `caption.txt`, `sources.md`, `shots.md`, and `images.md`; rendered PNGs and PDFs stay out of git and render on demand. |
| Nightly records, suppression list, weekly stats JSON | `andrewluxem/email-scoreboard` | `out/records/`, `out/weekly/`, `data/suppress.json` | Remains the single upstream data producer (strictly read-only from the social workflow). |

Keeping the entire social pipeline inside `andrewluxem/inboxteardown` avoids adding Node/Playwright render artifacts or image binaries to `email-scoreboard`, keeps the cron checkout untouched, and ensures every slide uses only already-published, redacted site data and Vercel Blob screenshots.

### Weekly Workflow (Post-Sunday Run)

```
Sunday 18:30 MT  weekly_teardown.sh merges weekly post + daily boards are on main
                       |
Monday morning   1. Candidate pull (automated CLI, manual trigger):
                    - Reads last 7 published boards in src/content/scoreboard/
                      plus active tracker in src/content/tracker/
                    - Cross-checks ~/workspace/email-scoreboard/data/suppress.json,
                      Substack domains, and personal-newsletter blocklist
                    - Ranks top 3 Series A brands (2+ notable sends, all shots live)
                      and top 1 Series B tactic cluster (5 to 6 distinct tactics)
                       |
                 2. Draft & asset build (automated CLI):
                    - Downloads published redacted WebPs from Vercel Blob URLs only
                      (hard-fails if any URL host != *.public.blob.vercel-storage.com)
                    - Drafts episode.json, slides.md, caption.txt, sources.md, shots.md
                    - Renders 1080x1350 PNGs, carousel.pdf (LinkedIn document target),
                      and contact-sheet.png via Playwright (Node 22)
                    - Runs vibecode-tells scan, editorial lint (em/en dashes,
                      not-X-but-Y, suppressed-sender strings), a public-copy
                      internals lint (fails on file extensions, snake_case tokens,
                      or whole words jsonl, row, rows, judge, cap in slides or
                      captions), and a number-traceability lint that fails the
                      render if any numeric claim on a slide has no matching row
                      in sources.md
                       |
Monday afternoon 3. Human review gate (mandatory, ~15 to 20 min):
                    - Visual redaction check on every source screenshot (confirm
                      inbox address masked and zero personal info visible)
                    - Review contact-sheet.png for legibility, crop accuracy, and
                      callout alignment
                    - Spot-check factual claims against sources.md
                    - Approve or adjust episode.json and re-render
                       |
Tue / Thu        4. Manual publish to @inboxteardown (Instagram first; export PDF
                    of same slides for LinkedIn document carousel and multi-image
                    post for Threads). Log 48h and 7d metrics.
```

### Guardrails Built Into the Pipeline

- **Zero raw mail access**: The social pipeline never reads `out/raw/` or renders `.eml` files. Every screenshot must come from the published `screenshot` URL on `src/content/scoreboard/*.md`.
- **Public-copy internals render gate**: Fails the render whenever slide or caption text contains a file extension, a `snake_case` token, or any of the whole words `jsonl`, `row`, `rows`, `judge`, or `cap`. Files, scripts, fields, row counts, and scorer internals belong exclusively in `sources.md`.
- **Number-traceability render gate**: A pre-render / post-draft lint parses every number on every slide (counts, scores, averages, KB sizes, pixel positions, dates, ranks, sample sizes) and fails the render unless a matching row exists in `sources.md` naming the board date, record ID, check name, or tracker field.
- **No recurring binary bloat in git**: Rendered PNGs and `carousel.pdf` are committed for the 3 pilots only. For Episode 4 onward, `.gitignore` excludes `social/episodes/*/*.png` and `*.pdf` (or outputs render to a local `dist-social/` staging directory), while `episode.json`, `slides.md`, `caption.txt`, `sources.md`, `shots.md`, and `images.md` stay committed for auditability.
- **Mandatory human redaction sign-off**: `shots.md` records an explicit redaction status (`verified` or `excluded`) for every screenshot before an episode leaves draft status.
- **Blackout window respect**: Never run heavy rendering or git fetches during `00:20 to 01:45`, `06:35 to 07:15`, `13:35 to 14:15` MT, or Sundays `18:30 to 20:00` MT.

---

## 5. Measurement and 6-Episode Decision Rubric

### What to Track

Log metrics in `docs/social/metrics.md` (or `.csv`) at **48 hours** and **7 days** after posting each episode:

| Metric | Source | What It Measures |
|---|---|---|
| Reach and impressions | Instagram Insights | Distribution beyond followers and carousel re-impressions (Instagram re-serves Slide 2 to non-engagers). |
| Saves and Save Rate (`saves / reach`) | Instagram Insights | Practitioner reference value (did they keep it for their next send?). |
| Shares and Share Rate (`shares / reach`) | Instagram Insights | Team-forwarding value (did they send it to a colleague or Slack?). |
| Shares-to-Likes Ratio (`shares / likes`) | Instagram Insights | Signal strength relative to passive likes (Sky Bailey benchmark: ~0.90; target floor for a new niche account: >= 0.30). |
| Profile Visits per 1,000 Reach | Instagram Insights | Intent to inspect `@inboxteardown` beyond a single post. |
| Bio Link Clicks & Site Sessions | Instagram Insights + Vercel Analytics (`?utm_source=instagram&utm_medium=social&utm_campaign=<series>-<no>` on bio link) | Direct traffic delivered to `inboxteardown.com`. |
| Slide-through Retention | Instagram Insights (carousel drop-off) | Whether Slide 1 hook holds attention into Slide 2 and through Slide 7. |
| Production Time (minutes) | Manual log | Sustainability of the weekly cadence. |

### 6-Episode Evaluation Gate (3 Series A + 3 Series B)

Because `@inboxteardown` starts from a small follower base, rate metrics govern format quality while absolute floors verify real traffic.

| Outcome | Trigger After 6 Episodes | Action |
|---|---|---|
| **Keep and scale** | Median `(saves + shares) / reach >= 4.0%` OR median `shares / likes >= 0.30`; median profile visits `>= 20 per 1,000 reach`; measurable `inboxteardown.com` referral sessions on at least 4 of 6 episodes; production time under 45 minutes per episode. | Keep both series at 2/week, cross-post the same PNGs as LinkedIn PDF carousels and Threads posts, and consider automating the Monday candidate pull (still keeping human redaction review). |
| **Change (iterate)** | Engagement rates are solid (`(saves + shares) / reach >= 2.5%`) but site clicks stay near zero; OR one series beats the other by `>= 2x` on save + share rate; OR >60% drop-off happens between Slide 1 and Slide 2. | Run a targeted 4-episode fix: test Option C comment-keyword DM with a real data table if clicks lag, drop the weaker series if one clearly wins, or tighten Slide 1 hooks and crop zoom if early retention lags. |
| **Kill (pause IG carousels)** | Median `(saves + shares) / reach < 1.5%`, median `shares / likes < 0.10`, profile visits `< 8 per 1,000 reach`, AND fewer than 15 total referral visits to `inboxteardown.com` across all 6 episodes combined. | Stop producing Instagram-first carousels. Repurpose the visual template solely for LinkedIn document posts and weekly teardown embeds on the site. |

---

## 6. Resolved Decisions (Recorded 2026-12-09)

1. **CTA choice**: Option A (direct site CTA) for Pilots 1 to 3. Comment-keyword testing (Option C) is decided at Episode 4.
2. **Launch cadence**: 2 episodes per week (Series A Tuesday, Series B Thursday) through Dec 20, then review.
3. **Bio link through December**: `inboxteardown.com/tracker/christmas-delivery-2026/?utm_source=instagram&utm_medium=social&utm_campaign=carousel`. No `/social` page.
4. **Episode binaries in git**: Commit rendered PNGs and `carousel.pdf` for the 3 pilots only. In recurring production, rendered PNGs stay out of git; commit `episode.json`, copy, `sources.md`, `shots.md`, and `images.md`.
5. **Cross-posting**: Render a LinkedIn document carousel (`carousel.pdf`) for each pilot to post after Instagram. Threads waits for the 6-episode gate.
6. **Daily format rotation (changeable)**: Mon = Panel Patterns (from Sunday's weekly teardown); Tue/Thu/Sat = Scored Brand File (brand with 3+ published sends in last 7 days, all shots passing redaction); Wed/Fri = One Send (5 slides, highest-teaching email on latest board); Sun = Tracker Snapshot (5 slides, Christmas delivery tracker through Dec 24, then weekly board totals until the next tracker starts). 7-day cross-format brand cooldown tracked in `social/daily/history.json`. Daily production commits text files only under `social/episodes/daily/YYYY-MM-DD-<slug>/`; PNGs and PDFs stay out of git.
