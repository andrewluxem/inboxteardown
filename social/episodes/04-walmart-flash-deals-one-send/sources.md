# Sources: One Send, No. 01 (Walmart Flash Deals, 2026-12-09)

Every number, dimension score, and automated check traces directly to the published board `src/content/scoreboard/2026-12-09.md` (send ID `2026-12-09-walmart-1`). Scores use `rubric_version: "1.0"` (pre-calibration). Suppressed senders, Substack senders, and personal newsletters are excluded.

## Board & Email Metadata (Slides 1 to 5)

| Claim / Number | Source File | Exact Field / Value |
|---|---|---|
| `65` published sends on board `2026-12-09` | `src/content/scoreboard/2026-12-09.md` | `emails.length = 65`, `date: 2026-12-09`, `rubric_version: "1.0"` |
| Brand `Walmart`, sent `2026-12-08`, ID `2026-12-09-walmart-1` | `src/content/scoreboard/2026-12-09.md` | `id: "2026-12-09-walmart-1"`, `brand: "Walmart"`, `brand_slug: "walmart"`, `sent_at: "2026-12-08T13:15:46+00:00"` |
| Subject & preheader | `src/content/scoreboard/2026-12-09.md` | `subject: "⚡🛍️ New Flash Deals are live!"`, `preheader: "Up to 65% off toys, tech, fragrances & more."` |
| Total score `29/40` (`Solid`) | `src/content/scoreboard/2026-12-09.md` | Sum of 8 `dimensions`: `subject_preheader: 5`, `offer_clarity: 4`, `design_hierarchy: 2`, `copy_voice: 3`, `cta: 3`, `personalization: 3`, `trust: 4`, `technical_hygiene: 5` = `29/40` (`Solid`, 24 to 32) |

## Named Automated Checks (Slides 1 to 5)

| Check Name | Result | Exact Detail in `src/content/scoreboard/2026-12-09.md` |
|---|---|---|
| `HTML size` | `pass` | `The HTML is 66KB, under Gmail's 102KB clipping limit.` |
| `Phone width` | `pass` | `The email fits a 375px phone screen.` |
| `Plain-text version` | `pass` | `A plain-text version is included.` |
| `Live text (design)` | `pass` | `About 177 words of live text.` |
| `One-click unsubscribe` | `pass` | `One-click unsubscribe is supported (RFC 8058).` |
| `DMARC alignment` | `pass` | `DMARC passed` (`technical_hygiene: 5`, `all hygiene checks passed`) |
| `Single main button` | `fail` | `8 of 8 buttons look identical, so none stands out as the main one: “Everyday essentials”, “Home”, “Electronics”, “Fashion”, “Today-only Flash Deals”, “New to Flash Deals”.` |
| `Main button position` | `fail` | `Main button “Shop all” starts 2932px down, below the first phone screen (667px).` |
| `Body text size` | `fail` | `Body text is 12px on a phone (median; smallest 10px; 59% under 14px; footer not counted).` |

## Check Thresholds Cited (Slide 5)

| Check Name | Threshold / Rule | Source File |
|---|---|---|
| `Main button position` | First phone screen ceiling `667px` (`<= 667px` passes; failure sets Design & hierarchy ceiling at `3/5`) | `src/content/pages/methodology.md:127` & `2026-12-09.md` |
| `Single main button` | No group of identical-looking buttons competing to be the main one (failure sets Design & hierarchy ceiling at `3/5`) | `src/content/pages/methodology.md:128` & `2026-12-09.md` |
| `Body text size` | `>= 13px` median body text on a phone (`< 13px` fails; failure sets Design & hierarchy ceiling at `3/5`) | `src/content/pages/methodology.md:129` |

## Suppression Verification

- Cross-checked `walmart` against `~/workspace/email-scoreboard/data/suppress.json`: not listed; not on `substack.com`; retail brand tracked on `inboxteardown.com/brand/walmart/`.
