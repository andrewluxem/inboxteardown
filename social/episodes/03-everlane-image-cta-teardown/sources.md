# Sources: Scored Brand File, No. 02 (Everlane)

Every claim, number, check count, and score traces to published daily boards (`src/content/scoreboard/2026-12-02.md` through `2026-12-09.md`) and `src/content/tracker/christmas-delivery-2026.md`. Scores use `rubric_version: "1.0"` (pre-calibration). All suppressed senders are excluded.

## Cohort & 24-Send Aggregate Claims (Slides 1, 2, 4, 6, 7)

| Claim / Number | Source | Exact Value |
|---|---|---|
| `46` tracked brands; `10.7` cohort avg sends Dec 1 to 8 | `src/content/tracker/christmas-delivery-2026.md` | `cohort_size: 46`; `sum(days[].sends) = 492`; `492 / 46 = 10.7` |
| `24` Everlane sends (boards Dec 2 to Dec 9); avg `28.5/40`, range `26` to `31` | `src/content/scoreboard/2026-12-02.md` to `2026-12-09.md` | 24 rows with `brand_slug: everlane`; mean total `28.54`, min `26`, max `31` |
| `Main button position`: failed `24 / 24` (`842px` to `2,661px` down, >`667px`) | `checks[]` across all 24 `everlane` rows | 24 of 24 `result: fail`; measured start range `842px` to `2,661px` |
| `Body text size`: failed `22 / 24` | `checks[]` across all 24 `everlane` rows | 22 of 24 `result: fail` |
| `HTML size`: passed `24 / 24` (`46KB` to `66KB`, under `102KB`) | `checks[]` across all 24 `everlane` rows | 24 of 24 `result: pass`; measured size range `46KB` to `66KB` |
| `Phone width`, `Plain-text version`, `One-click unsubscribe`: passed `24 / 24` | `checks[]` across all 24 `everlane` rows | 24 of 24 `result: pass` (`375px`, plain-text included, RFC 8058) |
| `0` Christmas delivery promises in text | `src/content/tracker/christmas-delivery-2026.md` & `out/records/delivery.jsonl` | `everlane` absent from `brands[]` in `christmas-delivery-2026.md` (`0` delivery promises Dec 1 to 8) |
| Both `Main button position` and `Body text size` feed `Design & hierarchy` (`3/5` cap) | `~/workspace/email-scoreboard/score_inbox.py` (read-only) & `src/content/scoreboard/2026-12-09.md` | `DESIGN_CEILINGS` (`score_inbox.py:961-966`) sets `"cta_below_fold": 3` (`primary_cta_above_fold` -> `Main button position`, lines `1779-1784`) and `"small_body_font": 3` (`body_font_readable` -> `Body text size`, lines `1797-1808`) on `design_hierarchy`, and passes `design_facts` + `failed_checks` to the judge (lines `2651-2656`, `3700-3707`). Example note on `2026-12-09-everlane-3`: `score: 2`, `source: both`, `(within the 3/5 cap set by: Body text is smaller than 13px on a phone)`. |

## Complete 8-Dimension Averages Across All 24 Sends (Slide 2 Shows Top 3 & Bottom 1)

| Dimension | 24-Send Average |
|---|---|
| Technical hygiene | `5.0` |
| Trust | `4.7` |
| Subject & preheader | `4.1` |
| Clarity | `3.8` |
| Copy & voice | `3.0` |
| Call to action | `3.0` |
| Relevance | `3.0` |
| Design & hierarchy | `2.0` |
| **Total** | **`28.5`** |

## Featured Sample Emails (Slides 1 to 6)

| Board Date | Record ID | Subject Line | Sent At | Total & Key Check Details |
|---|---|---|---|---|
| `2026-12-02` | `2026-12-02-everlane-1` | `50% Off Our Favorites` | `2026-12-01T17:00:21+00:00` | `28/40` (Solid): subj `4`, clarity `3`, design `2`, copy `4`, cta `3`, rel `3`, trust `4`, hygiene `5`. `HTML size`: pass (`58KB`); `Main button position`: fail (`Shop Women` starts `1909px` down); `Single main button`: pass (`0 buttons`); `Body text size`: fail (`12px` median, `59%` <14px). |
| `2026-12-02` | `2026-12-02-everlane-2` | `A Better Future for Cashmere` | `2026-12-01` (UTC) | `26/40` (Solid): `Main button position`: fail (`2495px` down); `Body text size`: fail (`12px` median, `71%` <14px). |
| `2026-12-05` | `2026-12-05-everlane-3` | `40% Off Gifts They’ll Keep` | `2026-12-05T02:01:43+00:00` | `30/40` (Solid): subj `5`, clarity `4`, design `2`, copy `3`, cta `3`, rel `3`, trust `5`, hygiene `5`. `HTML size`: pass (`66KB`); `Main button position`: fail (`Shop Women` starts `1593px` down); `Single main button`: pass (`0 buttons`); `Body text size`: fail (`12px` median, `88%` <14px). |
| `2026-12-09` | `2026-12-09-everlane-3` | `The Coat They Want 40% Off` | `2026-12-09T02:00:48+00:00` | `29/40` (Solid): subj `4`, clarity `4`, design `2`, copy `3`, cta `3`, rel `3`, trust `5`, hygiene `5`. `HTML size`: pass (`59KB`); `Main button position`: fail (`Shop Women` starts `1565px` down); `Single main button`: pass (`0 buttons`); `Body text size`: fail (`12px` median, `81%` <14px). |
