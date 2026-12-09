# Sources: Tracker Snapshot, No. 01 (Christmas Delivery 2026, through Dec 8)

Every number, date, category count, and score traces to `src/content/tracker/christmas-delivery-2026.md`, `src/content/scoreboard/2026-12-09.md`, and read-only `~/workspace/email-scoreboard/out/records/delivery.jsonl`. Scores use `rubric_version: "1.0"` (pre-calibration). Suppressed senders, Substack senders, and personal newsletters are excluded.

## Tracker Cohort & Daily Series (Slides 1, 2, 5)

| Claim / Number | Source File | Exact Field / Value |
|---|---|---|
| `46` tracked retail brands; cohort frozen `2026-12-04`; updated `2026-12-09` | `src/content/tracker/christmas-delivery-2026.md` | `cohort_size: 46`, `cohort_frozen: 2026-12-04`, `updated_at: 2026-12-09T08:14:06Z` |
| Daily cumulative promises (`3, 6, 8, 13, 15, 15, 15, 17`) | `src/content/tracker/christmas-delivery-2026.md` | `days[0..7].promised_cumulative` for `2026-12-01` to `2026-12-08`; `+2` on Dec 8 (`L.L.Bean`, `QVC` both have `first_promise: 2026-12-08`) |
| Daily delivery sends (`2, 5, 7, 12, 15, 13, 9, 16`); `79 / 492` (`16.1%`); Dec 8 `16 / 57` (`28.1%`) | `src/content/tracker/christmas-delivery-2026.md` | Sum `days[].delivery_sends = 79`; sum `days[].sends = 78+60+53+64+62+63+55+57 = 492`; `79/492 = 16.06%`; Dec 8 `16/57 = 28.07%` |
| `10 / 46` named general order-by dates (`+1` on Dec 8); `2` custom-only; `29 / 46` (`63.0%`) silent | `src/content/tracker/christmas-delivery-2026.md` | `days[7].order_by_cumulative: 10` (`days[6]: 9`; `Quince` has `first_order_by: 2026-12-08`); personalized-only brands: `JARED Jewelers`, `L.L.Bean`; `46 - 17 = 29` (`29/46 = 63.04%`) |
| Lower median `Dec 17`, range `Dec 11` to `Dec 23` (13 days inclusive), USPS ref `Dec 19` | `src/content/tracker/christmas-delivery-2026.md` & `docs/CONTENT-CONTRACT.md` | Sorted 10 non-personalized order-by dates: Dec 11 (Lola Blankets), Dec 15 (Purple), Dec 16 (Our Place), Dec 16 (Quince), **Dec 17 (ZALES)**, Dec 18 (DICK'S Sporting Goods), Dec 19 (Williams Sonoma), Dec 21 (Aerie), Dec 21 (lululemon), Dec 23 (KAY). Lower median = 5th of 10 = Dec 17. Span Dec 11 to Dec 23 = 13 calendar days. |

## Category Split & Brand Averages (Slide 3)

| Claim / Number | Source File | Exact Field / Value |
|---|---|---|
| Home `4 / 11` (`36%`), Ecommerce `3 / 11` (`27%`), Fashion `3 / 24` (`13%`) | `src/content/tracker/christmas-delivery-2026.md` | `categories`: `home` (`brands: 11, order_by: 4`, `36.4%`), `ecommerce` (`brands: 11, order_by: 3`, `27.3%`), `fashion` (`brands: 24, order_by: 3`, `12.5%`) |
| All 10 general order-by brand rows (`delivery_sends` = `n`, `avg_score`) | `src/content/tracker/christmas-delivery-2026.md` | `Lola Blankets` (`2026-12-11`, `n=1`, `29.0`), `Purple` (`2026-12-15`, `n=9`, `27.4`), `Our Place` (`2026-12-16`, `n=5`, `23.4`), `Quince` (`2026-12-16`, `n=10`, `24.0`), `ZALES` (`2026-12-17`, `n=5`, `26.6`), `DICK'S Sporting Goods` (`2026-12-18`, `n=15`, `23.9`), `Williams Sonoma` (`2026-12-19`, `n=14`, `25.1`), `Aerie` (`2026-12-21`, `n=4`, `22.8`), `lululemon` (`2026-12-21`, `n=3`, `30.3`), `KAY` (`2026-12-23`, `n=3`, `25.3`) |

## Featured Movement Email (Slides 1, 4, 5)

| Field | Source File | Exact Value |
|---|---|---|
| `2026-12-09-quince-2` (`Quince`, sent `2026-12-09T01:30:11+00:00` = `2026-12-08` MT) | `src/content/scoreboard/2026-12-09.md` | Subject: `The iconic holiday pear box is here`. Score: `26/40` (`Solid`): `subject_preheader: 5`, `offer_clarity: 4`, `design_hierarchy: 2`, `copy_voice: 3`, `cta: 3`, `personalization: 3`, `trust: 4`, `technical_hygiene: 2`. |
| Checks on `2026-12-09-quince-2` | `src/content/scoreboard/2026-12-09.md` | Fail: `HTML size` (`The HTML is 136KB, over Gmail's 102KB limit, so Gmail clips the email.`). Pass: `Phone width` (`375px`), `Plain-text version`, `Live text (design)` (`108 words`). |
| Delivery extraction on `2026-12-09-quince-2` | `~/workspace/email-scoreboard/out/records/delivery.jsonl` | `order_by: [{date: "2026-12-16", field: "alt", personalized: false, text: "ORDER BY"}]`, `promise: {family: "arrive", field: "alt"}`. |
