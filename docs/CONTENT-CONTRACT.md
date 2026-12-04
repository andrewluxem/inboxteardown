# Content contract

This is the interface between the scoring pipeline and the site. The pipeline
writes Markdown files with YAML frontmatter into `src/content/`; the site reads
them at build time. The Zod schemas in `src/lib/schemas.ts` enforce every rule
below, so a malformed file fails `npm run build`.

## Scoreboard: `src/content/scoreboard/YYYY-MM-DD.md`

One file per day. The filename must equal `date`. A scoreboard dated Oct 7
scores the sends from Oct 6.

```yaml
---
date: 2026-10-07                    # YYYY-MM-DD, must match the filename
generated_at: 2026-10-07T13:00:00Z  # ISO 8601 timestamp; shown in MT on the home page
rubric_version: "1.0"               # quote it, or YAML reads it as a number
emails:                             # at least one
  - id: 2026-10-06-kestrel-outdoor-1   # globally unique across ALL files; a-z, 0-9, hyphens
    brand: Kestrel Outdoor
    brand_slug: kestrel-outdoor        # a-z, 0-9, hyphens; groups emails into brand pages
    industry: ecommerce                # see industries below
    kind: campaign                     # campaign | welcome | transactional
    sent_at: 2026-10-07T00:42:00Z      # ISO 8601; the brand page buckets by MT calendar date
    send_index: 2                      # optional; this send's place among the brand's sends on this board
    send_count: 3                      # optional; how many sends the brand has on this board
    sent_at_local: "2026-10-06T18:42:00-06:00"  # optional; the send time in MT, quoted, with its offset
    subject: "LAST CHANCE!!! Ends tonight"
    preheader: "View this email in your browser"   # optional, defaults to ""
    themes: [last chance, "% off", countdown]      # optional, defaults to []
    dimensions:                        # all 8 required, no extras
      subject_preheader: { score: 2, note: "...", source: judgment }
      offer_clarity:     { score: 4, note: "...", source: judgment }
      design_hierarchy:  { score: 4, note: "...", source: judgment }
      copy_voice:        { score: 4, note: "...", source: judgment }
      cta:               { score: 4, note: "...", source: judgment }
      personalization:   { score: 3, note: "...", source: judgment }
      trust:             { score: 4, note: "...", source: both }
      technical_hygiene: { score: 1, note: "...", source: check }
    checks:                            # optional, defaults to []
      - { name: Other links, result: fail, detail: "1 of 9 links returns 404" }
      - { name: Unsubscribe link, result: pass }
    screenshot: null                   # or https://<store>.public.blob.vercel-storage.com/... (or "/shots/<file>" for fixtures)
    correction:                        # optional; set when a published score changes
      date: 2026-10-08
      note: "Technical hygiene raised from 1 to 3: the CTA link was fixed before most opens." 
---
```

Rules:

- `score` is an integer from 1 to 5. `note` is a non-empty string. `source` is
  `check`, `judgment`, or `both`.
- `checks[].name` is one of the neutral public names the scorer's export writes
  (`PUBLIC_CHECK_NAMES` in `src/lib/checks.ts`, e.g. `DMARC alignment`), shown as
  is next to the result. It names what was checked, never a failure.
- `checks[].result` is `pass`, `fail`, or `unverified` (shown as
  "Not verified"); `detail` is optional.
  Use `unverified` when a check could not reach a verdict (HTTP 403 or 429, a
  timeout, a redirect with no Location header, an image-only footer). Rubric
  v1 never lowers a score for it.
- `screenshot` is `null`, a path under `/shots/`, or an `https://` URL whose
  host ends with `.public.blob.vercel-storage.com` (no credentials, port or
  empty path). Any other URL fails the build. Real screenshots live in the
  public Blob store and are referenced by URL, never committed. The scorer's
  `site_schema_check.py` applies the same rule before handing a board over.
- Subjects are rendered as text. Merge tags such as `{{FirstName}}` show
  literally, which is intended. Quote any subject that starts with `{`, `[`,
  `*`, `!`, or contains `: `.
- `correction` is optional. When present, the scorecard shows "Corrected {date}: {note}" in the
  verdict block. Update the dimension scores themselves to the corrected values.
- `send_index`, `send_count` and `sent_at_local` are optional and set by the
  scorer's export, once per board: the brand's sends on that board (by
  `brand_slug`, withheld sends not counted) ordered by send time, 1-based.
  `send_index` and `send_count` go together; `sent_at_local` only with them.
  A brand's emails on a board all carry them or none do, numbered 1..n with
  `send_count` n. When `send_count` is 2 or more the board row, the best and
  lowest cards and the scorecard show "2nd of 3"; filters on the board never
  change it. Boards exported before Oct 28, 2026 have none and show no order.
  This is not the `-N` in the id, which is not always in send order.
- Unknown keys anywhere in an email fail the build.

### Hard-fail evidence gate (standing rule)

A score of 1 on `trust` or `technical_hygiene` caps the email publicly. The
build rejects any such score unless the email has at least one check with
`result: fail` and a non-empty `detail`.

The schema can only confirm that evidence is present, not that it is correct.
So there is a process rule too: any pipeline change that adds or alters a
hard-fail path (a check that can force a 1) must have its output reviewed
against raw evidence (status codes, headers, HTML) before that output goes
into a PR. Oct 7 is the precedent: 17 of 19 sends hard-failed on checks that
the evidence pull did not confirm.

### Rubric v1 key mapping

The content keys predate Rubric v1 and stay fixed. The pipeline's v1 slugs map
onto them, and only the display names in `src/config/rubric.ts` changed.

| Rubric v1 slug | Content key | Display name |
|---|---|---|
| `subject` | `subject_preheader` | Subject & preheader |
| `clarity` | `offer_clarity` | Clarity |
| `design` | `design_hierarchy` | Design & hierarchy |
| `copy` | `copy_voice` | Copy & voice |
| `cta` | `cta` | Call to action |
| `relevance` | `personalization` | Relevance |
| `trust` | `trust` | Trust |
| `hygiene` | `technical_hygiene` | Technical hygiene |

Each dimension `note` is the one line of evidence the rubric requires: a quote
from the email or the deciding check's output. `source` is `check` when a
check ceiling set the score, `judgment` when Jev did, `both` when Jev scored
at a ceiling a check set.

### Industries

| key | label |
|---|---|
| `ecommerce` | E-commerce |
| `fashion` | Fashion |
| `food` | Food |
| `travel` | Travel |
| `home` | Home |
| `saas` | SaaS |
| `media` | Media |
| `finance` | Finance |
| `health` | Health |
| `other` | Other |

### Derived, never stored

Computed in `src/lib/scoring.ts`. Do not write these into content.

- `total`: the sum of the 8 dimension scores, 8 to 40.
- `capped`: true when `trust.score` or `technical_hygiene.score` is 1.
- `band`: `capped` if capped, otherwise `strong` (33 to 40), `solid` (24 to 32), or `weak` (under 24).
- Ranking: non-capped emails by total descending, then capped emails by total descending.

### Brand pages

Brand pages are derived by grouping every scoreboard email by `brand_slug`.
There is no brand collection. Free pages show the 30 send days ending the day
before the newest scoreboard. A brand's industry and display name come from
its most recent send.

## Teardowns: `src/content/teardowns/YYYY-MM-DD-slug.md`

The URL is `/teardown/<slug>/`: the filename with the date prefix removed.

```yaml
---
title: "30 welcome series, scored"
number: 1                     # positive integer
date: 2026-10-07
dek: "One-sentence summary."
read_minutes: 6               # positive integer
featured_email_ids:           # optional; every id must exist in a scoreboard file
  - 2026-10-05-ledgerly-1
draft: false                  # optional, default false; drafts are excluded from production builds
---
Markdown body.
```

## Tracker: `src/content/tracker/<name>.md`

The tracker page is built from this file alone. It is served at
`/tracker/<slug>/`.

The page is always public: indexable, in the sitemap and the nav, and linked
from the home page. `published` only decides whether the data shows. Until
the file says `published: true` and has at least one day (or while there is
no file), the page is the pre-start page: "First update Nov 3" (the day
after `start`, when the first daily update appears), what counts as
started, the brands on the scoreboard now, and the signup form, with no
banner. The page, its OG image and the home card never show "Day 0" or
unpublished numbers.

Once the latest day in `days` is `end`, the tracker is final (`isFinal` in
`src/lib/tracker.ts`): the page, its OG image, the home card and the tracker
index say "Final" in place of "Day N of M", use the past tense and drop
"updated daily". Nothing else changes and the file is not edited: it stays in
the repo as that year's record. `/tracker/` lists every tracker, newest
first, so a finished one stays reachable after `CURRENT_TRACKER` moves on.

A final tracker's page opens with the wrap-up: a sentence saying the season
has wrapped up, and whole-season cards in place of the latest-day card (emails
sent with the average day against baseline, the biggest day, Thanksgiving to
Cyber Monday, the day half the cohort had started, the last brands to
start). All of it is computed from
the file by `seasonSummary` in `src/lib/tracker.ts`; nothing is hand-entered.

```yaml
---
slug: black-friday-2026
title: "Black Friday 2026 tracker"
start: 2026-11-02               # the current tracker must match CURRENT_TRACKER_START in src/lib/content.ts
end: 2026-11-30
cohort_frozen: 2026-10-26
published: false              # false: don't show data yet; the page stays public and renders the pre-start state
cohort_size: 11
updated_at: 2026-11-20T14:00:00Z   # optional (addition): shown as "Updated ..." in the eyebrow
october_avg_score: 29.1            # optional (addition): baseline for the "avg score" stat
days:                         # each date must fall within start..end
  - { date: 2026-11-02, launched_cumulative: 2, sends: 9, sends_vs_baseline: 4 }   # sends_vs_baseline is % change: 4 = +4%
brands:
  - { brand: Kestrel Outdoor, brand_slug: kestrel-outdoor, first_mention: 2026-11-02, discount: 30, sends_since: 14, avg_score: 27.4 }
    # discount: headline % off as a number 0 to 100, or null when there is none
  - { brand: Juniper Home, brand_slug: juniper-home, first_mention: 2026-10-24, discount: null, sends_since: 9, avg_score: 25.1, pre_start: true }
    # pre_start (addition, optional): true when first_mention is before start
categories:
  - { industry: ecommerce, sends_vs_baseline: 72 }
---
```

Rules (the schema enforces them; the brand check runs at build):

- Each `days[].date` falls within `start..end` and appears once.
- In date order, `launched_cumulative` never decreases.
- The latest day's `launched_cumulative` equals the number of `brands`
  (zero brands when `days` is empty).
- Every `brands[].first_mention` is on or after 2026-10-19
  (`MENTIONS_RECORDED_SINCE` in `src/lib/schemas.ts`: the first send date
  whose scorer records carry the Black Friday match).
- `brands[].pre_start` is `true` exactly when `first_mention` is before
  `start`, and absent otherwise. Such a brand counts as launched from the
  first day. The page shows its first mention as "Before Nov 2" (the start
  date), never the date, because mentions before 2026-10-19 are not
  recorded; pre-start rows sort first, by name.
- Every `brands[].brand_slug` exists in a scoreboard file.

`updated_at`, `october_avg_score` and `brands[].pre_start` were added beyond
the original spec, because the page needs an update time, an October
baseline and a way to mark mentions before `start`, and must be built from
this file alone. All three are optional; files without them still validate.

## Pages: `src/content/pages/*.md`

`methodology.md` and `privacy.md`. Frontmatter: `title`, `description`,
optional `rubric_version`, `rubric_date`. Dimension names come from
`src/config/rubric.ts`, not from these files. The bodies may use
`{contactEmail}` (rendered as a mailto link) and `{emailProvider}` (the
provider name, or `[EMAIL PROVIDER]` while unset); both are filled from
`src/config/site.ts` at build.

## Cross-file checks

These run during the build (`src/lib/content.ts`) and fail it with a message
naming the file:

- A scoreboard filename that does not match its `date`.
- An email `id` that appears in more than one file.
- A teardown that features an email id that does not exist.
- A tracker brand whose `brand_slug` is not in any scoreboard file.
- A `black-friday-2026` tracker whose `start` is not `CURRENT_TRACKER_START`
  (2026-11-02, in `src/lib/content.ts`). That constant is the one place the
  start date is set: the "Starts" page reads it, and this check keeps the
  content file (and so the launch chart) in line with it.
