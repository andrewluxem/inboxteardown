# Sources: Scored Brand File, No. 01 (lululemon)

Every factual claim, number, quote, and score in this episode traces to published site files in `andrewluxem/inboxteardown` and read-only delivery records in `~/workspace/email-scoreboard/out/records/delivery.jsonl`. Scores use `rubric_version: "1.0"` (pre-calibration). All suppressed senders (`data/suppress.json`, Substack domains, personal newsletters) are excluded.

## Tracker & Cohort Claims

| Claim | Source File | Exact Field / Value |
|---|---|---|
| 46 tracked retail brands in Christmas cohort | `src/content/tracker/christmas-delivery-2026.md` | `cohort_size: 46`, `cohort_frozen: 2026-12-04`, `updated_at: 2026-12-09T08:14:06Z` |
| 492 cohort emails Dec 1 to Dec 8 (avg 10.7 per brand) | `src/content/tracker/christmas-delivery-2026.md` | Sum of `days[].sends` (`78+60+53+64+62+63+55+57 = 492`); `492 / 46 = 10.696` |
| 17 of 46 brands promised Christmas delivery; 10 named an order-by date | `src/content/tracker/christmas-delivery-2026.md` | `days[7]` (`2026-12-08`): `promised_cumulative: 17`, `order_by_cumulative: 10` |
| lululemon leads all 17 delivery brands at `30.3/40` avg | `src/content/tracker/christmas-delivery-2026.md` | `brands[]` entry `lululemon`: `delivery_sends: 3`, `avg_score: 30.3` (next highest: JARED Jewelers `29.0`, Lola Blankets `29.0`) |
| Stated cutoff: Dec 21, `11:59pm PCT` | `src/content/tracker/christmas-delivery-2026.md` & `out/records/delivery.jsonl` | `order_by: [{ date: 2026-12-21, tier: "unknown", first_seen: 2026-12-01, time: "11:59pm PCT" }]` |

## Per-Email Records (All 4 Published lululemon Sends, Dec 1 to Dec 8, 2026)

| Claim / Slide Ref | Board Date | Record ID | Subject Line | Sent At | Total & Key Dimension / Check Evidence |
|---|---|---|---|---|---|
| Slide 1, 2, 3, 5, 6, 7: Dec 1 Tumbled Fleece send (`31/40`, cutoff `Dec 21 at 11:59pm PCT`, Technical hygiene `5/5`) | `2026-12-02` (`src/content/scoreboard/2026-12-02.md`) | `2026-12-02-lululemon-1` | `New and gift worthy: Tumbled Fleece` | `2026-12-01T11:38:49-06:00` | `31/40` (Solid): `subject_preheader: 4`, `offer_clarity: 4`, `design_hierarchy: 3`, `copy_voice: 4`, `cta: 4`, `personalization: 3`, `trust: 4`, `technical_hygiene: 5` (`8 passed, 1 unverified`). Preheader: `Warmth that goes easy on them.` |
| Slide 2, 7: Dec 2 Gift Guide send (`27/40`, no cutoff, failed `Main button position` and `Single main button`) | `2026-12-03` (`src/content/scoreboard/2026-12-03.md`) | `2026-12-03-lululemon-1` | `Thoughtful gifts for lasting feelings` | `2026-12-02T14:05:09-06:00` | `27/40` (Solid): `subject_preheader: 3`, `offer_clarity: 3`, `design_hierarchy: 3`, `copy_voice: 3`, `cta: 3`, `personalization: 2`, `trust: 5`, `technical_hygiene: 5`. Fails: `Main button position` (`1198px down, below the first phone screen (667px)`); `Single main button` (`3 of 3 buttons look identical`). |
| Slide 2, 4, 6, 7: Dec 3 Fleece send (`31/40`, single red hero button, CTA `4/5`, cutoff `Dec 21 at 11:59pm PCT`) | `2026-12-04` (`src/content/scoreboard/2026-12-04.md`) | `2026-12-04-lululemon-1` | `What’s new: fleece to get wrapped up in` | `2026-12-03T15:49:02-06:00` | `31/40` (Solid): `subject_preheader: 4`, `offer_clarity: 3`, `design_hierarchy: 3`, `copy_voice: 4`, `cta: 4`, `personalization: 3`, `trust: 5`, `technical_hygiene: 5` (`8 passed, 1 unverified`). Preheader: `Plush comfort with room to move.` |
| Slide 2, 4, 5, 6, 7: Dec 8 Softy Suedey send (`29/40`, competing red buttons, CTA `3/5`, cutoff `Dec 21 at 11:59pm PCT`) | `2026-12-09` (`src/content/scoreboard/2026-12-09.md`) | `2026-12-09-lululemon-1` | `What’s new: luxe Softy Suedey sets` | `2026-12-08T17:52:58-06:00` | `29/40` (Solid): `subject_preheader: 4`, `offer_clarity: 3`, `design_hierarchy: 3`, `copy_voice: 4`, `cta: 3`, `personalization: 3`, `trust: 4`, `technical_hygiene: 5` (`8 passed, 1 unverified`). Fail: `Single main button` (`3 of 4 buttons look identical, so none stands out as the main one`). Preheader: `Bring a little warmth to their practice.` |

## Computed Averages (Slide 2)

Computed strictly over the 3 Christmas cutoff sends (`2026-12-02-lululemon-1`, `2026-12-04-lululemon-1`, `2026-12-09-lululemon-1`):

- Total: `(31 + 31 + 29) / 3 = 30.33` -> `30.3/40`
- Technical hygiene: `(5 + 5 + 5) / 3 = 5.0`
- Trust: `(4 + 5 + 4) / 3 = 4.3`
- Subject & preheader: `(4 + 4 + 4) / 3 = 4.0`
- Copy & voice: `(4 + 4 + 4) / 3 = 4.0`
- Call to action: `(4 + 4 + 3) / 3 = 3.7`
- Clarity: `(4 + 3 + 3) / 3 = 3.3`
- Design & hierarchy: `(3 + 3 + 3) / 3 = 3.0`
- Relevance: `(3 + 3 + 3) / 3 = 3.0`

## Visual Measurements Verified Directly on Published Screenshots

- `2026-12-02-lululemon-1.webp`: `375 x 3984 px`. Cutoff module image starts at `y = 2930 px`; `"Get your gifts in time."` heading starts at `y = 3165 px` (~79.4% of total height). Verbatim text: `"Time is running out for holiday shipping. Order gifts by Dec. 21 at 11:59pm PCT to get them by Dec. 24."`
- `2026-12-04-lululemon-1.webp`: `375 x 4487 px`. Single hero red pill (`"Shop What's New"`) sits at `y = 615 to 680 px`. Same `"Dec. 21 at 11:59pm PCT"` cutoff module appears above the footer.
- `2026-12-09-lululemon-1.webp`: `375 x 4957 px`. Two stacked identical red hero pills (`"Shop What's New"` and `"Shop Yoga"`) sit at `y = 656 to 788 px`. Cutoff module image starts at `y = 3875 px`; `"Get your gifts in time."` heading starts at `y = 4135 px` (~83.4% of total height). Verbatim text repeats `"11:59pm PCT"`.
