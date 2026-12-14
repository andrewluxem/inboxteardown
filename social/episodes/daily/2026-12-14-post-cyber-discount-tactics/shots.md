# Inspected Screenshots & Redaction Log

All candidate screenshots were downloaded verbatim from published board URLs in `boards/*.md`, sliced top-to-bottom into vertical PNG strips (max 1400px per strip), and visually inspected strip by strip before selection.

## Approved & Used

1. **Brooklinen** (`2026-12-07-brooklinen-1`, board `2026-12-07.md`, Slide 03)
   - URL: `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-07/2026-12-07-brooklinen-1.webp`
   - Dimensions: `375 x 4051` (3 strips inspected: `s1`, `s2`, `s3`)
   - Notes: All images loaded cleanly. Fine print promo code masked as `[code]`. No personal email address, personal name, or subscriber code visible.
   - **Redaction: PASS**

2. **Levi's** (`2026-12-07-levis-2`, board `2026-12-07.md`, Slide 04)
   - URL: `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-07/2026-12-07-levis-2.webp`
   - Dimensions: `375 x 3309` (3 strips inspected: `s1`, `s2`, `s3`)
   - Notes: All images loaded cleanly. Subscriber email replaced with `you@example.com`; support/address-book email fields masked cleanly. No unmasked PII or subscriber codes.
   - **Redaction: PASS**

3. **Kiehl's Since 1851** (`2026-12-12-kiehls-since-1851-1`, board `2026-12-12.md`, Slide 01 & Slide 05)
   - URL: `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-12/2026-12-12-kiehls-since-1851-1.webp`
   - Dimensions: `375 x 2733` (2 strips inspected: `s1`, `s2`)
   - Notes: All images loaded cleanly. Subscriber address replaced with `you@example.com`. No unmasked PII or subscriber codes.
   - **Redaction: PASS**

4. **Nike** (`2026-12-07-nike-1`, board `2026-12-07.md`, Slide 06)
   - URL: `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-07/2026-12-07-nike-1.webp`
   - Dimensions: `375 x 4277` (4 strips inspected: `s1`, `s2`, `s3`, `s4`)
   - Notes: All images loaded cleanly. No personal email address, personal name, or subscriber code visible. Public promo code `GIFTS` only.
   - **Redaction: PASS**

5. **American Eagle** (`2026-12-12-american-eagle-1`, board `2026-12-12.md`, Slide 07)
   - URL: `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-12/2026-12-12-american-eagle-1.webp`
   - Dimensions: `375 x 2553` (2 strips inspected: `s1`, `s2`)
   - Notes: All images loaded cleanly. Footer member number masked as `Member #: [code]`; address-book email field masked cleanly. No unmasked PII.
   - **Redaction: PASS**

6. **Lands' End** (`2026-12-09-lands-end-3`, board `2026-12-09.md`, Slide 08)
   - URL: `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-09/2026-12-09-lands-end-3.webp`
   - Dimensions: `375 x 2565` (2 strips inspected: `s1`, `s2`)
   - Notes: All images loaded cleanly. Fine print PIN masked as `PIN [code]`; public promo code `OHWHATFUN` only. No unmasked PII.
   - **Redaction: PASS**

## Approved (Inspected, Not Used in Final Cut)

7. **Bombas** (`2026-12-13-bombas-last-chance-sale-1`, board `2026-12-13.md`)
   - URL: `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-13/2026-12-13-bombas-last-chance-sale-1.webp`
   - Dimensions: `375 x 2977` (3 strips inspected: `s1`, `s2`, `s3`)
   - Notes: All images loaded cleanly; zero unmasked PII. Not selected because the 6-tactic lineup already covers step-downs, image buttons, and flat-rate offers with stronger contrast.
   - **Redaction: PASS**

## Excluded

8. **Sephora Sale** (`2026-12-10-sephora-sale-1`, board `2026-12-10.md`)
   - URL: `https://fnlmdoepsgemyryt.public.blob.vercel-storage.com/shots/2026-12-10/2026-12-10-sephora-sale-1.webp`
   - Dimensions: `700 x 6000` (5 strips inspected: `s1`, `s2`, `s3`, `s4`, `s5`)
   - Notes: **EXCLUDED** due to 8 broken product images visible in strips `s2` and `s3` (also reflected in board checks: `8 of 30 content images did not load`). Subscriber email was properly masked as `you@example.com`, but broken product images fail visual quality requirements.
   - **Status: EXCLUDED**
