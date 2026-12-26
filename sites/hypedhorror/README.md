# hypedhorror.video

Added to automated-sites on 2026-12-25. Until now the live site was a hand-built copy of the Hyped Horror Claude artifact, which `hh_weekly.py` on Mike's PC uploaded over FTPS each Sunday. This folder rebuilds it with the shared **dispatch** layout, the same way `sites/hypedscifi` was moved.

**It does not deploy yet.** The deploy workflow skips a site until its `DEPLOY_PATH_HYPEDHORROR` secret exists, so merging this changes nothing on the server.

## What is where

| Part of the page | File |
| --- | --- |
| Hero and ticker | `content/pages/home.md` |
| Horror film industry news | `content/updates/*.md`, one file per story (90 imported, Oct 17 to Dec 20, 2026) |
| This day in blood | `history.json` (99 films from the dispatch database's anniversaries) |
| Colors, fonts, nav, footer | `site.json` |
| Fonts | `public/fonts/` (Anton, Archivo, IBM Plex Mono, SIL Open Font License) |

The build also writes `/dispatch.json` in the old format.

## Not carried over yet

The hand-built page has parts the dispatch layout doesn't have:

- the hero film of the day with its poster (`heroes.json`, `img/heroes/`),
- the release calendar (the `releases` collection),
- the per-story share pages and preview cards (`news/n-*.html`, `img/news/`),
- the White On brush font, the wordmark and the VCR-style header.

Each deploy replaces the server's files (`rsync --delete-after`), so `deploy.keep` in `site.json` lists the files deploys must leave alone: the hero posters and cards, the news preview cards and share pages (X posts link to them), the TikTok app's terms page in `apps/`, `heroes.json` and the old share image and icons. Everything else from the hand-built page (its `index.html`, stylesheet, brush font and decoration images) is replaced or removed by the first deploy. New share pages and hero cards stop appearing once the PC upload is off, because this layout doesn't make them.

## Adding news each week

```bash
npm run news:import -- --site hypedhorror path/to/news.json
```

The file is the weekly dispatch's `dispatch.json` (it has a `news_items` list). Stories already in the repo are skipped. Commit, open a PR, merge, and the deploy publishes it.

## Switching over

1. Check the preview build of this PR, then merge.
2. Add the secret `DEPLOY_PATH_HYPEDHORROR` (the site's document root on the server). If hypedhorror.video is on another cPanel account, also add `DEPLOY_HOST_HYPEDHORROR` and the other per-site secrets in `docs/deploy.md`.
3. Turn off the site upload in `hh_weekly.py` on the PC, so the weekly run and the GitHub deploy don't overwrite each other. The X scheduling (`npm run x:import`) still runs on the PC from the weekly zip and is unchanged.
4. Set `"launched": true` in `site.json` once the site is live.
