---
title: "How scores work"
description: "The rubric behind every Inbox Teardown score: eight dimensions, a 1 to 5 scale, and a hard-fail rule."
rubric_version: "1.0"
rubric_date: "2026-10-15"
---

Every email on the scoreboard is scored on the same eight dimensions, listed above. Each dimension gets a whole number from 1 to 5, so a total runs from 8 to 40.

Each morning's scoreboard covers the marketing email sent the previous calendar day, from midnight to midnight Mountain Time (America/Denver).

These scores are pre-calibration. Rubric 1.0 is a first version: the level descriptions below have not yet been checked against a panel of human ratings, and they may be reworded once they are. Calibration is planned for after launch, and there is no date for it yet. Every published score keeps the rubric version it was scored under, and a published score is never changed silently.

## What each dimension measures

- **Subject & preheader:** how well the inbox view (the subject line and the preview text beside it) earns the open and matches what is inside.
- **Clarity:** how quickly a reader can say why the email exists after opening it.
- **Design & hierarchy:** how well the layout leads the eye to the one thing that matters, on a phone.
- **Copy & voice:** how specific the writing is, and how recognizably it sounds like this brand.
- **Call to action:** how obvious and specific the next step is.
- **Relevance:** how well the send seems to fit the subscriber, judging from the email alone.
- **Trust:** whether the email reads as trustworthy rather than spammy, deceptive, or phishing-adjacent.
- **Technical hygiene:** whether the email is built and sent correctly. This one is scored by automated checks only.

## The 1 to 5 scale

The first seven dimensions are scored against five written levels. The note on each scorecard starts with the level that was chosen and, where one exists, quotes the line of the email that supports it.

**Subject & preheader**

- 5: Subject is specific and honest, and the preheader extends it with new information.
- 4: Subject is specific and honest; the preheader adds a little but partly repeats it.
- 3: Subject is clear but generic, or the preheader repeats it or is filler.
- 2: Subject is vague or the preheader is template text, so the inbox view gives little reason to open.
- 1: Subject is misleading or empty, or the preheader is broken or contradicts it.

**Clarity**

- 5: Why the email exists is clear within 3 seconds: one message in the first screen, offer terms stated plainly.
- 4: The main message is clear in the first screen, but the offer terms take some reading to pin down.
- 3: The main message is findable but competes with other content, or the offer terms are vague.
- 2: Several messages compete and the offer terms are hard to find.
- 1: No clear reason for the email: no single message, no stated offer.

**Design & hierarchy**

- 5: The layout leads the eye to the one thing that matters on a phone: clear hierarchy, key copy in live text, nothing broken.
- 4: Hierarchy is clear on a phone with minor issues, such as some key copy set in images.
- 3: Hierarchy is present but weak: several elements compete, or key copy relies on images.
- 2: Hard to scan on a phone: no clear focal point, small text, or image-only key copy.
- 1: Broken or unreadable on a phone: no hierarchy, layout failures, or key content lost without images.

**Copy & voice**

- 5: The writing is specific and recognizably this brand's voice: concrete claims, no filler, no boilerplate.
- 4: Mostly specific and on-voice, with a few generic lines.
- 3: Competent but generic: it could come from any brand in the category.
- 2: Mostly filler or boilerplate, with few concrete claims.
- 1: Generic boilerplate throughout, or copy errors that undercut the brand.

**Call to action**

- 5: One obvious next step: a verb-led, specific primary call to action.
- 4: A clear primary call to action that is a little generic or shares attention with others.
- 3: A call to action exists but is generic or competes with several equal ones.
- 2: The next step is unclear: weak or buried calls to action.
- 1: No usable call to action.

**Relevance**

The model judges fit and timing from the email alone. It has no subscriber history or signup data.

- 5: Fits what the subscriber told the brand and the lifecycle stage: right stage, timely, no merge-field failures.
- 4: Fits the lifecycle stage, with light use of what the subscriber shared.
- 3: A generic batch send that fits the stage but uses nothing the subscriber shared.
- 2: A poor fit for the subscriber's stage or timing.
- 1: Wrong stage, or broken personalization such as unrendered merge fields.

**Trust**

- 5: Reads as trustworthy: clear sender identity, honest claims, nothing deceptive.
- 4: Trustworthy overall, with minor pushy or unclear elements.
- 3: Neutral: some hard-sell pressure or vague claims, but nothing deceptive.
- 2: Reads as spammy: heavy pressure, exaggerated urgency, or an unclear sender.
- 1: Deceptive or phishing-adjacent.

**Technical hygiene** starts at 5 and comes down only when an automated check fails (see Check ceilings below).

## Bands

A total of 33 to 40 is **Strong**, 24 to 32 is **Solid**, and anything under 24 is **Weak**.

## The hard-fail rule

A score of 1 on **Trust** or on **Technical hygiene** caps the email, whatever its total. A capped email is listed after every non-capped email on the scoreboard and is labeled Capped instead of with a band.

A 1 on either of these is published only when a failed automated check backs it, and the scorecard shows that check with its evidence. A judgment alone never caps an email: if the model rates Trust a 1 and no check confirms it, the email is held back for review instead of published.

## Checks and judgment

Some of the score comes from automated checks that give the same answer on the same saved evidence. Link results and phone measurements can change between runs. The typo check uses the model to confirm spelling errors. Each scorecard lists the checks under Automated checks with one of three results: **pass**, **fail**, or **not verified**. Not verified means the check could not reach a verdict, for example because a website blocked the request or timed out. A not-verified result never lowers a score.

The rest is judgment, made by an AI language model. It reads up to 255 lines from the email, with up to 300 characters per body line. It gets phone measurements when available and descriptions of linked images when the email has fewer than 50 words of live text. It does not look at the images themselves. For each dimension it judges, the score is the average of the five levels weighted by their probabilities, rounded to the nearest whole number. The model chooses a supporting line separately. Sometimes there is no supporting line.

Consistency comes from three things. Every email gets the same instructions and the same level descriptions. Those instructions change only when the rubric version changes. Saved answers are reused when the email, prompt and model match. A change in the evidence can change the score.

Each dimension on a scorecard is labeled with its source: CHECK when automated checks alone set it, JUDGMENT when the model's level set it, and BOTH when the model scored it and a check limited the score.

## Check ceilings

A failed check does not subtract points. It sets the highest score a dimension can get, and the dimension's score is the lower of the model's level and that ceiling. When several checks fail on one dimension, the lowest ceiling applies.

| Check | Dimension | Ceiling when it fails |
|---|---|---|
| The main button's link is broken | Technical hygiene | 1 |
| The sender fails DMARC alignment | Technical hygiene | 1 |
| The HTML is over 102KB, which risks clipping in Gmail | Technical hygiene | 2 |
| The sending domain shows no DMARC result | Technical hygiene | 3 |
| Another link in the email is broken | Technical hygiene | 3 |
| More than half the content images lack alt text | Technical hygiene | 3 |
| Fewer than 50 words of live text | Technical hygiene | 3 |
| There is no plain-text version | Technical hygiene | 4 |
| The subject starts with "RE:", "FW:" or "FWD:" | Trust | 1 |
| No unsubscribe or preferences link in the body | Trust | 1 |
| No postal address | Trust | 2 |
| An unsubscribe header without one-click unsubscribe | Trust | 3 |
| Fewer than 50 words of live text | Design & hierarchy | 2 |
| The email is wider than a phone screen | Design & hierarchy | 2 |
| The main button is below the first phone screen | Design & hierarchy | 3 |
| Three or more buttons carry the same visual weight | Design & hierarchy | 3 |
| Body text is smaller than 13px on a phone | Design & hierarchy | 3 |
| The preheader is empty, very short, only the brand name, or template text such as "View in browser" | Subject & preheader | 2 |
| Unfilled merge fields, such as `{{FirstName}}` | Relevance | 1 |
| Confirmed typos | Copy & voice | 4 for one, 3 for two or more |

### How these checks decide

- HTML size is counted in characters.
- The DMARC result comes from the Authentication-Results header.
- The **Other links** check covers the first 25 distinct links.
- Alt text needs at least one letter.
- Live text is counted across the full email, including text a phone hides.
- One-click means a List-Unsubscribe-Post header is present.
- Repeated buttons for the same action count.
- Font size is the median across at least 200 characters of body text above the footer.
- A very short preheader has fewer than 10 characters.

A link counts as broken only when both tries find the page gone (HTTP 404 or 410) or the domain missing. One success or redirect is enough to pass. Other results count as not verified. The **Other links** check can pass with some links unverified if none are confirmed broken. Links are checked when the email is scored, the morning after it arrives, not at the moment it was sent.

The spell checker flags possible typos. The model gives one answer for the list, based on the first eight flags or fewer. If it confirms the list, the total number of flags sets the ceiling.

## When an email is held back

Some scored emails are not published on the scoreboard:

- **Pending check review.** A check may cap Trust or Technical hygiene in public only after its failures on real emails have been reviewed by hand against the raw email. Until a check has passed that review, any email whose Trust or Technical hygiene score it would set is held back.
- **A judgment of 1 with no check behind it**, as described under the hard-fail rule.
- **Image-only emails.** An email is held back if it has fewer than 50 words of live text and still has fewer than 100 words after adding the alt text of linked images.
- **Scoring did not finish.** An email is held back when it could not be fetched.

An email whose phone rendering failed can still be published, and its layout checks show as **not verified**.

Held-back emails are not added to past boards later. Once a check passes review, it applies to boards from then on.

## Screenshots

Each screenshot is taken from the copy of the email we received, at phone width (375px). An email built wider than a phone is captured at its own width so nothing is cut off. Up to 800px it is shown at that width, and its caption says so. Wider than 800px, it is shrunk to phone width so the whole email still fits. A very long email is cut off at 6,000px.

Personal details are covered rather than the screenshot being left out. Before the capture, our own name, email addresses and postal address, codes and numbers tied to one subscriber (such as offer, member, order or account numbers) and referral links are replaced in the email's text. Images drawn for one subscriber are replaced with a grey box labeled "Personal image hidden". After the capture, the image is read again with text recognition, and anything that still shows one of those details, along with any barcode or QR code, is covered with a solid box in the email's background color. Nothing is blurred.

An email may have no screenshot when it could not be rendered, when a personal image or subscriber code or number was still showing after masking, or when we took the screenshot down, either after a request or because a personal detail was found in it after publishing. Some earlier boards are also missing screenshots for brands we hadn't yet reviewed for personal details. Some images may not load if a brand's image server blocks automated viewing. A brand can ask for a screenshot to be removed by emailing {contactEmail}.

## Corrections and removal

Send privacy, accuracy and removal requests to {contactEmail}. Brands, subscribers and anyone named or shown in an email can write.

If a request raises a credible privacy or accuracy issue, we hide the affected screenshot, scorecard or brand within one business day, then review it. After the review we restore it, correct it or remove it for good. Every decision is logged with its date and reason.

Screenshots and scores reflect the copy of the email we received. If a brand sent different versions to different subscribers, ours may not match the one you saw.

## Corrections and rescores

To request a rescore or report an error, email {contactEmail} with the subject "Rescore request:" followed by the email's id. Each scorecard has a link that fills this in. When a score is corrected, the scorecard notes the correction and its date.

We reply to rescore requests within 3 business days.
