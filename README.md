# jadibdev.github.io

Portfolio: Products, Open source, About. Concept: **Receipts**, so every claim links to its proof.

Next.js 16 (App Router, static export) + Motion, deployed to GitHub Pages.
The résumé stays at `/resume/`, served from the separate `resume` repo.

## Open-source ledger

- `scripts/fetch-oss.mjs` pulls my PRs, issues and review/triage threads outside my own repos from the
  GitHub API and writes `data/oss.json`. Token: `GITHUB_TOKEN`, else `gh auth token`.
- A fork PR a maintainer re-created and merged counts as **landed** only if the API confirms the re-created
  PR merged (detected from the maintainer's or bot's comment; credited to the human, not the bot).
- Repos under 50 stars are skipped (Microverse peer reviews). Override per item in `data/overrides.json`.
- `data/overrides.json` holds hand-written `note` and `lesson` per `owner/repo#number`. Lessons are mine to write.

## Run

```
node scripts/fetch-oss.mjs   # refresh data
npm run dev                  # http://localhost:3000
npm run build                # static site in out/
```

`.github/workflows/deploy.yml` fetches, builds and deploys on push to `main` and daily at 06:17 UTC.

## Status (2026-12-08)

Done: all three pages and a home page.
- Products: case files for Honestfit, G-worker, Dissent, Dissent CLI in `src/content/products.ts`. Each claim has receipts
  (files at `blob/HEAD/...` in the product repo). All three repos are public; every receipt is a link.
- About: text from the GitHub profile README (`jadibdev/jadibdev`); landed PRs come from `data/oss.json`, with
  summaries in `data/overrides.json`.
- Contact lives in `src/content/profile.ts`.
- Open source: ledger, timeline, receipts (unchanged).
- Résumé: now a page of this site at `/resume/` (`src/app/resume/page.tsx`), built from the same data
  (products, oss.json, profile.ts), so it can't drift and its in-review count refreshes on every build. Print
  styles hide the site chrome; "Print / save as PDF" button on the page.
- The old `resume` repo (served at /resume/ today) has uncommitted edits that are now superseded. At deploy,
  turn off GitHub Pages on that repo so it can't shadow the site's /resume/ path.

Live since 2026-12-08 at https://jadibdev.github.io (Pages source: GitHub Actions). Pages is turned off on the
old `resume` repo so it can't shadow /resume/; its local uncommitted edits are superseded and can be discarded.
Launched with the two-model copy review waived by the user for this launch.

Next:
1. Two-model review of all public copy (products, about, home, ledger notes, résumé); apply what's adopted.
2. Write `lesson` entries in `data/overrides.json`.
3. Résumé additions the user plans (work history, with company names and dates).
4. Bump workflow actions off Node 20 (checkout, setup-node, upload-pages-artifact, deploy-pages) when newer majors exist.
