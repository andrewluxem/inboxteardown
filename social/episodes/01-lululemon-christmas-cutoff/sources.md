# Sources: Scored Brand File, No. 01 (lululemon)

Every factual claim, number, quote, check result, and score in this episode traces to published site files in `andrewluxem/inboxteardown` and read-only delivery records in `~/workspace/email-scoreboard/out/records/delivery.jsonl`. Scores use `rubric_version: "1.0"` (pre-calibration). All suppressed senders (`data/suppress.json`, Substack domains, personal newsletters) are excluded.

## Tracker & Cohort Claims

| Claim / Number on Slide | Source File | Exact Field / Value |
|---|---|---|
| `46` tracked retail brands | `src/content/tracker/christmas-delivery-2026.md` | `cohort_size: 46`, `cohort_frozen: 2026-12-04`, `updated_at: 2026-12-09T08:14:06Z` |
| `492` cohort sends Dec 1 to 8; `10.7` avg per brand | `src/content/tracker/christmas-delivery-2026.md` | Sum of `days[].sends` (`78+60+53+64+62+63+55+57 = 492`); `492 / 46 = 10.696` |
| `17` brands with a delivery promise; `10` named order-by dates | `src/content/tracker/christmas-delivery-2026.md` | `days[7]` (`2026-12-08`): `promised_cumulative: 17`, `order_by_cumulative: 10` |
| `30.3/40` avg, `#1 of 17` delivery promises (`n=3`) | `src/content/tracker/christmas-delivery-2026.md` | `brands[]` entry `lululemon`: `delivery_sends: 3`, `avg_score: 30.3` (next highest: JARED Jewelers `29.0`, Lola Blankets `29.0`) |
| `Dec 21`, `"11:59pm PCT"` nonstandard time zone | `src/content/tracker/christmas-delivery-2026.md` & `out/records/delivery.jsonl` | `order_by: [{ date: 2026-12-21, tier: "unknown", first_seen: 2026-12-01, time: "11:59pm PCT" }]` |

## Per-Email Records and Automated Check Rows (All 4 Published Sends, Dec 1 to Dec 8, 2026)

| Board Date | Record ID | Subject Line | Sent At | Total & Dimensions | Exact Automated Check Rows Cited |
|---|---|---|---|---|---|
| `2026-12-02` | `2026-12-02-lululemon-1` | `New and gift worthy: Tumbled Fleece` | `2026-12-01T11:38:49-06:00` | `31/40` (Solid): subj `4`, clarity `4`, design `3`, copy `4`, cta `4`, rel `3`, trust `4`, hygiene `5` | `HTML size`: pass (`The HTML is 83KB, under Gmail's 102KB clipping limit.`); `Plain-text version`: pass (`A plain-text version is included.`); `Phone width`: pass (`fits a 375px phone screen.`); `Live text (design)`: pass (`About 154 words of live text.`); `Main button position`: pass (`starts 662px down, within the first phone screen (667px).`); `Single main button`: pass (`2 buttons; no group of identical-looking buttons.`); `One-click unsubscribe`: pass (`RFC 8058`). |
| `2026-12-03` | `2026-12-03-lululemon-1` | `Thoughtful gifts for lasting feelings` | `2026-12-02T14:05:09-06:00` | `27/40` (Solid): subj `3`, clarity `3`, design `3`, copy `3`, cta `3`, rel `2`, trust `5`, hygiene `5` | `HTML size`: pass (`80KB, under Gmail's 102KB clipping limit.`); `Plain-text version`: pass; `Phone width`: pass (`375px`); `Main button position`: fail (`starts 1198px down, below the first phone screen (667px).`); `Single main button`: fail (`3 of 3 buttons look identical`). |
| `2026-12-04` | `2026-12-04-lululemon-1` | `What’s new: fleece to get wrapped up in` | `2026-12-03T15:49:02-06:00` | `31/40` (Solid): subj `4`, clarity `3`, design `3`, copy `4`, cta `4`, rel `3`, trust `5`, hygiene `5` | `HTML size`: pass (`83KB, under Gmail's 102KB clipping limit.`); `Plain-text version`: pass; `Phone width`: pass (`375px`); `Live text (design)`: pass (`About 153 words of live text.`); `Main button position`: pass (`starts 620px down, within the first phone screen (667px).`); `Single main button`: pass (`1 button; no group of identical-looking buttons.`). |
| `2026-12-09` | `2026-12-09-lululemon-1` | `What’s new: luxe Softy Suedey sets` | `2026-12-08T17:52:58-06:00` | `29/40` (Solid): subj `4`, clarity `3`, design `3`, copy `4`, cta `3`, rel `3`, trust `4`, hygiene `5` | `HTML size`: pass (`92KB, under Gmail's 102KB clipping limit.`); `Plain-text version`: pass; `Phone width`: pass (`375px`); `Live text (design)`: pass (`About 187 words of live text.`); `Main button position`: pass (`starts 662px down, within the first phone screen (667px).`); `Single main button`: fail (`3 of 4 buttons look identical, so none stands out as the main one`). Note: `Trust` also moved `5` to `4` between Dec 3 and Dec 8. |

## Complete 8-Dimension Averages (3 Cutoff Sends; Slide 2 Shows Top 2 & Bottom 2)

| Dimension | Dec 1 | Dec 3 | Dec 8 | 3-Send Average |
|---|---|---|---|---|
| Technical hygiene | 5 | 5 | 5 | `5.0` |
| Trust | 4 | 5 | 4 | `4.3` |
| Subject & preheader | 4 | 4 | 4 | `4.0` |
| Copy & voice | 4 | 4 | 4 | `4.0` |
| Call to action | 4 | 4 | 3 | `3.7` |
| Clarity | 4 | 3 | 3 | `3.3` |
| Design & hierarchy | 3 | 3 | 3 | `3.0` |
| Relevance | 3 | 3 | 3 | `3.0` |
| **Total** | **31** | **31** | **29** | **`30.3`** |

## Visual Measurements on Published Screenshots

- `2026-12-02-lululemon-1.webp`: `375 x 3984 px`. Secondary `"See all"` button near `y = 2800 px`; cutoff module image starts at `y = 2930 px`; `"Get your gifts in time."` heading starts at `y = 3165 px` (`~79%` of total height). Verbatim quote: `"Order gifts by Dec. 21 at 11:59pm PCT to get them by Dec. 24."`
- `2026-12-04-lululemon-1.webp`: `375 x 4487 px`. Single hero red pill (`"Shop What's New"`) starts at `620 px` (`Main button position` check). Same `"11:59pm PCT"` line appears above footer.
- `2026-12-09-lululemon-1.webp`: `375 x 4957 px`. Two stacked identical red hero pills (`"Shop What's New"` and `"Shop Yoga"`) start at `662 px`. Cutoff module image starts past `3,800 px` (`y = 3875 px`); heading at `y = 4135 px`; repeats `"11:59pm PCT"`.
