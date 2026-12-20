# Sources & Claim Traceability — 2026-12-20 Tracker Snapshot

Every count, percentage, date, cutoff, score, automated check result, and threshold in `episode.json`, `slides.md`, and `caption.txt` traces to the exact files and fields below.

## 1. Cohort & Tracker Totals (`tracker/christmas-delivery-2026.md`)

| Claim | Value | Exact Source |
|---|---|---|
| Tracker slug & title | `christmas-delivery-2026` ("Get It In Time for Christmas 2026") | `tracker/christmas-delivery-2026.md` frontmatter `slug`, `title` |
| Cohort size & freeze date | 46 brands, frozen Dec 4, 2026 | `tracker/christmas-delivery-2026.md` `cohort_size: 46`, `cohort_frozen: 2026-12-04` |
| Tracker update timestamp | Dec 20, 2026 (`2026-12-20T08:45:26Z`) | `tracker/christmas-delivery-2026.md` `updated_at` |
| Brands promising delivery through Dec 19 | 32 of 46 (69.6%) | `tracker/christmas-delivery-2026.md` `days[2026-12-19].promised_cumulative: 32`; `32 / 46 = 69.565%` |
| Brands promising delivery on Dec 13 | 23 of 46 | `tracker/christmas-delivery-2026.md` `days[2026-12-13].promised_cumulative: 23` |
| Brands posting order-by dates through Dec 19 | 22 of 46 (47.8%) | `tracker/christmas-delivery-2026.md` `days[2026-12-19].order_by_cumulative: 22`; `22 / 46 = 47.826%` |
| Brands posting order-by dates on Dec 13 | 16 of 46 | `tracker/christmas-delivery-2026.md` `days[2026-12-13].order_by_cumulative: 16` |
| Total cohort sends Dec 1 to Dec 19 | 1,151 sends | Sum of `sends` across all 19 entries in `tracker/christmas-delivery-2026.md -> days` (`2026-12-01` to `2026-12-19`) |
| Total delivery sends Dec 1 to Dec 19 | 349 sends (30.3% of 1,151) | Sum of `delivery_sends` across `days` (`2026-12-01` to `2026-12-19`); `349 / 1151 = 30.321%` |
| Daily peak delivery sends | 32 sends on Dec 17 (53.3% of 60 sends) | `tracker/christmas-delivery-2026.md` `days[2026-12-17]` (`delivery_sends: 32`, `sends: 60`, `32 / 60 = 53.333%`) |
| Dec 13 to Dec 19 daily delivery sends & shares | Dec 13: 21/62 (33.9% -> 34%); Dec 14: 21/61 (34.4% -> 34%); Dec 15: 22/57 (38.6% -> 39%); Dec 16: 26/57 (45.6% -> 46%); Dec 17: 32/60 (53.3% -> 53%); Dec 18: 27/59 (45.8% -> 46%); Dec 19: 22/58 (37.9% -> 38%) | `tracker/christmas-delivery-2026.md` `days[2026-12-13..2026-12-19]` `delivery_sends`, `sends` |
| Dec 13 to Dec 19 volume vs baseline | +59% to +73% over baseline | `tracker/christmas-delivery-2026.md` `days[2026-12-13..2026-12-19].sends_vs_baseline` (73, 70, 59, 59, 67, 64, 62) |
| Fallback brand count | 8 of 32 promising brands (25.0%); 24 without a tracked fallback; 2 using e-gift fallback | Count of `brands` in `tracker/christmas-delivery-2026.md` with non-empty `fallbacks`: 8 brands (`zales`, `sephora-savings-event`, `jared-jewelers`, `dicks-sporting-goods`, `levis`, `kay`, `true-classic`, `bath-body-works`); `egift` in `fallbacks`: 2 brands (`levis`, `true-classic`); `8 / 32 = 25.0%`; `32 - 8 = 24` |

## 2. Category Split & Ledger (`tracker/christmas-delivery-2026.md`)

| Claim | Value | Exact Source |
|---|---|---|
| Home category split | 7 of 11 order-by (63.6%), 8 promised | `tracker/christmas-delivery-2026.md` `categories[home]` (`brands: 11, order_by: 7`); 8 `brands` entries with `industry: "home"` |
| Fashion category split | 11 of 24 order-by (45.8%), 15 promised | `tracker/christmas-delivery-2026.md` `categories[fashion]` (`brands: 24, order_by: 11`); 15 `brands` entries with `industry: "fashion"` |
| Ecommerce category split | 4 of 11 order-by (36.4%), 9 promised | `tracker/christmas-delivery-2026.md` `categories[ecommerce]` (`brands: 11, order_by: 4`); 9 `brands` entries with `industry: "ecommerce"` |
| Columbia ledger entry | Dec 22 (Fast), 47 delivery sends (since Nov 1), 27.1/40 avg score | `tracker/christmas-delivery-2026.md` `brands[columbia]`: `order_by` latest `2026-12-22` (`tier: "fast"`, `time: "1pm PST"`), `delivery_sends: 47`, `avg_score: 27.1`, `recorded_since: 2026-11-01` |
| DICK'S Sporting Goods ledger entry | Dec 18 · Same-day, 45 sends, 24.7/40 avg score | `tracker/christmas-delivery-2026.md` `brands[dicks-sporting-goods]`: `order_by: 2026-12-18`, `fallbacks: ["same_day"]`, `delivery_sends: 45`, `avg_score: 24.7` |
| Williams Sonoma ledger entry | Dec 22 (Fast), 36 sends, 24.8/40 avg score | `tracker/christmas-delivery-2026.md` `brands[williams-sonoma]`: `order_by` latest `2026-12-22` (`tier: "fast"`, `time: "8AM (PT)"`), `delivery_sends: 36`, `avg_score: 24.8` |
| ZALES ledger entry | Dec 23 · Pickup, 19 sends, 26.4/40 avg score | `tracker/christmas-delivery-2026.md` `brands[zales]`: `order_by` latest `2026-12-23` (`time: "2PM ET"`), `fallbacks: ["pickup", "same_day"]`, `delivery_sends: 19`, `avg_score: 26.4` |
| Bath & Body Works ledger entry | Dec 18 · Pickup, 10 sends, 27.0/40 avg score | `tracker/christmas-delivery-2026.md` `brands[bath-body-works]`: `order_by` latest `2026-12-18`, `fallbacks: ["pickup"]`, `delivery_sends: 10`, `avg_score: 27.0` |
| L.L.Bean ledger entry | Dec 21, 8 sends, 25.6/40 avg score | `tracker/christmas-delivery-2026.md` `brands[l-l-bean]`: `order_by` latest `2026-12-21` (`time: "midnight ET"`), `delivery_sends: 8`, `avg_score: 25.6` |
| True Classic ledger entry | Dec 15 · E-gift, 5 sends, 26.6/40 avg score | `tracker/christmas-delivery-2026.md` `brands[true-classic]`: `first_order_by: 2026-12-11`, `order_by: [{ date: 2026-12-15, tier: "standard", first_seen: 2026-12-11 }]`, `fallbacks: ["egift"]`, `delivery_sends: 5`, `avg_score: 26.6` |

## 3. Featured Proof Send: True Classic (`2026-12-20-true-classic-1`)

| Claim | Value | Exact Source |
|---|---|---|
| Email ID, brand, send date | `2026-12-20-true-classic-1`, True Classic (`true-classic`), sent `2026-12-19T13:01:48+00:00`, published on `2026-12-20` board | `boards/2026-12-20.md` entry `2026-12-20-true-classic-1` |
| Dec 19 e-gift fallback event | `fallback: {"egift": "alt"}` (first appearance of `egift` fallback in Dec 12 to Dec 19 records; prior Dec 15 standard cutoff first seen Dec 11) | `records/delivery_recent.json` entry `2026-12-20-true-classic-1` (`send_day: "2026-12-19"`) and `tracker/christmas-delivery-2026.md` `brands[true-classic]` |
| Subject & preheader | Subject: `"Too Late To Ship? Not Too Late To Gift"` / Preheader: `"Email a $100+ e-gift card, get a $25 code."` | `boards/2026-12-20.md` `2026-12-20-true-classic-1` `subject`, `preheader` |
| Visual offer terms ($25 code, $75+ minimum, Jan 1 to Jan 31) | `"Get A $25 Promo Code / When You Buy A $100+ E-Gift Card Or Spend $125+ / Your $25 code for $75+ orders lands in subscribers' inboxes Jan 1. Use it by Jan 31.*"` and `"SEND AN E-GIFT CARD ->"` | Visual inspection of `shots_tmp/strips/2026-12-20-true-classic-1-strip-01.png` (from published `2026-12-20-true-classic-1.webp`) |
| Total score & band | `26/40 (Solid)` (`4+5+1+3+3+2+3+5 = 26`; Solid band = 24 to 32) | `boards/2026-12-20.md` `2026-12-20-true-classic-1` `dimensions` + `methodology.md` ("Bands: 24 to 32 is Solid") |
| Offer clarity score | `5/5` (`judgment`) | `boards/2026-12-20.md` `2026-12-20-true-classic-1` `dimensions.offer_clarity.score: 5` |
| Technical hygiene score | `5/5` (`check`: "8 passed, 1 unverified") | `boards/2026-12-20.md` `2026-12-20-true-classic-1` `dimensions.technical_hygiene.score: 5` |
| Design & hierarchy score | `1/5` (`judgment`) | `boards/2026-12-20.md` `2026-12-20-true-classic-1` `dimensions.design_hierarchy.score: 1` |
| HTML size check & threshold | `pass` — `96KB`, under `102KB` Gmail clipping limit | `boards/2026-12-20.md` `checks[HTML size]` + `methodology.md` (`HTML is over 102KB`) |
| Image alt text check | `pass` — `0 of 21 content images lack alt text` | `boards/2026-12-20.md` `checks[Image alt text]` |
| Live text check | `pass` — `About 885 words of live text` | `boards/2026-12-20.md` `checks[Live text (design)]`, `checks[Live text (hygiene)]` |
| Main button position check & threshold | `unverified` — `no text button above the footer (17 image links)`; threshold `<= 667px` (first phone screen) | `boards/2026-12-20.md` `checks[Main button position]` + `methodology.md` ("The main button is below the first phone screen") |
| Body text size check & threshold | `unverified` — `only 0 characters of body text above the footer, too few to measure`; threshold `>= 13px` median | `boards/2026-12-20.md` `checks[Body text size]` + `methodology.md` ("Body text is smaller than 13px on a phone") |
| Rubric version & status | `Rubric v1.0, pre-calibration` | `methodology.md` frontmatter `rubric_version: "1.0"` and body ("These scores are pre-calibration.") |
| Cooldown compliance | Zero brands from `run_meta.json -> cooldown_brands` (`american-eagle`, `brooklinen`, `kay`, `kiehls-since-1851`, `lands-end`, `levis`, `nike`, `purple`) appear in slides or caption | `run_meta.json -> cooldown_brands` |
