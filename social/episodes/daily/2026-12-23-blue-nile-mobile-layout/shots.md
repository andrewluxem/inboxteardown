# Inspected Screenshots: 2026-12-23-blue-nile-mobile-layout

All candidate screenshots were downloaded verbatim from `boards/2026-12-23.md` (`*.public.blob.vercel-storage.com`), sliced top-to-bottom into vertical PNG strips in `shots_tmp/strips/`, and visually inspected with `read_file`.

## Used

### 1. Blue Nile — `2026-12-23-blue-nile-1`
- **Status:** USED — `Redaction: PASS`
- **Source URL:** `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-23/2026-12-23-blue-nile-1.webp`
- **Dimensions:** `600 x 4469px` (4 vertical strips inspected: `y0-1200`, `y1200-2400`, `y2400-3600`, `y3600-4469`)
- **Visual inspection notes:**
  - Strip 1 (`y0-1200`): Top browser link, Blue Nile logo, gold-envelope `LAST CHANCE UP TO 50% OFF*` hero with `SHOP FAST-SHIP JEWELRY` graphic CTA, Rings and Bracelets tiles. All images loaded; zero PII.
  - Strip 2 (`y1200-2400`): Necklaces and Earrings tiles, `30% OFF** Ready-to-Ship Engagement Rings` hero with `SHOP NOW` graphic CTA, top of gift box section. All images loaded; zero PII.
  - Strip 3 (`y2400-3600`): Free Lab-Grown Diamond Earrings graphic, `Shop Online, Pick Up In-Store / FIND YOUR SHOWROOM` graphic, live text `Discount Automatically Applied at Checkout.`, category text links + BN monogram, `CONTACT US`, `FIND A SHOWROOM`, `BOOK A VIRTUAL APPOINTMENT`. All images loaded; zero PII.
  - Strip 4 (`y3600-4469`): Social icons, SMS signup block (`SIGN UP FOR BLUE NILE TEXTS`), public customer-service toll-free phone (`+1-800-242-2728`), promotional disclaimers, corporate address (`135 W 50th Street, 4th Floor, New York, NY 10020`), unsubscribe link. No personal email address, no personal name, no subscriber/order/member code, no broken images.

## Inspected Candidates Not Selected

### 2. Patagonia — `2026-12-23-patagonia-1`
- **Status:** NOT SELECTED — `Redaction: PASS`
- **Source URL:** `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-23/2026-12-23-patagonia-1.webp`
- **Dimensions:** `375 x 3212px` (3 vertical strips inspected: `y0-1200`, `y1200-2400`, `y2400-3212`)
- **Notes:** Clean redaction (`you@example.com` properly masked in footer; minor automated mask over last letter of "Read Yvon's Letter"). Not selected because Blue Nile offers a clearer, non-ambiguous visual teaching case across three distinct mobile failures alongside 5/5 technical hygiene.

### 3. L.L.Bean — `2026-12-23-l-l-bean-1`
- **Status:** NOT SELECTED — `Redaction: PASS`
- **Source URL:** `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-23/2026-12-23-l-l-bean-1.webp`
- **Dimensions:** `375 x 2168px` (2 vertical strips inspected: `y0-1200`, `y1200-2168`)
- **Notes:** Clean capture with no personal PII (`3164318` is a standard bottom mailing code; corporate Freeport, ME address). Not selected because one of its two failures (`Plain-text version`) is non-visual, whereas all three Blue Nile failures (`Phone width`, `Main button position`, `Body text size`) plus the preheader leak are directly visible and annotatable on the screenshot.

### 4. Crate & Barrel — `2026-12-23-crate-barrel-1`
- **Status:** NOT SELECTED — `Redaction: PASS` (minor automated grey mask box on strip 3; truncated at `6000px` capture limit)
- **Source URL:** `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-23/2026-12-23-crate-barrel-1.webp`
- **Dimensions:** `420 x 6000px` (5 vertical strips inspected: `y0-1200` through `y4800-6000`)
- **Notes:** Clean of PII, but the detected main button (`Book a Free Appointment` at `9,061px`) falls beyond the `6,000px` screenshot cutoff and cannot be shown visually, and `Main button link` was unverified (HTTP 403).
