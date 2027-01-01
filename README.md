<p align="center"><img src="docs/banner.svg" alt="inboxteardown: Static site for inboxteardown.com: a daily email scoreboard and a weekly teardown"></p>

# Inbox Teardown

The public, free-tier site for [inboxteardown.com](https://inboxteardown.com): a daily email
scoreboard, per-email scorecards, brand pages, a weekly teardown archive, a methodology page,
and a Black Friday tracker.

Static Astro site. No client framework. Every page reads fine with JavaScript off; JS only adds
scoreboard filtering, the "signups open soon" message, and analytics.

## Analytics and third-party scripts

Vercel Web Analytics is the only analytics. It is rendered once, in `src/layouts/Base.astro`,
and loads its script from the site's own `/_vercel/insights/` path. No other analytics or
third-party scripts are allowed. `npm run prelaunch` fails if any built page has a
`<script src>` pointing anywhere but the site itself.

## Site config

`src/config/site.ts` holds the site URL (`https://www.inboxteardown.com`), contact address,
email provider, indexing switch, and Watchlist price. `astro.config.mjs`, every page, the footer,
the privacy and methodology pages, robots.txt, OG images, and the prelaunch check read from it.
Markdown pages use `{contactEmail}` and `{emailProvider}` tokens, filled in from the config at build.

## Open Graph images

1200x630 PNGs are generated at build time by prerendered endpoints under `src/pages/og/`
(satori + resvg, no runtime functions): a default site card, the scoreboard home, one per teardown,
and one per tracker. Samples are in `docs/og-samples/`.

The Pile (`/pile/`) counts every email on every board (`src/lib/volume.ts`) and offers share
images built the same way (`src/lib/share.ts`): six cards at 1080x1350 and 1200x675 under
`/share/pile/`, plus `/share/pile/last-30-days.txt`, a paste-ready "brand - count" list. All of
them rebuild with each morning's board, so they always match the page they link back to. The display face is Archivo Narrow 700,
because satori cannot read WOFF2 or apply the variable font's width axis.

## Reader's guide

`/how-to-read/` explains how to read the scoreboard, a scorecard and a brand page. Its score
distribution, averages and worked example are computed from the boards (`src/lib/guide.ts`). If the
example scorecard is ever taken down, the page picks another one. How scores are made stays on
`/methodology/`.

## Playbooks

`src/config/playbooks.ts` lists the operator's own paid playbooks (sold on Gumroad). `/playbooks/`
shows them all, and each weekly teardown ends with one: its optional `playbook` field, or a default
picked from its title and dek. Links carry UTM tags naming the page, which Gumroad reports as visits
and sales per link. Scorecards, brand pages and the scoreboard never show a playbook, so a product
can't read as part of a score.

## Brand redirects

`src/data/brand-redirects.json` (copied from the scorer's `audit/proposals/brand-redirects.json`)
maps old email and brand page URLs to their brand-registry URLs. Each build decides which entries
go live (`src/lib/redirects.ts`): an entry is active only when the current boards no longer build
its source page and do build its destination. `src/integrations/brand-redirects.ts` logs how many
were included and skipped, and why, checks the plan against the built pages, and writes the active
ones as 308 routes into `.vercel/output/config.json` (the `@astrojs/vercel` adapter's Build Output).
Nothing is listed in `vercel.json`, so the map can land before or after the registry boards.

`src/data/brand-variants.json` lists the sender names that belong to one brand ("Sephora Sale" is
Sephora), as the scorer's registry does. The registry covers boards from Dec 16, 2026; the site merges
older boards when it reads them (`src/lib/brand-variants.ts`). The board files and email URLs stay as
published, and each old brand page redirects to the merged one. To merge another sender name, add its
slug to the brand's `variants`, and to the registry so new boards publish it merged.

## Commands

Requires Node 22+.

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Dev server at http://localhost:4321 (draft teardowns visible) |
| `npm run build` | Production build to `dist/` (fails on any content schema error) |
| `npm run preview` | Serve `dist/` locally |
| `npm test` | Vitest unit tests (scoring, brand aggregation, schemas) |
| `npm run check` | `astro check` type and template diagnostics |
| `npm run prelaunch` | Launch gate over `src/` and `dist/` (run after build). Reports every failure, exits 1 if any rule fails |
| `npm run screenshots` | Playwright screenshots into `docs/screenshots/` (run after build; first time: `npx playwright install chromium`) |

## Content contract (summary)

The scoring pipeline writes files; the site reads them. Full spec with examples:
[docs/CONTENT-CONTRACT.md](docs/CONTENT-CONTRACT.md).

- `src/content/scoreboard/YYYY-MM-DD.md`: one file per day, a list of scored emails with 8
  dimension scores (integers 1 to 5), notes, sources, and check results.
- `src/content/teardowns/YYYY-MM-DD-slug.md`: weekly articles. `draft: true` hides them in production.
- `src/content/tracker/black-friday-2026.md`: Black Friday tracker data. Until it has `published: true` and at least one day, the tracker page shows its pre-start page.
- `src/content/pages/methodology.md`: methodology prose.

Totals, caps, bands, and rankings are derived in `src/lib/scoring.ts` and never stored.
Brand pages are derived by grouping scoreboard emails by `brand_slug`.

## Adding a day of scoreboard data

1. Write `src/content/scoreboard/YYYY-MM-DD.md` where the date is the scoreboard date (sends
   from the previous day). The `date` field must match the filename.
2. Give every email a globally unique, URL-safe `id`. The convention is
   `<send date>-<brand_slug>-<n>`.
3. Run `npm run build`. A schema violation (missing dimension, score outside 1 to 5, unknown
   industry, duplicate id) fails the build and names the file and field.
4. Commit and push. The home page always shows the newest file.

## Fixtures

The fictional fixture boards, teardowns and tracker were removed when the first real boards
(2026-10-13 and 2026-10-14) were published with `scripts/publish_board.sh` from the scorer repo.
The teardown archive at /teardown/ lists every post in src/content/teardowns/; the first is the
week of 2026-10-25. The Black Friday tracker reads src/content/tracker/black-friday-2026.md and
shows its pre-start page until that file has `published: true` and at least one day; from Nov 3,
2026 it is published, in the nav and in the sitemap. The screenshots in docs/screenshots/ show the
real 2026-10-14 boards (commit f0ca8db), so they name real brands, not fixtures; regenerate them
with `npm run screenshots`.

`tests/fixtures/malformed-scoreboard.md` is a test fixture, not site content. Keep it.

## Pre-launch checklist

`npm run build && npm run prelaunch` is the checklist. It must pass before launch. It fails on:

- any third-party `<script src>` (only the site itself and Vercel's `/_vercel/insights/` path are allowed)
- any `TODO(andrew)` in `src/`
- bracketed placeholders such as `[PRICE]` or `[EMAIL PROVIDER]` in built pages
- any fixture brand name in `src/content/` (remove the fixtures, see above)
- `/privacy/` missing from the build
- `PUBLIC_SIGNUP_ENDPOINT` unset at build time (set it in the Vercel project env)
- robots.txt blocking everything (set `allowIndexing: true` in `src/config/site.ts`)
- an indexable page without an `og:image`, or one pointing at a file that isn't built
- a footer missing the contact address

Not covered by the check:

- [ ] Enable Web Analytics for the project in the Vercel dashboard (the script 404s until it is enabled).

Find remaining placeholders with `grep -rn "TODO(andrew)" src`.
