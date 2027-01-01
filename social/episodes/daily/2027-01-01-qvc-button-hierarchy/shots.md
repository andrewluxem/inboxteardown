# Screenshot Redaction & Visual Inspection Log

All candidate WebP screenshots were downloaded verbatim from `boards/2027-01-01.md` into `./shots_tmp/`, sliced top-to-bottom into vertical PNG strips via Playwright (`./shots_tmp/strips/`), and visually inspected strip by strip with `read_file` prior to selection.

## Used Screenshot

### 1. QVC — `2027-01-01-qvc-2`
- **URL:** `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2027-01-01/2027-01-01-qvcs-todays-special-value-1.webp`
- **Dimensions:** `375 x 4358`
- **Strips Inspected:** 4 of 4 (`y0-1200`, `y1200-2400`, `y2400-3600`, `y3600-4358`, with strip 04 re-checked at high resolution)
- **Visual Audit Notes:** Complete capture through footer. All product images loaded cleanly. No unmasked personal email address, personal name, or subscriber/order code anywhere. Address-book line in strip 04 is cleanly masked with a solid white box (`Add [redacted] to your address book to receive QVC emails.`). Corporate postal address (`1200 Wilson Drive, West Chester, PA 19380`) is public.
- **Status:** USED
- **Redaction: PASS**

## Inspected & Not Used / Excluded Candidates

### 2. Lulus — `2027-01-01-lulus-2`
- **URL:** `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2027-01-01/2027-01-01-lulus-2.webp`
- **Dimensions:** `375 x 3097`
- **Strips Inspected:** 3 of 3 (`y0-1200`, `y1200-2400`, `y2400-3097`)
- **Visual Audit Notes:** Complete capture through footer. Address-book line in strip 03 is cleanly masked with a solid white box. No unmasked PII or broken images. Not selected because QVC (`27/40`) offered a stronger non-top-score One Send teaching lesson combining image-baked hero CTAs (`2,046px`) with three identical live HTML buttons (`Single main button` fail).
- **Status:** NOT USED (runner-up)
- **Redaction: PASS**

### 3. Crate & Barrel Kids — `2027-01-01-crate-barrel-kids-2`
- **URL:** `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2027-01-01/2027-01-01-crate-barrel-kids-sale-1.webp`
- **Dimensions:** `420 x 6000`
- **Strips Inspected:** 5 of 5 (`y0-1200`, `y1200-2400`, `y2400-3600`, `y3600-4800`, `y4800-6000`)
- **Visual Audit Notes:** Capture truncates at 6,000px inside a "your nearest store" map graphic showing `Menomonee River / 100` before the footer. Excluded out of caution due to truncation before footer and localized store map at bottom edge.
- **Status:** EXCLUDED (truncated at 6,000px before footer; localized store map visible at bottom)

### 4. Barnes & Noble — `2027-01-01-barnes-noble-2`
- **URL:** `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2027-01-01/2027-01-01-barnes-noble-2.webp`
- **Dimensions:** `600 x 1955`
- **Strips Inspected:** 2 of 2 (`y0-1200`, `y1200-1955`)
- **Visual Audit Notes:** Strip 01 displays an unmasked subscriber-localized store block (`Happening at Your Local Store: Sandy` / `The Commons at Southtowne, 10433 S. State Street, Sandy, UT 84070`). Excluded to protect subscriber location privacy.
- **Status:** EXCLUDED (unmasked subscriber-localized store location in strip 01)
