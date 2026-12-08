# Commentary and social posts

Each update post can go out to social media. Nothing is posted until Mike approves it.

## The flow

1. **Find topics.** Every Monday at 7 AM Arizona time, the *Find new topics* workflow checks each site's watched sources and opens a GitHub issue listing anything new. For milleresq that is the Arizona Supreme Court's [rule amendments page](https://www.azcourts.gov/rules/Rule-Amendments-from-Recent-Rules-Agenda-s), filtered to probate, family law, protective order, and juvenile rules. Sources are set in `modules.feed.watch` in `site.json`.
2. **Draft the post.** Write the update in `sites/<site>/content/updates/` with `draft: true`, then run `npm run social:drafts`. That adds `sites/<site>/social/<post>.md` with a Facebook post, an X post, and a 30 to 45 second video script. Open a PR. The preview build shows the post.
3. **Approve.** In the PR, edit the post and the social drafts as needed. To approve, remove `draft: true` from the post and set `approved: true` in the social file. Add `publishAt: 2027-01-02T16:00:00Z` to hold a social post until a set time.
4. **Publish.** Merging the PR publishes the post on the site. The *Publish approved social posts* workflow then posts the Facebook text with a link to the post, and records the Facebook post id in the social file so it is never posted twice.

The X post and video script are drafts to post by hand for now. X and TikTok accounts can be added to the workflow later.

Social posts only go out for a site with `"launched": true` in `site.json`, so no one gets a link to a site that isn't live yet.

## Connecting a Facebook Page (once per site)

The workflow needs a Page access token that can post to the Page.

1. As an admin of the Page, go to [Meta for Developers](https://developers.facebook.com/apps/), create an app of the **Business** type, and add the **Facebook Login for Business** product.
2. In the [Graph API Explorer](https://developers.facebook.com/tools/explorer/), choose the app, then **Get User Access Token** with the `pages_show_list`, `pages_read_engagement`, and `pages_manage_posts` permissions.
3. Exchange it for a long-lived user token in the [Access Token Debugger](https://developers.facebook.com/tools/debug/accesstoken/) ("Extend Access Token").
4. With that long-lived token, call `GET /me/accounts` in the Explorer. The `access_token` next to the Page is a Page token that does not expire.
5. In GitHub, go to **Settings → Secrets and variables → Actions** and add a repository secret named `FACEBOOK_PAGE_TOKEN_MILLERESQ` (use the site folder name in capitals for other sites).

Run the workflow by hand from the Actions tab to test it. Without `--live`, `npm run social:publish` only shows what would be posted.
