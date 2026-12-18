# Post approvals (MySQL)

Social posts are approved on each site's `/admin/` page, and the approval is stored in a MySQL database on the site's cPanel account. GitHub is no longer part of approving.

## How it works

```
sites/<site>/social/*.md ──(publish workflow: sync)──> MySQL table social_posts <──(Approve / Reject)── /admin/
                                                             │
                                          (publish workflow: queue)
                                                             ▼
                      remove `draft: true` ─> deploy ─> post is live ─> post to Facebook ─> save the Facebook id
```

- The draft **text** stays in git (`sites/<site>/social/`). The **decision** (pending, approved, rejected, when, by whom, hold-until time, Facebook post id) lives in the database, with a log in `social_post_events`.
- The *Publish approved social posts* workflow runs on pushes to `main`, after each deploy, and every two hours. It copies new drafts into the database, so they show up on `/admin/`. Editing a draft's text clears an earlier approval, so what you approved is what goes out.
- Approving an update that is still `draft: true` approves both the site post and its social posts. The workflow removes `draft: true`, commits that to `main`, starts a deploy, and posts to Facebook only after the deploy is done and the post's page answers. A post held with a "Hold until" time waits for that time.
- Slideshows, X and TikTok are still posted by hand: approve, post, then press **Mark posted**.
- `/admin/api.php` (the page's backend) works only for a signed-in user, so the host's password protection on `/admin/` is what keeps strangers out. `/social-api.php` (the workflow's backend) accepts only a long secret token.

Why MySQL on the host: the sites already run PHP there, the database is on the same server as the page (no extra account, SDK or open port), and one database serves every site (the `site` column). CouchDB and Firebase would each need their own client code and access rules, and the PostgreSQL option is not offered on every shared host.

Code: `packages/admin/` (PHP), `src/app/admin/` (the page), `scripts/social-publish.mjs` (workflow side), `scripts/postbuild.mjs` (copies the PHP into sites that have `social/`). The tables are created automatically on first use.

## One-time setup (the first site, then once per cPanel account)

Credentials never go in the repo. You do these yourself:

1. **Create the database.** cPanel → *MySQL Databases*: create a database (for example `cpuser_sites`), create a user with a strong password, and add the user to the database with *All Privileges*.
2. **Create the config file** in the account's home folder, *above* the web roots: cPanel → *File Manager* → home directory → *New File* → `automated-sites.config.php`:
   ```php
   <?php
   return [
     'db' => [
       'dsn'  => 'mysql:host=localhost;dbname=cpuser_sites;charset=utf8mb4',
       'user' => 'cpuser_sites',
       'pass' => 'THE-DATABASE-PASSWORD',
     ],
     // One secret per site, 24+ random characters. The same value goes in GitHub (step 4).
     'tokens' => [
       'milleresq' => 'A-LONG-RANDOM-SECRET',
     ],
   ];
   ```
   Set its permissions to 600. A second site on the same account only needs another line under `tokens` (and uses the same database; rows are kept apart by site).
3. **Password-protect `/admin/`.** cPanel → *Directory Privacy* → the site's document root → the `admin` folder → turn on protection and add a user. (The deploy never touches `admin/.htaccess`, which this creates.) If `/admin/` shows "Sign in first" even after signing in, tell Claude: the host isn't passing the user name to PHP.
4. **Add the GitHub secret.** Repository → *Settings → Secrets and variables → Actions*: `SOCIAL_API_TOKEN_MILLERESQ` = the same secret as in step 2 (use the site folder name in capitals for other sites). `FACEBOOK_PAGE_TOKEN_<SITE>` stays as it is.
5. **Merge, let the deploy finish, then run the workflow** (Actions → *Publish approved social posts* → Run workflow). Open `https://<domain>/admin/`: the drafts are listed as pending.

Until the `SOCIAL_API_TOKEN_<SITE>` secret exists the workflow skips that site and posts nothing.

## Day to day

1. Open `/admin/`, press **Read** to see the Facebook, X and video text, then **Approve** (optionally set *Hold until*) or **Reject**.
2. Within two hours the post is published on the site, the site is redeployed, and the Facebook post goes out. To go faster, run the workflow from the Actions tab.
3. To change the text, edit the file in `sites/<site>/social/` (the **Read** panel links to it) and merge. The post goes back to pending.

## If something goes wrong

- *"The approvals database is not set up yet"*: the config file in step 2 isn't found in a parent folder of the web root. Set the `AUTOMATED_SITES_CONFIG` environment variable, or move the file up one level.
- A post went to Facebook but the workflow could not record it: the run fails with an error naming the post. Press **Mark posted** on `/admin/` before the next run so it is not posted twice.
- To stop publishing, press **Reject** (or **Back to pending**) before the next run.

## Slide design, voice and music

Each draft on `/admin/` has three pickers: **Slide design**, **Voice** and **Music**. Press **Save choices** after changing them. The choices are stored in the database with the draft (editing the draft's text does not clear them, and they do not change the approval).

- **Voices** are listed per site in `sites/<site>/site.json` under `modules.social.voices` (`id`, `label`, ElevenLabs `voiceId`; the `id` is the ElevenLabs voice id itself, and optional `legacyIds` map older saved names to it). milleresq.com has Juniper - Biz Casual, Caty  -Wry and Aless -Warm. A site with no list shows no voice picker.
- **Music** (Inspired, EDM, Professional, Somber) and **slide designs** (classic, dark, light, bold, paper) default to `packages/social-options.json`. A site can replace either list with `modules.social.music` or `modules.social.designs`.
- `npm run social:slides` uses the saved design after `npm run social:choices -- --site <site>` has downloaded the choices (needs `SOCIAL_API_TOKEN_<SITE>`). `--design <name>` overrides it.
- `npm run social:choices -- --site milleresq --shorts <folder of shorts>` also writes `voice_id`, `music` and `design` into each matching `short.json` (the spec id equals the post slug or ends with `-<slug>`). The short builder already reads `voice_id`; it must map `music` to a background-bed folder and may read `design`.

The designs are previewed above the draft list on `/admin/`: four sample slides per design, click one to enlarge (arrow keys or Previous/Next, Esc to close). The images are `sites/<site>/public/admin/samples/<design>/1.jpg` to `4.jpg`, so they sit behind the same password as the admin page. Regenerate them after changing a design: `npm run social:slides -- --site <site> --samples`. A design with no sample images is left out of the gallery.
