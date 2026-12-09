# Sources: Panel Patterns, No. 01 (5 Shipping Cutoff Tactics)

Every number, quote, score, and automated check traces to `src/content/tracker/christmas-delivery-2026.md`, published daily boards (`src/content/scoreboard/2026-12-02.md` to `2026-12-09.md`), and read-only `~/workspace/email-scoreboard/out/records/delivery.jsonl`. Scores use `rubric_version: "1.0"` (pre-calibration). All suppressed senders are excluded.

## Tracker Baseline Claims (Slides 1, 2, 8)

| Claim / Number | Source File | Exact Field / Value |
|---|---|---|
| `46` tracked retail brands | `src/content/tracker/christmas-delivery-2026.md` | `cohort_size: 46`, `updated_at: 2026-12-09T08:14:06Z` |
| `492` sends Dec 1 to 8; `79` delivery sends (`16.1%`) | `src/content/tracker/christmas-delivery-2026.md` | Sum `days[].sends = 492`; sum `days[].delivery_sends = 2+5+7+12+15+13+9+16 = 79`; `79/492 = 16.06%` |
| `17` delivery promises; `10` named non-personalized order-by dates | `src/content/tracker/christmas-delivery-2026.md` | `days[7]` (`2026-12-08`): `promised_cumulative: 17`, `order_by_cumulative: 10`; 2 additional brands (`JARED Jewelers`, `L.L.Bean`) named personalized-only dates |
| Lower median order-by `Dec 17` (range `Dec 11` to `Dec 23`; USPS ref `Dec 19`) | `src/content/tracker/christmas-delivery-2026.md` & `docs/CONTENT-CONTRACT.md` | Sorted 10 standard/general dates: Dec 11 (Lola), Dec 15 (Purple), Dec 16 (Our Place), Dec 16 (Quince), **Dec 17 (ZALES)**, Dec 18 (DICK'S), Dec 19 (Williams Sonoma), Dec 21 (Aerie), Dec 21 (lululemon), Dec 23 (KAY). Lower median = 5th of 10 = Dec 17. USPS ref Dec 19 per `docs/CONTENT-CONTRACT.md`. |

## Featured Tactic Emails (Slides 3 to 7)

| Tactic | Board Date | Record ID | Subject Line | Sent At | Score & Key Checks |
|---|---|---|---|---|---|
| 01 Top-bar live deadline (Lola Blankets) | `2026-12-06` | `2026-12-06-lola-blankets-1` | `Still Shopping? We've Got Everyone Covered 🎁` | `2026-12-05T16:04:16+00:00` | `29/40` (Solid): Clarity `5`, Hygiene `5`, CTA `4`. `HTML size`: pass (`68KB`); `Plain-text version`: pass; `Phone width`: pass (`375px`); `Live text (design)`: pass (`78 words`); zero failed checks (`Main button position` unverified, 15 image links). `delivery.jsonl`: `order_by: 2026-12-11` (`standard`, `body`). |
| 02 3-tier header calendar (Aerie) | `2026-12-05` | `2026-12-05-aerie-new-arrivals-1` | `25-50% off cozy gifts including new Cloud Fleece ☁️` | `2026-12-04T14:04:31+00:00` | `23/40` (Weak): Design `1`, Hygiene `2`, Offer clarity `4`. Fails: `HTML size` (`132KB, over Gmail's 102KB limit`); `Phone width` (`600px wide`); `Body text size` (`9px` median, 100% <14px). `delivery.jsonl`: Dec 21 `9am EST` (`standard`), Dec 22 `1pm EST` (`fast`), Dec 23 `1pm EST` (`fast`). |
| 03 Early custom-item cutoff (JARED Jewelers) | `2026-12-09` | `2026-12-09-jared-jewelers-1` | `Enjoy Up to 40% Off* Select Lab-Grown Diamond Jewelry` | `2026-12-08T08:20:58-05:00` | `30/40` (Solid): Subject `5`, CTA `4`, Hygiene `4`. Passes: `HTML size` (`85KB`), `Body text size` (`16px` median), `Live text` (`233 words`). Fail: `Plain-text version` (HTML only). `delivery.jsonl`: `2026-12-11`, `11:59 PM ET`, `personalized: true`, `body`. |
| 04 Pickup & same-day fallbacks (ZALES) | `2026-12-09` | `2026-12-09-zales-1` | `Save 35% OFF* Select Lab-Grown Diamond Gifts 💎` | `2026-12-08T13:12:41-05:00` | `28/40` (Solid): Subject `5`, Clarity `4`, Hygiene `4`. Passes: `HTML size` (`76KB`), `Phone width` (`375px`). Fails: `Plain-text version` (HTML only), `Body text size` (`12px` median, 99% <14px). `delivery.jsonl`: `fallback: {pickup: alt, same_day: alt}` (only brand in `christmas-delivery-2026.md` with non-empty `fallbacks`). |
| 05 Image-locked cutoff strip (Our Place) | `2026-12-05` | `2026-12-05-our-place-1` | `Our Gift of the Year` | `2026-12-04T15:15:08+00:00` | `24/40` (Solid): Hygiene `3`, Design `2`. Passes: `HTML size` (`77KB`), `Phone width` (`375px`), `Plain-text version`. Fails: `Live text (design)` & `Live text (hygiene)` (`About 28 words of live text, under the 50-word minimum`). `delivery.jsonl`: `2026-12-16` (`alt`). |
