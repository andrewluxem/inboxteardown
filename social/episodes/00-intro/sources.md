# Sources: @inboxteardown Intro Carousel (`00-intro`)

Every number, methodology description, rubric label, and check detail traces directly to `andrewluxem/inboxteardown` site main (through board `2026-12-09`). Scores use `rubric_version: "1.0"` (pre-calibration). Suppressed senders, Substack senders, and personal newsletters are excluded.

## Site-Wide Live Counts (Slides 1, 5, 6, Caption, Bio, LinkedIn)

| Claim / Number | Source File | Exact Field / Computation |
|---|---|---|
| `116` tracked brands (active 30-day window) | `src/lib/content.ts`, `src/lib/brands.ts`, `src/content/scoreboard/*.md` | `getTrackedBrands()` -> `brandPages(all, end)` for 30-day send window `2026-11-09` to `2026-12-08` (`windowEnd = 2026-12-08`, `FREE_WINDOW_DAYS = 30`): `116` unique `brand_slug`s with live brand pages. |
| `123` all-time published brands | `src/content/scoreboard/*.md` | Distinct `brand_slug` values across all 55 published board files (`2026-10-13.md` to `2026-12-09.md`). |
| `55` published daily boards | `src/content/scoreboard/*.md` | File count in `src/content/scoreboard/*.md` from `2026-10-13.md` through `2026-12-09.md`. |
| `58` calendar days running (`Oct 13, 2026` to `Dec 9, 2026`) | `src/content/scoreboard/*.md` | Inclusive calendar span `(2026-12-09 - 2026-10-13) + 1 = 58` days. |
| `3,223` published scored emails | `src/content/scoreboard/*.md` | Total entries across `emails[]` in all 55 published board files. |
| `3,110` published redacted screenshots (`96.5%`) | `src/content/scoreboard/*.md` | Entries with non-null `screenshot` URL across all 55 published board files: `3110 / 3223 = 96.49%`. |
| `6` weekly teardowns published | `src/content/teardowns/*.md` | 6 published files: `2026-11-01-week-of-2026-10-25.md` through `2026-12-06-week-of-2026-11-29.md`. |
| Christmas Delivery Tracker: `46` brands, `17` promises, `10` order-by dates, `Dec 17` lower median cutoff, `492` sends Dec 1 to Dec 8 | `src/content/tracker/christmas-delivery-2026.md` | `cohort_size: 46`, `updated_at: 2026-12-09T08:14:06Z`, `days[7].promised_cumulative: 17`, `days[7].order_by_cumulative: 10`, sum `days[].sends = 492`, 5th of 10 sorted standard order-by dates = `Dec 17` (`ZALES`). |

## Site Methodology, Rubric, and Contact Wording (Slides 1, 2, 4, 6, Optional Slide 7)

| Element | Source Page | Exact Site Text / Fields |
|---|---|---|
| One-line description | `src/config/site.ts:23` | `Yesterday's marketing email, scored on a public rubric every morning.` |
| Dedicated inbox & commentary | `src/content/pages/privacy.md:38` | `A dedicated inbox subscribes to brands' public marketing email. The scores on this site are commentary on that email.` |
| Coverage window | `src/content/pages/methodology.md:10` | `Each morning's scoreboard covers the marketing email sent the previous calendar day, from midnight to midnight Mountain Time (America/Denver).` |
| Automated checks & check ceilings | `src/content/pages/methodology.md:99,109` | `Some of the score comes from automated checks that give the same answer every time. Each scorecard lists them under Automated checks with one of three results: pass, fail, or not verified.` / `A failed check does not subtract points. It sets the highest score a dimension can get, and the dimension's score is the lower of the model's level and that ceiling.` |
| Judgment wording | `src/content/pages/methodology.md:101` | `The rest is judgment, made by an AI language model. It reads the email's visible text line by line, along with measurements from a phone-sized rendering of the email: where the main button sits, font sizes, and how much of the email is live text rather than images. It does not look at the images themselves. For each dimension it picks one of the five written levels above and names the line of the email that supports it.` |
| Screenshots & redaction | `src/content/pages/methodology.md:151-153` | `Each screenshot is taken from the copy of the email we received, at phone width (375px).` / `Personal details are covered rather than the screenshot being left out... covered with a solid box in the email's background color. Nothing is blurred.` |
| 8 dimension labels | `src/config/rubric.ts:5-14` & `src/content/pages/methodology.md:16-23` | `Subject & preheader`, `Clarity`, `Design & hierarchy`, `Copy & voice`, `Call to action`, `Relevance`, `Trust`, `Technical hygiene`. |
| Pre-calibration definition | `src/content/pages/methodology.md:12` | `These scores are pre-calibration. Rubric 1.0 is a first version: the level descriptions below have not yet been checked against a panel of human ratings, and they may be reworded once they are. Calibration is planned for after launch, and there is no date for it yet. Every published score keeps the rubric version it was scored under, and a published score is never changed silently.` |
| Bands & capping rule | `src/content/pages/methodology.md:89,93` | `A total of 33 to 40 is Strong, 24 to 32 is Solid, and anything under 24 is Weak.` / `A score of 1 on Trust or on Technical hygiene caps the email, whatever its total.` |
| Independence & contact email | `src/components/Footer.astro:7-8`, `src/config/site.ts:7`, `src/content/pages/methodology.md:159,169` | `Scores are commentary on publicly received marketing email. Not affiliated with any brand scored. Corrections: support@inboxteardown.com` / `We reply to rescore requests within 3 business days.` |
| About page check (Optional Slide 7) | `src/content/pages/`, `src/pages/` | No `/about` page exists on `inboxteardown.com` as of `2026-12-09`; only `methodology.md` and `privacy.md` exist. Optional Slide 7 adds zero unverified biographical lines about Andrew Luxem. |

## Featured Published Scorecards (Slides 1, 2, 3, 5)

| Record ID | Board File | Exact Score & Checks |
|---|---|---|
| `2026-12-09-lululemon-1` (`lululemon`, sent `2026-12-08T17:52:58-06:00`) | `src/content/scoreboard/2026-12-09.md` | Subject: `What’s new: luxe Softy Suedey sets`. Preheader: `Bring a little warmth to their practice.` Total: `29/40` (`Solid`): `subject_preheader: 4`, `offer_clarity: 3`, `design_hierarchy: 3`, `copy_voice: 4`, `cta: 3`, `personalization: 3`, `trust: 4`, `technical_hygiene: 5`. Pass: `HTML size` (`92KB`, under `102KB`), `Phone width` (`375px`), `Body text size` (`16px` median), `Main button position` (`662px`, within `667px`). Fail: `Single main button` (`3 of 4 buttons look identical`). |
| `2026-12-09-quince-2` (`Quince`, sent `2026-12-09T01:30:11+00:00`) | `src/content/scoreboard/2026-12-09.md` & `src/content/tracker/christmas-delivery-2026.md` | Subject: `The iconic holiday pear box is here`. Score: `26/40` (`Solid`). Top bar shows `ORDER BY 12/16 FOR DELIVERY BY 12/24` (`first_order_by: 2026-12-08`). |
