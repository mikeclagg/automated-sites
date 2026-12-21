# Commentary and social posts

Each update post can go out to social media. Nothing is posted until Mike approves it.

## The flow

1. **Find topics.** Every Monday at 7 AM Arizona time, the *Find new topics* workflow checks each site's watched sources and opens a GitHub issue listing anything new, grouped by source. Sources are set in `modules.feed.watch` in `site.json`. For milleresq they are:
   - Arizona Supreme Court [rule amendments](https://www.azcourts.gov/rules/Rule-Amendments-from-Recent-Rules-Agenda-s) (probate, family law, protective orders, juvenile, civil procedure, fees) and [superior court local rules](https://www.azcourts.gov/rules/Recent-Amendments/More-Rules/Local-Rules-of-Practice-for-the-Superior-Courts) for Maricopa, Pinal and all counties.
   - Fee schedules: the [statewide superior court fees](https://www.azcourts.gov/courtfilingfees/Superior-Court-Filing-Fees), the [Maricopa Clerk's fees](https://www.clerkofcourt.maricopa.gov/services/filings/filing-fees) and [Pinal's fee page](https://www.pinalcourtsaz.gov/192/Filing-Fees). These include protective order and harassment injunction fees (currently no charge). The workflow keeps a copy of each fee table in `sites/<site>/watch/` and reports the lines that changed (`+` is new, `-` is old).
   - News: [Maricopa Superior Court](https://superiorcourt.maricopa.gov/) press releases, [Maricopa Clerk](https://www.clerkofcourt.maricopa.gov/records/press) press releases, [Pinal Superior Court](https://www.pinalcourtsaz.gov/m/newsflash) news, and a Google News search for Maricopa or Pinal superior court stories about divorce, custody, protective orders, probate or fees from the last 14 days.

   Parsers: `azcourts-rules`, `table-rows` (rules tables), `links` (news pages; `match` is a pattern for the article address, `titleStrip` removes boilerplate), `rss` (`maxAgeDays`), and `tables` (fee schedules). A source that can't be read is listed at the end of the issue instead of stopping the run. Test with saved pages: `node scripts/find-topics.mjs --site milleresq --fixtures <folder> --dry-run`, where each page is named after its source (for example `maricopa-clerk-filing-fees.html`).
2. **Draft the post.** Write the update in `sites/<site>/content/updates/` with `draft: true`, then run `npm run social:drafts`. That adds `sites/<site>/social/<post>.md` with a Facebook post, an X post, and a 30 to 45 second video script. Open a PR. The preview build shows the post.
3. **Approve.** Merge the PR (the drafts stay `draft: true`). The publish workflow copies the drafts into the site's database, and they show on the site's `/admin/` page. Press **Read** to review the text, then **Approve** (optionally with a *Hold until* time) or **Reject**. See [approvals.md](approvals.md) for the one-time database setup.
4. **Publish.** After approval, the *Publish approved social posts* workflow removes `draft: true` from the post, deploys the site, then posts the Facebook text with a link to the post and records the Facebook post id in the database so it is never posted twice. It runs every two hours, after each deploy, and on demand from the Actions tab.

## Slideshows

Short-form slideshows (carousels for Facebook and Instagram, photo posts for TikTok) live in `sites/<site>/social/series/*.md`. Each file has a caption, hashtags, the official sources its facts came from, and the date they were checked. Slides are separated by a line with only `---`, the first slide is the cover, and each slide is a `#` heading plus a few short lines or bullets.

Render them in the site's colors with `npm run social:slides -- --site milleresq` (1080x1350) or add `--size story` (1080x1920 for TikTok and Reels). Images go to `out/slides/<site>/<series>/`. The script warns if a slide has too much text to fit. Like other social posts, a series is approved on `/admin/` and posted by hand for now; press **Mark posted** afterwards.

The X post and video script are drafts to post by hand for now. X and TikTok accounts can be added to the workflow later.

Social posts only go out for a site with `"launched": true` in `site.json`, so no one gets a link to a site that isn't live yet.

## Connecting a Facebook Page (once per site)

The workflow needs a Page access token that can post to the Page. (Approvals themselves need the database setup in [approvals.md](approvals.md).)

1. As an admin of the Page, go to [Meta for Developers](https://developers.facebook.com/apps/), create an app of the **Business** type, and add the **Facebook Login for Business** product.
2. In the [Graph API Explorer](https://developers.facebook.com/tools/explorer/), choose the app, then **Get User Access Token** with the `pages_show_list`, `pages_read_engagement`, and `pages_manage_posts` permissions.
3. Exchange it for a long-lived user token in the [Access Token Debugger](https://developers.facebook.com/tools/debug/accesstoken/) ("Extend Access Token").
4. With that long-lived token, call `GET /me/accounts` in the Explorer. The `access_token` next to the Page is a Page token that does not expire.
5. In GitHub, go to **Settings → Secrets and variables → Actions** and add a repository secret named `FACEBOOK_PAGE_TOKEN_MILLERESQ` (use the site folder name in capitals for other sites).

Run the workflow by hand from the Actions tab to test it. Without `--live`, `npm run social:publish` only shows what would be posted (it needs `SOCIAL_API_TOKEN_<SITE>` in the environment).

## YouTube Shorts and TikTok (approval-gated)

Add `youtube` and/or `tiktok` to a draft's `networks`, and set `videoUrl` in its front matter to a public mp4 (for example one uploaded to the site's `public/media/`). Optional `## YouTube` and `## TikTok` sections hold the description and caption; both fall back to the Facebook text. Nothing goes out until the post is approved on `/admin/`, the same gate as Facebook. After the post is live, the workflow downloads the video, uploads it, and records the id in the database (`extra` column), so it is never sent twice.

Secrets (repository, never in git):

- YouTube: `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN_<SITE>`. Create an OAuth client in Google Cloud, enable YouTube Data API v3, and get a refresh token for the channel with the `youtube.upload` scope. An unverified API project can only upload private videos, so run Google's audit before relying on public posts. Uploads use about 1,600 quota units each of the 10,000 daily.
- TikTok: `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, `TIKTOK_REFRESH_TOKEN_<SITE>`. Register an app at developers.tiktok.com with the Content Posting API and `video.publish`. Until TikTok audits the app, posts can only be `SELF_ONLY` (private), which is the default; set `modules.social.tiktokPrivacy` in `site.json` to `PUBLIC_TO_EVERYONE` after the audit. TikTok may rotate the refresh token; the workflow warns when it does.

`node scripts/test-social-platforms.mjs` checks both uploaders against a local fake server.
