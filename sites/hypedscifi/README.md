# hypedscifi.space

Moved into automated-sites on 2026-12-14 from the hand-built page in `E:\Downloads\Documents\HypedScifi\site` (index.html, style.css, app.js, dispatch.json). It uses the shared **dispatch** layout (`"layout": "dispatch"`), so hypedhorror.video and the other daily-dispatch sites can reuse it with their own colors, fonts and content.

## What is where

| Part of the page | File |
| --- | --- |
| Hero, ticker, On the radar, Worth your orbit | `content/pages/home.md` (front matter) |
| The news | `content/updates/*.md`, one file per story. The newest 12 show on the home page (`modules.feed.homeCount`); all of them are at `/updates/` |
| This day in sci-fi | `history.json` |
| Colors, fonts, wordmark, nav, footer | `site.json` |
| Images and fonts | `public/img/`, `public/fonts/` |

The build also writes `/dispatch.json` in the old format, so anything that still reads it keeps working.

## Adding news (replaces `publish_site.py`)

The old `x-scheduler/publish_site.py` merged stories into `dispatch.json` on the server over FTP. With this setup the server is overwritten on every deploy, so news goes into the repo instead:

```bash
npm run news:import -- --site hypedscifi path/to/scifi-news-items-2026-12-15.json
```

The file is the same `news_items` JSON the scheduler already writes in `news-items/`. Each story becomes `content/updates/<id>.md`; stories already in the repo are skipped. Commit, open a PR, merge, and the deploy publishes it. Add `--dry-run` to only list what would be added.

You can also write a story by hand:

```markdown
---
title: "Headline"
date: 2026-12-15
publishedAt: "2026-12-15T14:00:00Z"
category: "Box Office"
tags: [box-office]
summary: "One to three sentences."
sources:
  - label: "screenrant.com"
    url: "https://screenrant.com/..."
---
Same text as the summary, or a longer write-up.
```

Add `draft: true` to keep a story out of the live site until it's approved.

## Not moved

The X scheduler (`x-scheduler/`, Task Scheduler job `x-post-scifi`) still runs on Mike's PC and doesn't touch the website, so it keeps working as before. `deploy_site.py` and `publish_site.py` are no longer needed once this site deploys from GitHub.
