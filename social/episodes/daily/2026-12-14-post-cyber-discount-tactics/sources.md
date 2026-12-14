# Sources & Evidence Ledger

Every number, count, percentage, score, check detail, date, pixel offset, KB size, and threshold appearing in `episode.json` and `caption.txt` is traced below.

## Panel-Wide & Weekly Baseline Claims (Slides 01, 02, 09, Caption)

| Claim | Value | Exact Source |
|---|---|---|
| Coverage window | Sun Dec 6 to Sat Dec 12, 2026 (America/Denver), 7 full board days | `weekly/2026-12-06.json` -> `week.start` (`2026-12-06`), `week.end` (`2026-12-12`), `week.timezone` (`America/Denver`), `coverage.days_with_board` (`7`); `teardowns/2026-12-13-week-of-2026-12-06.md` line 15 |
| Prior comparison window | Nov 29 to Dec 5, 2026 | `weekly/2026-12-06.json` -> `week.prior_start` (`2026-11-29`), `week.prior_end` (`2026-12-05`) |
| Published board sends (Dec 6 to Dec 12) | 474 | `weekly/2026-12-06.json` -> `coverage.sends_on_boards` (`474`); verified by counting all entries across `boards/2026-12-07.md` through `boards/2026-12-13.md` (`72+61+65+70+68+66+72 = 474`) |
| Prior week board sends (Nov 29 to Dec 5) | 588 | `weekly/2026-12-06.json` -> `coverage_prior_week.sends_on_boards` (`588`) |
| Volume delta | -114 sends (-19.4%) | Derived from `474 - 588 = -114`, `-114 / 588 = -19.3878%` (`-19.4%`) |
| Sends withheld (Dec 6 to Dec 12) | 20 | `weekly/2026-12-06.json` -> `coverage.sends_withheld` (`20`); `teardowns/2026-12-13-week-of-2026-12-06.md` line 15 |
| Wayfair exclusion | Excluded from send comparisons due to subscription change | `weekly/2026-12-06.json` -> `coverage.subscription_changed` (`["Wayfair"]`); `teardowns/2026-12-13-week-of-2026-12-06.md` line 15 |
| Cadence shifts (down vs up) | 26 down, 1 up (Rothy's 10 to 13) | `weekly/2026-12-06.json` -> `brands[*]` where `subscription_changed == false`: 26 brands with `flag == "down"`, 1 brand (`Rothy's`, `sends_prior_week: 10`, `sends: 13`) with `flag == "up"` |
| Comparable week-over-week max discounts | n=21: 8 stepped down, 12 held flat, 1 stepped up (Lands' End) | `weekly/2026-12-06.json` -> `brands[*]` where `prior_comparable == true` and `subscription_changed == false` (21 brands total): 8 with `max_pct_off < max_pct_off_prior_week`, 12 with `max_pct_off == max_pct_off_prior_week`, 1 (`Lands' End`, 60 to 65) with `max_pct_off > max_pct_off_prior_week` |
| Panel median score, range, and bands | Median 26/40, range 19 to 31 (n=474): 383 Solid, 91 Weak, 0 Strong, 0 Capped | Computed across all 474 published emails in `boards/2026-12-07.md` through `boards/2026-12-13.md` using band definitions in `methodology.md` lines 91 and 95 (Strong 33-40, Solid 24-32, Weak < 24, Capped if Trust=1 or Technical hygiene=1) |
| Rubric version & status | Rubric v1.0, pre-calibration | `methodology.md` lines 4, 12; `weekly/2026-12-06.json` -> `rubric.label` |

## Tactic 01: Brooklinen (Slide 03, Slide 09, Caption)

| Claim | Value | Exact Source |
|---|---|---|
| Record ID, board date, send date | `2026-12-07-brooklinen-1`, board `2026-12-07`, sent `2026-12-06T15:31:06+00:00` (Dec 6, 8:31 AM Denver) | `boards/2026-12-07.md` -> `- id: 2026-12-07-brooklinen-1` |
| Offer headline & fine print | Flat 40% off select Mine & Yours bundles; 25% off sitewide in top ribbon & fine print | `boards/2026-12-07.md` -> `subject`, `dimensions.offer_clarity.note`; `weekly/2026-12-06.json` -> `brands[brand="Brooklinen"]` (`max_pct_off: 40`, `max_pct_off_shape: "flat"`); `teardowns/2026-12-13-week-of-2026-12-06.md` line 17; visually confirmed on `2026-12-07-brooklinen-1.webp` |
| Send score & band | 26/40 (Solid); Design & hierarchy 2/5 | `boards/2026-12-07.md` -> `dimensions` (`4+3+2+3+3+3+4+4 = 26`, `design_hierarchy.score: 2`) |
| Weekly median & sample size | Median 26.0 (n=11, min 24, max 27) | `weekly/2026-12-06.json` -> `brands[brand="Brooklinen"].score`; `teardowns/2026-12-13-week-of-2026-12-06.md` line 17 |
| Main button position check | Failed: "Join Now" starts 3027px down, below 667px first phone screen | `boards/2026-12-07.md` -> `checks[name="Main button position"]`; threshold in `methodology.md` line 129 |
| Body text size check | Failed: 12px median on a phone (under 13px threshold) | `boards/2026-12-07.md` -> `checks[name="Body text size"]`; threshold in `methodology.md` lines 131, 145 |
| Image-embedded Shop Now buttons | Hero and product Shop Now buttons are images (`0 buttons` in Single main button check) | `boards/2026-12-07.md` -> `checks[name="Single main button"]` (`0 buttons`); visually confirmed on `2026-12-07-brooklinen-1.webp` |

## Tactic 02: Levi's (Slide 04, Slide 09, Caption)

| Claim | Value | Exact Source |
|---|---|---|
| Record ID, board date, send date | `2026-12-07-levis-2`, board `2026-12-07`, sent `2026-12-06T18:20:14+00:00` (Dec 6, 11:20 AM Denver) | `boards/2026-12-07.md` -> `- id: 2026-12-07-levis-2` |
| Offer split | Subject: "Holiday Sale: 30% off sitewide"; Preheader: "Plus, get 40% off kids' styles." | `boards/2026-12-07.md` -> `subject`, `preheader`; `weekly/2026-12-06.json` -> `brands[brand="Levi's"]` (`max_pct_off: 40`, `max_pct_off_scope: ["kids’ styles"]`); `teardowns/2026-12-13-week-of-2026-12-06.md` line 19 |
| Six category buttons omit Kids | SHOP JEANS, SHOP TOPS, SHOP SWEATERS & SWEATSHIRTS, SHOP OUTERWEAR, SHOP ACCESSORIES, SHOP ALL | Visually confirmed on `2026-12-07-levis-2.webp` strip 1 |
| Send score & dimensions | 28/40 (Solid); Subject & preheader 5/5; Design & hierarchy 2/5 | `boards/2026-12-07.md` -> `dimensions` (`5+4+2+3+4+2+4+4 = 28`) |
| Weekly median & sample size | Median 23.0 (n=17, min 22, max 28) | `weekly/2026-12-06.json` -> `brands[brand="Levi's"].score`; `teardowns/2026-12-13-week-of-2026-12-06.md` line 19 |
| Body text size check | Failed: 11px median on a phone (under 13px threshold) | `boards/2026-12-07.md` -> `checks[name="Body text size"]`; threshold in `methodology.md` line 131 |

## Tactic 03: Kiehl's Since 1851 (Slide 01, Slide 05, Slide 09, Caption)

| Claim | Value | Exact Source |
|---|---|---|
| Record ID, board date, send date | `2026-12-12-kiehls-since-1851-1`, board `2026-12-12`, sent `2026-12-11T08:27:09-06:00` (Dec 11, 7:27 AM Denver) | `boards/2026-12-12.md` -> `- id: 2026-12-12-kiehls-since-1851-1` |
| Comparable discount step-down | 50% off (flat, Nov 29 to Dec 5) to 30% off (flat, Dec 6 to Dec 12) | `weekly/2026-12-06.json` -> `brands[brand="Kiehl's Since 1851"]` (`max_pct_off_prior_week: 50`, `max_pct_off: 30`, `prior_comparable: true`); `teardowns/2026-12-13-week-of-2026-12-06.md` line 21 |
| Cadence drop | 7 campaign sends (Nov 29 to Dec 5) to 3 sends (Dec 6 to Dec 12) | `weekly/2026-12-06.json` -> `brands[brand="Kiehl's Since 1851"]` (`sends_prior_week: 7`, `sends: 3`, `change: -4`, `flag: "down"`); `teardowns/2026-12-13-week-of-2026-12-06.md` line 21 |
| Member tier & GWP details | 25% off sitewide vs 30% off Members Only (logged into Kiehl's Family Rewards); free 5-piece gift ($49 value) with $125+ purchase | `boards/2026-12-12.md` -> `dimensions.trust.note`; visually confirmed on `2026-12-12-kiehls-since-1851-1.webp` strip 1 & strip 2 |
| Send score & dimensions | 28/40 (Solid); Technical hygiene 5/5; Design & hierarchy 2/5 | `boards/2026-12-12.md` -> `dimensions` (`4+4+2+3+4+2+4+5 = 28`) |
| Weekly median & sample size | Median 28.0 (n=3, min 28, max 30) | `weekly/2026-12-06.json` -> `brands[brand="Kiehl's Since 1851"].score`; `teardowns/2026-12-13-week-of-2026-12-06.md` line 21 |
| Body text size check | Failed: 11px median on a phone (under 13px threshold) | `boards/2026-12-12.md` -> `checks[name="Body text size"]`; threshold in `methodology.md` line 131 |

## Tactic 04: Nike (Slide 06, Slide 09, Caption)

| Claim | Value | Exact Source |
|---|---|---|
| Record ID, board date, send date | `2026-12-07-nike-1`, board `2026-12-07`, sent `2026-12-06T13:47:28+00:00` (Dec 6, 6:47 AM Denver) | `boards/2026-12-07.md` -> `- id: 2026-12-07-nike-1` |
| Flat percent offer | Flat 25% off select styles with code GIFTS (flat rather than a range) | `boards/2026-12-07.md` -> `preheader`; `weekly/2026-12-06.json` -> `brands[brand="Nike"]` (`max_pct_off: 25`, `max_pct_off_shape: "flat"`); `teardowns/2026-12-13-week-of-2026-12-06.md` line 25; visually confirmed on `2026-12-07-nike-1.webp` |
| Send score & dimensions | 26/40 (Solid); Technical hygiene 2/5; Design & hierarchy 2/5 | `boards/2026-12-07.md` -> `dimensions` (`3+4+2+4+4+3+4+2 = 26`) |
| Weekly median & sample size | Median 26.5 (n=4, min 26, max 27) | `weekly/2026-12-06.json` -> `brands[brand="Nike"].score`; `teardowns/2026-12-13-week-of-2026-12-06.md` line 25 |
| Four failed checks | HTML size 104KB (> 102KB limit); Phone width 378px (> 375px); Plain-text version missing; Main button position "Shop" starts 729px down (> 667px) | `boards/2026-12-07.md` -> `checks` (`HTML size`, `Phone width`, `Plain-text version`, `Main button position`); thresholds in `methodology.md` lines 117, 122, 128, 129 |

## Tactic 05: American Eagle (Slide 07, Slide 09, Caption)

| Claim | Value | Exact Source |
|---|---|---|
| Record ID, board date, send date | `2026-12-12-american-eagle-1`, board `2026-12-12`, sent `2026-12-11T14:03:40+00:00` (Dec 11, 7:03 AM Denver) | `boards/2026-12-12.md` -> `- id: 2026-12-12-american-eagle-1` |
| Cadence drop | 10 sends (Nov 29 to Dec 5) to 1 send (Dec 6 to Dec 12) | `weekly/2026-12-06.json` -> `brands[brand="American Eagle"]` (`sends_prior_week: 10`, `sends: 1`, `change: -9`, `flag: "down"`) |
| Offer & fixed-price anchors | Flat 40% off Everything banner; $35 sweatshirts, $35 sweaters, $20 pjs blocks | `boards/2026-12-12.md` -> `subject`, `preheader`; `weekly/2026-12-06.json` -> `brands[brand="American Eagle"]` (`max_pct_off: 40`, `max_pct_off_shape: "flat"`); visually confirmed on `2026-12-12-american-eagle-1.webp` strip 1 |
| Send score & dimensions | 29/40 (Solid, n=1); Subject & preheader 5/5; Clarity 5/5; Technical hygiene 5/5; Design & hierarchy 2/5 | `boards/2026-12-12.md` -> `dimensions` (`5+5+2+3+3+3+3+5 = 29`) |
| Body text size check | Failed: 9px median on a phone (smallest 9px, 100% under 14px) | `boards/2026-12-12.md` -> `checks[name="Body text size"]`; threshold in `methodology.md` line 131 |

## Tactic 06: Lands' End (Slide 08, Slide 09, Caption)

| Claim | Value | Exact Source |
|---|---|---|
| Record ID, board date, send date | `2026-12-09-lands-end-3`, board `2026-12-09`, sent `2026-12-08T22:13:38+00:00` (Dec 8, 3:13 PM Denver) | `boards/2026-12-09.md` -> `- id: 2026-12-09-lands-end-3` |
| Comparable discount step-up | 60% off (flat, Nov 29 to Dec 5) to 65% off outerwear (flat, Dec 6 to Dec 12), +5 pts; lone step-up among 21 comparable brands | `weekly/2026-12-06.json` -> `brands[brand="Lands' End"]` (`max_pct_off_prior_week: 60`, `max_pct_off: 65`, `prior_comparable: true`, `max_pct_off_scope: ["outerwear"]`) |
| Header offer & buttons | "65% off Outerwear & 60% off Sweaters*" with SHOP OUTERWEAR and SHOP SWEATERS buttons | `boards/2026-12-09.md` -> `subject`; visually confirmed on `2026-12-09-lands-end-3.webp` strip 1 |
| Weekly cadence | 18 sends (Dec 6 to Dec 12) vs 21 sends (Nov 29 to Dec 5) | `weekly/2026-12-06.json` -> `brands[brand="Lands' End"]` (`sends: 18`, `sends_prior_week: 21`, `change: -3`, `flag: "down"`) |
| Send score & dimensions | 27/40 (Solid); Design & hierarchy 2/5 | `boards/2026-12-09.md` -> `dimensions` (`4+4+2+3+3+3+4+4 = 27`) |
| Weekly median & sample size | Median 27.0 (n=18, min 25, max 28) | `weekly/2026-12-06.json` -> `brands[brand="Lands' End"].score` |
| Failed checks | Body text size (12px median, under 13px threshold) and Plain-text version (missing) | `boards/2026-12-09.md` -> `checks` (`Body text size`, `Plain-text version`); thresholds in `methodology.md` lines 122, 131 |
