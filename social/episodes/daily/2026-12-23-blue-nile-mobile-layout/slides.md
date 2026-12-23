# Slide Copy: 2026-12-23-blue-nile-mobile-layout

Format: One Send (5 slides)
Board Date: 2026-12-23 (sent 2026-12-22)
Featured Email: `2026-12-23-blue-nile-1` (Blue Nile)
Rubric: Rubric v1.0, pre-calibration

---

## Slide 01 — Cover (`cover`)

- **Kicker:** ONE SEND · DEC 23, 2026 BOARD
- **Badge:** 27 / 40 · SOLID
- **Headline:** 5/5 HYGIENE. THREE MOBILE FAILS.
- **Dek:** Blue Nile passed every technical hygiene check on Dec 22, 2026. On a 375px phone screen, three mobile layout checks failed.
- **Stats:**
  - `27/40` — TOTAL SCORE (SOLID BAND)
  - `600PX` — EMAIL WIDTH (375PX LIMIT)
  - `3,518PX` — MAIN BUTTON START (667PX LIMIT)
- **Rubric note:** Rubric v1.0, pre-calibration. Sent Dec 22, 2026; published on the Dec 23, 2026 board.
- **Specimen:** Top view (`0px`, `DEC 22 · 600PX`) of `2026-12-23-blue-nile-1.webp`.

---

## Slide 02 — Annotated Screenshot (`annotated-send`)

- **Kicker:** DEC 23, 2026 BOARD · FULL SEND AUDIT
- **Headline:** BLUE NILE: FAST-SHIP JEWELRY
- **Badge:** 27/40 · SOLID
- **Subject & Preheader (3/5):**
  - Subject: `Up To 50% Off* Fast-Ship Jewelry`
  - Preheader: `A little luxury, right on time. If this e-mail is not displayed properly, click here. Discount Autom`
- **Named Checks (20 PASS · 3 FAIL):**
  - Technical hygiene: `47KB · 0/16 alt missing · DMARC reject` (`5/5`)
  - Phone width: `600px wide (375px limit)` (`FAIL`)
  - Main button position: `3,518px down (667px limit)` (`FAIL`)
  - Body text size: `12px median · 92% under 14px` (`FAIL`)
- **Annotations:**
  - `01` — Top browser link leaks into inbox preheader text.
  - `02` — Hero CTA sits inside a fixed 600px graphic banner.
- **Footnote:** Rubric v1.0, pre-calibration. 20 of 23 checks passed; 0 unverified.

---

## Slide 03 — Callout 01 (`callout-single`)

- **Index / Dimension:** `01` · `PHONE WIDTH · FAIL`
- **Headline:** 600PX WIDE WITH A PREHEADER LEAK
- **Body:**
  - The email renders at 600px wide, 225px wider than a 375px phone screen. Phone width failed (ceiling 2 on Design & hierarchy). Design & hierarchy scored 2/5.
  - Without preheader padding, the top browser link and "Discount Autom" from 3,000px down leak into the inbox preview. Subject & preheader scored 3/5.
- **Legend:**
  - `01` — "If this e-mail is not displayed properly, click here." shows inside the preheader.
  - `02` — Hero headline and "SHOP FAST-SHIP JEWELRY" sit inside fixed 600px graphics.
- **Evidence:** Phone width: 600px vs 375px (FAIL). HTML: 47KB (PASS). Alt text: 0 of 16 missing (PASS). Rubric v1.0, pre-calibration.
- **Specimen:** Top view (`600PX WIDE`) with boxes `01` and `02`.

---

## Slide 04 — Callout 02 (`callout-single`)

- **Index / Dimension:** `02` · `CTA DEPTH & TYPE · FAIL`
- **Headline:** LIVE CTA AT 3,518PX AND 12PX BODY COPY
- **Body:**
  - Main button position failed. The detected live button "BOOK A VIRTUAL APPOINTMENT" starts 3,518px down, below the 667px first screen. Call to action scored 3/5.
  - Body text size failed at 12px median (9px smallest, 92% under 14px, footer excluded), below the 13px minimum. Most of the 460 live words sit below.
- **Legend:**
  - `01` — Live copy resumes at "Discount Automatically Applied at Checkout."
  - `02` — Detected button "BOOK A VIRTUAL APPOINTMENT" starts at 3,518px.
  - `03` — Legal block measures 12px median (9px smallest) on a phone.
- **Evidence:** Main button: 3,518px vs 667px (FAIL). Body text: 12px vs 13px min (FAIL). Design & hierarchy: 2/5. Rubric v1.0, pre-calibration.
- **Specimen:** Lower view (`3,005PX+`, `LIVE HTML`) with boxes `01`, `02`, and `03`.

---

## Slide 05 — Takeaway & CTA (`closing`)

- **Kicker:** PRACTITIONER TAKEAWAYS · ONE SEND
- **Headline:** KEEP THE 5/5 HYGIENE. FIX THREE MOBILE CHECKS.
- **Takeaways:**
  - `01 / PHONE WIDTH` — **Build responsive to 375px or less:** Fitting inside a 375px screen clears Phone width (currently 600px).
  - `02 / MAIN BUTTON POSITION` — **Place a live HTML CTA at 667px or higher:** A live button by 667px clears Main button position (now 3,518px).
  - `03 / BODY TEXT & PREHEADER` — **Raise body copy to 13px median and pad preheader:** 13px+ median clears Body text size (now 12px); padding stops leaks.
- **Link:** `inboxteardown.com/email/2026-12-23-blue-nile-1/`
- **CTA:** LINK IN BIO — Full Blue Nile file: `inboxteardown.com/brand/blue-nile/`.
- **Meta:** Sent Dec 22, 2026 · Dec 23 board · 27/40 Solid · 20/23 passed · Rubric v1.0, pre-calibration.
