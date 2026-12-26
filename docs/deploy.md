# Deploying a site to cPanel

The *Deploy sites* workflow (`.github/workflows/deploy.yml`) builds each site with `SITE=<site> npm run build` and copies `dist/<site>/` to the site's document root over SSH with rsync. It runs on every merge to `main`, does a dry run on every pull request (it lists what would change on the server and changes nothing), and you can run it by hand from the Actions tab (pick one site, and tick *dry run* to only list what would change).

A site is deployed only once its `DEPLOY_PATH_<SITE>` secret exists, so adding a new site to `sites/` never deploys it by accident.

## Secrets

Each site needs only its own `DEPLOY_PATH_<SITE>` when it lives on the same cPanel account as the others (for example `DEPLOY_PATH_AUTOSYNAPTIK` for autosynaptik.work).

Add these under **Settings → Secrets and variables → Actions → New repository secret**. `<SITE>` is the folder name in capitals, with `-` as `_` (milleresq → `MILLERESQ`).

| Secret | Example | Needed |
|---|---|---|
| `DEPLOY_PATH_<SITE>` | `/home/cpaneluser/milleresq.com` | Yes, one per site. The domain's document root, from cPanel → Domains |
| `DEPLOY_HOST` | `server123.example-host.com` | Yes. The server name or IP from cPanel → Server Information |
| `DEPLOY_USER` | `cpaneluser` | Yes. Your cPanel user name |
| `DEPLOY_SSH_KEY` | the whole private key file | Yes. See below |
| `DEPLOY_PORT` | `22` | Only if your host uses another SSH port |
| `DEPLOY_KNOWN_HOSTS` | output of `ssh-keyscan` | Recommended. Pins the server's identity |

The host, user, key, port and known hosts are shared by every site on the same cPanel account. A site on a different account can override any of them with a per-site secret, such as `DEPLOY_HOST_HYPEDHORROR`.

## Create and authorize the SSH key

1. On your computer, make a key just for deploys, with no passphrase:
   ```
   ssh-keygen -t ed25519 -C "github-deploy" -f automated-sites-deploy -N ""
   ```
   In Windows PowerShell, write `-N '""'` instead of `-N ""`, or leave `-N` off and press Enter twice at the passphrase prompt.
   This makes `automated-sites-deploy` (private) and `automated-sites-deploy.pub` (public).
2. In cPanel, open **SSH Access → Manage SSH Keys → Import Key**. Give it a name, paste the contents of `automated-sites-deploy.pub` into the *Public Key* box, and import it.
3. Back in **Manage SSH Keys**, find the key under *Public Keys* and click **Manage → Authorize**. A key that isn't authorized is refused.
4. Test it from your computer: `ssh -i automated-sites-deploy cpaneluser@server123.example-host.com` (add `-p <port>` if needed). If it's refused, ask your host to turn on SSH (shell) access for the account.
5. Save the contents of `automated-sites-deploy` (the private file, including the `BEGIN` and `END` lines) as the `DEPLOY_SSH_KEY` secret.
6. Save the server's identity: run `ssh-keyscan -p 22 server123.example-host.com` and save its output as `DEPLOY_KNOWN_HOSTS`.
7. Delete the private key file from your computer, or keep it somewhere safe.

## What the deploy changes on the server

rsync makes the document root match the build. Pages that no longer exist are removed, but these are never touched: `cgi-bin/`, `.well-known/` (used by AutoSSL), `error_log`, `.user.ini`, `php.ini`, `.htpasswd` and `.ftpquota` (cPanel's FTP quota counter). Use a dry run first if the document root holds anything else you want to keep.

After copying, the workflow checks that `https://<domain>/` answers. Until DNS and SSL are set up that check only warns.

## Launch checklist

1. Secrets above added, and a dry run shows the expected files.
2. In cPanel → SSL/TLS Status, run AutoSSL for the domain.
3. Merge to `main`, or run the workflow by hand, and open the site.
4. Set `"launched": true` in `sites/<site>/site.json` and add `FACEBOOK_PAGE_TOKEN_<SITE>` so social posts start (see [social.md](social.md)).

## Keeping server files a deploy shouldn't delete

Each deploy deletes server files that the build didn't make. To keep some, list them in the site's `site.json` under `deploy.keep`, as rsync patterns: `"/news/***"` keeps a folder and everything in it, `"/heroes.json"` one file. A file the build makes with the same name still replaces the server's copy. `sites/hypedhorror` uses this for files its old hand-built site uploaded.
