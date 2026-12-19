# automated-sites

One shared Next.js template that builds many small static websites. Each site is a folder in `sites/`. Shared code is in `src/` and `packages/`. A fix to the template reaches every site in one PR.

Sites so far: **milleresq.com** (`sites/milleresq`, a law firm), **autosynaptik.work** (`sites/autosynaptik`, a store using the store layout) and **hypedscifi.space** (`sites/hypedscifi`, a daily news dispatch using the dispatch layout) and **himbo.news** (`sites/himbo`, the HNN satire news site, dispatch layout). hypedhorror.video and the other dispatch sites are next.

## How it fits together

```
sites/<site>/
  site.json        name, domain, theme colors and fonts, nav, which modules are on
  forms.json       where contact form messages go (read on the server only)
  calendar.json    extra dates for the Key dates page
  content/
    pages/         home.md, about.md
    practice/      one Markdown file per practice area or service
    updates/       the feed: one Markdown file per post
    legal/         disclaimer.md, privacy.md
  public/          images and other files served as-is
src/               the shared Next.js template (static export)
packages/forms/    contact.php, the shared form handler
packages/hosting/  .htaccess shared by every cPanel vhost
packages/admin/    PHP backend for the /admin/ post approvals (MySQL), see docs/approvals.md
scripts/           build, build-all, link check
```

### Modules

Each site switches modules on in `site.json`:

| Module | What it adds |
| --- | --- |
| `practiceAreas` | `/practice-areas/` and one page per file in `content/practice/` |
| `feed` | `/updates/`, one page per post, tag pages, and `/rss.xml` |
| `calendar` | `/calendar/`, built from post `effective` dates plus `calendar.json` |
| `contact` | `/contact/` and `contact.php`, routing each case type to an address |
| `social` | Social links in the footer, plus social drafts and publishing (see [docs/social.md](docs/social.md)) |
| `store` | `/shop/` with filters and FAQ, and `/shop/<slug>/` for each file in `content/products/` that has no `href` |
| `tips` | `/tips/` and one page per file in `content/tips/` |
| `history` | "This day in" calendar on the dispatch home page, from `history.json` |
| `newsletter` | Email sign-up form (beehiiv) on the home page; set `action` to the provider's form URL |

Routes for modules a site leaves off are removed from its build.

### Layouts

`"layout": "store"` in `site.json` swaps the home page, header and footer for the store versions in `src/components/store/` (hero with email sign-up, proof strip, demo, packs, newsletter band). `"layout": "dispatch"` is the daily news look from hypedscifi.space (`src/components/dispatch/`, styles in `src/app/dispatch.css`): hero and ticker, the newest feed posts as cards with a link to their source, the `history` calendar, and On the radar and watchlist blocks, all written in `content/pages/home.md`. News can be imported with `npm run news:import` (see `sites/hypedscifi/README.md`), and `modules.feed.dispatchJson` also writes `/dispatch.json`. The default layout is the law-firm one. Fonts can be self-hosted with `theme.fontFaces` (files in the site's `public/fonts/`), and `theme.fonts.sub` sets the font for labels, buttons and card titles.

## Writing an update post

Add a Markdown file to `sites/<site>/content/updates/`:

```markdown
---
title: "Probate Rule 3(d): non-probate claims need their own pleading"
date: 2026-12-05          # published
effective: 2027-01-01     # optional, adds it to Key dates
tags: [statewide, probate]
summary: One or two sentences for lists, RSS, and social posts.
draft: true               # stays off the live site until approved
sources:
  - label: "Arizona Supreme Court order R-26-0002"
    url: "https://www.azcourts.gov/..."
---
Body in Markdown.
```

Posts with `draft: true` appear only in preview builds. Approving a post means removing that line and merging the PR.

## Social posts and topics

See [docs/social.md](docs/social.md). In short: `npm run topics` checks for new source material, `npm run social:drafts` writes social drafts for new posts, and approved drafts are posted to Facebook by a GitHub workflow after merge.

## Building

```bash
npm install
SITE=milleresq npm run dev                   # local preview at http://localhost:3000
SITE=milleresq INCLUDE_DRAFTS=1 npm run build # preview build, drafts included
SITE=milleresq npm run build                 # production build -> dist/milleresq/
SITE=milleresq npm run check                 # find broken internal links in the build
npm run build:all                            # every site
```

`dist/<site>/` is plain static files plus `contact.php` and `.htaccess`. The *Deploy sites* workflow copies it to the site's cPanel document root over SSH on every merge to `main`; see [docs/deploy.md](docs/deploy.md) for the secrets and SSH key setup.

## Adding a new site

1. Copy `sites/milleresq` to `sites/<new-site>`.
2. Edit `site.json`: name, domain, colors, fonts, nav, and modules.
3. Replace the content and `public/` images.
4. `SITE=<new-site> npm run dev` and check every page.
5. Add its `DEPLOY_PATH_<SITE>` secret to start deploying it (see [docs/deploy.md](docs/deploy.md)).
