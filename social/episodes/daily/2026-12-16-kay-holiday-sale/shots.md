# Inspected Screenshots: 2026-12-16-kay-holiday-sale

Every candidate screenshot was downloaded verbatim from `boards/2026-12-16.md`, sliced top-to-bottom into vertical PNG strips via Playwright, and visually inspected strip by strip before selection.

## 1. USED — KAY (`2026-12-16-kay-1`)
- **URL:** `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-16/2026-12-16-kay-1.webp`
- **Local cache:** `shots_tmp/2026-12-16-kay-1.webp`
- **Natural dimensions:** `375 x 4281`
- **Strips inspected (4 of 4):**
  - `strip-01-y0-1200.png` (`y=0..1200`): Header, KAY logo, Dec 23 at 2pm ET shipping cutoff banner, stacked diamond bracelets hero, Big Holiday Sale 25-50% OFF* EVERYTHING, white Shop Now pill graphic, Follow the Feeling 2x2 grid (`Shop Earrings`, `Shop Necklaces`). Clean, all images loaded, zero personal details.
  - `strip-02-y1200-2400.png` (`y=1200..2400`): `Shop Bracelets`, `Shop Rings`, `Shop All Sale`, Holiday Deals $99.99 necklace, `Shop Deals For Her` / `Shop Deals For Him`, `Shop All Deals`, KAY gift card promo. Clean, all images loaded, zero personal details.
  - `strip-03-y2400-3600.png` (`y=2400..3600`): Clearance promo, Dec 24 at 12PM ET same-day delivery / pickup banner, `Shop Online, Get It Today`, KAY at Your Service, 8-button category directory, 4 service tiles, utility/unsubscribe bar, social icons, top of legal disclaimers. Clean, all images loaded, zero personal details.
  - `strip-04-y3600-4281.png` (`y=3600..4281`): Legal fine print, corporate sender address-book line masked cleanly (no personal email, name, or member code), corporate postal address (`375 Ghent Rd., Akron, Ohio 44333`), copyright.
- **Redaction: PASS**
- **Decision:** SELECTED for Slides 1, 2, 3, and 4. Strongest contrast between a 5/5 inbox view + clean mobile typography (`16px`, `375px`) and two high-impact automated check failures (`Main button position` at `1,118px`, `HTML size` at `129KB` + missing plain-text).

## 2. NOT USED (CANDIDATE) — QVC (`2026-12-16-qvc-2`)
- **URL:** `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-16/2026-12-16-qvcs-todays-special-value-1.webp`
- **Local cache:** `shots_tmp/2026-12-16-qvcs-todays-special-value-1.webp`
- **Natural dimensions:** `375 x 4204`
- **Strips inspected (4 of 4):**
  - `strip-01-y0-1200.png` (`y=0..1200`): Clean; public promo code `HOLIDAY20`, Today's Special Value leather pouches, Arrives by 12/25 badge, Pouch/Wallet prices.
  - `strip-02-y1200-2400.png` (`y=1200..2400`): Clean; Buy More Save $10, American Leather Co. product cards with repeated navy `Shop Now` buttons.
  - `strip-03-y2400-3600.png` (`y=2400..3600`): Clean; third identical `Shop Now` button, SMS banner, legal disclaimer.
  - `strip-04-y3600-4204.png` (`y=3600..4204`): Clean; legal disclaimer, address-book sender line masked, corporate postal address (`1200 Wilson Drive, West Chester, PA 19380`).
- **Redaction: PASS**
- **Decision:** Not selected (KAY offered sharper single-send contrast across both Design & hierarchy and Technical hygiene plus cleaner visual hero proof).

## 3. EXCLUDED (CANDIDATE) — Crate & Barrel (`2026-12-16-crate-barrel-2`)
- **URL:** `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-16/2026-12-16-crate-barrel-sale-2.webp`
- **Local cache:** `shots_tmp/2026-12-16-crate-barrel-sale-2.webp`
- **Natural dimensions:** `420 x 6000`
- **Strips inspected (5 of 5):**
  - `strip-01-y0-1200.png` through `strip-04-y3600-4800.png`: Holiday sale hero, category links, kitchen deals, shipping cutoff dates, product recommendations.
  - `strip-05-y4800-6000.png` (`y=4800..6000`): Credit card block, app promo, TheDesignDesk (`Book a Free Appointment`), and a local store-finder map snippet (`100` / `Menomonee River`) at the bottom before the 6,000px capture cutoff truncates the footer.
- **Redaction: EXCLUDED** (local geo store-finder map visible near bottom and capture truncated at 6,000px before footer inspection; excluded out of caution).
