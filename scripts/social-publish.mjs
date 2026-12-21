// Publishes approved social posts. Approval lives in the site's MySQL database
// (packages/admin, set up per docs/approvals.md), not in GitHub.
//
// For each launched site that has sites/<site>/social/ and a SOCIAL_API_TOKEN_<SITE> secret:
//   1. sync     copies every draft (sites/<site>/social/*.md and series/*.md) into the database.
//               New drafts start as pending. Editing a draft's text clears an earlier approval.
//   2. queue    asks the database for approved update posts that are due (publishAt is empty or past).
//   3. publish  an approved post whose site update is still `draft: true` gets that line removed
//               (the workflow commits it and starts a deploy). Once the update is live, the Facebook
//               post goes out and its id is saved in the database, so it is never posted twice.
//
//   node scripts/social-publish.mjs           dry run: shows the queue, changes nothing
//   node scripts/social-publish.mjs --live    syncs, un-drafts and posts
//
// Secrets: SOCIAL_API_TOKEN_<SITE> and FACEBOOK_PAGE_TOKEN_<SITE>, as environment variables or
// inside SECRETS_JSON (GitHub Actions passes toJSON(secrets)). SOCIAL_API_BASE overrides the site URL (tests).
// With --live, writes `undrafted=<site> <site>` to $GITHUB_OUTPUT when the workflow should commit and deploy.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { listSites, loadSite, updates, readMd, arg } from "./lib/sites.mjs";
import { downloadVideo, postToYouTube, postToTikTok, TIKTOK_MAX_BYTES } from "./lib/social-platforms.mjs";

const live = !!arg("live");
const GRAPH = `${process.env.GRAPH_API_BASE || "https://graph.facebook.com"}/${process.env.GRAPH_API_VERSION || "v27.0"}`;
const secrets = process.env.SECRETS_JSON ? JSON.parse(process.env.SECRETS_JSON) : {};
const secret = (name) => process.env[name] || secrets[name];
const envName = (site) => site.toUpperCase().replace(/[^A-Z0-9]/g, "_");
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");

function section(content, heading) {
  const m = content.match(new RegExp(`^## ${heading}\\s*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m"));
  return m ? m[1].replace(/<!--[\s\S]*?-->/g, "").trim() : "";
}

async function postToFacebook(token, message, link) {
  const res = await fetch(`${GRAPH}/me/feed`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, link, access_token: token }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.id) throw new Error(`Facebook answered ${res.status}: ${JSON.stringify(json.error ?? json)}`);
  return json.id;
}

// The host sometimes answers a request from GitHub's servers with its own "checking your browser"
// page (HTML that reloads itself after 5 seconds) or a 503 while its database is busy. In both cases
// social-api.php never ran, so nothing was written and the call is safe to repeat. Wait and try again;
// if the host still won't answer, the error is marked `retryLater` so the run can try at the next schedule.
const RETRY_WAIT_MS = Number(process.env.SOCIAL_API_RETRY_MS ?? 15000);
const RETRY_STATUSES = new Set([502, 503, 504]);

async function apiOnce(base, token, action, body) {
  const res = await fetch(`${base}/social-api.php?action=${action}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  if (res.ok && json?.ok) return json;
  // When the server answers with something that isn't JSON (a host check page, a PHP warning, an error page), show its start.
  const snippet = text.replace(/\s+/g, " ").trim().slice(0, 300);
  const err = new Error(`${action}: ${res.status} ${json?.error ?? `no JSON answer. The server sent: ${snippet || "(empty)"}`}`);
  err.retryLater = !json || RETRY_STATUSES.has(res.status);
  throw err;
}

async function api(base, token, action, body, tries = 4) {
  for (let i = 1; ; i++) {
    try { return await apiOnce(base, token, action, body); }
    catch (err) {
      if (!err.retryLater || i >= tries) throw err;
      console.log(`${action}: the host did not answer properly (${err.message.slice(0, 120)}). Trying again (${i + 1} of ${tries}).`);
      await new Promise((r) => setTimeout(r, RETRY_WAIT_MS * i));
    }
  }
}

/** Every draft in the repo, shaped for the database. */
function collectDrafts(site, dir, config) {
  const rel = (...p) => ["sites", site, ...p].join("/");
  const drafts = new Map(updates(site).map((u) => [u.slug, !!u.data.draft]));
  const out = [];
  const socialDir = path.join(dir, "social");
  for (const f of fs.readdirSync(socialDir).filter((f) => f.endsWith(".md")).sort()) {
    const { data, content } = readMd(path.join(socialDir, f));
    const slug = String(data.update ?? f.replace(/\.md$/, ""));
    const post = updates(site).find((u) => u.slug === slug);
    const youtube = section(content, "YouTube"), tiktok = section(content, "TikTok");
    const facebook = section(content, "Facebook"), x = section(content, "X"), video = section(content, "Video script");
    out.push({
      kind: "update", slug, title: post?.data.title ?? slug, link: data.link, file: rel("social", f),
      networks: data.networks ?? ["facebook"], facebook, x, video, youtube, tiktok, videoUrl: data.videoUrl ?? null, postDraft: drafts.get(slug) ?? true,
      publishAt: data.publishAt ? String(data.publishAt instanceof Date ? data.publishAt.toISOString() : data.publishAt) : null,
      contentHash: sha(JSON.stringify([post?.data.title, data.link, facebook, x, video, data.networks, ...(youtube || tiktok || data.videoUrl ? [youtube, tiktok, data.videoUrl] : [])])),
    });
  }
  const seriesDir = path.join(socialDir, "series");
  if (fs.existsSync(seriesDir)) {
    for (const f of fs.readdirSync(seriesDir).filter((f) => f.endsWith(".md")).sort()) {
      const { data, content } = readMd(path.join(seriesDir, f));
      out.push({
        kind: "series", slug: f.replace(/\.md$/, ""), title: data.title ?? f, link: null, file: rel("social", "series", f),
        networks: [], facebook: [data.caption, (data.hashtags ?? []).join(" ")].filter(Boolean).join("\n\n"), x: "", video: "",
        postDraft: false, publishAt: null, contentHash: sha(JSON.stringify([data, content])),
      });
    }
  }
  return out;
}

/** The first line `draft: true` inside the front matter, removed without touching anything else. */
function removeDraftLine(file) {
  const raw = fs.readFileSync(file, "utf8");
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m || !/^draft:\s*true\s*$/m.test(m[1])) return false;
  const front = m[1].replace(/^draft:\s*true\s*\r?\n?/m, "").replace(/\n+$/, "");
  fs.writeFileSync(file, raw.replace(m[0], `---\n${front}\n---`));
  return true;
}

async function isLive(url) {
  try { return (await fetch(url, { redirect: "follow" })).ok; } catch { return false; }
}

let posted = 0, failed = 0;
const undrafted = [];
for (const site of listSites()) {
  const { dir, config } = loadSite(site);
  if (!fs.existsSync(path.join(dir, "social"))) continue;
  if (!config.launched) { console.log(`${site}: not launched yet, skipping.`); continue; }
  const apiToken = secret(`SOCIAL_API_TOKEN_${envName(site)}`);
  if (!apiToken) { console.log(`${site}: no SOCIAL_API_TOKEN_${envName(site)} secret yet, so approvals are not connected. Skipping (see docs/approvals.md).`); continue; }
  const base = (process.env.SOCIAL_API_BASE || config.url).replace(/\/$/, "");
  const fbToken = secret(`FACEBOOK_PAGE_TOKEN_${envName(site)}`);
  const tiktokPrivacy = config.modules?.social?.tiktokPrivacy ?? "SELF_ONLY"; // public posts need TikTok's app audit

  try {
    if (live) {
      const r = await api(base, apiToken, "sync", { posts: collectDrafts(site, dir, config) });
      console.log(`${site}: synced (${r.added} new, ${r.updated} changed, ${r.approvalsCleared} approvals cleared).`);
    }
    const { posts } = await api(base, apiToken, "queue");
    if (!posts.length) { console.log(`${site}: nothing approved and due.`); continue; }

    for (const q of posts) {
      const name = `${site}/${q.slug}`;
      const file = path.join(dir, "content", "updates", `${q.slug}.md`);
      const isDraft = fs.existsSync(file) && !!readMd(file).data.draft;
      if (isDraft) {
        if (!live) { console.log(`${name}: approved. Would publish the site post (remove draft: true).`); continue; }
        if (removeDraftLine(file)) { undrafted.push(site); console.log(`${name}: approved. Site post published; waiting for the deploy before posting to Facebook.`); }
        continue;
      }
      const wantFb = q.networks.includes("facebook") && !q.facebookPostId;
      const wantYt = q.networks.includes("youtube") && !q.platformIds?.youtube;
      const wantTt = q.networks.includes("tiktok") && !q.platformIds?.tiktok;
      if (!wantFb && !wantYt && !wantTt) continue;
      if (!live) {
        if (wantFb) console.log(`${name}: would post to Facebook (${q.facebook.length} characters) with link ${q.link}`);
        if (wantYt) console.log(`${name}: would upload ${q.videoUrl ?? "(no videoUrl set!)"} to YouTube`);
        if (wantTt) console.log(`${name}: would upload ${q.videoUrl ?? "(no videoUrl set!)"} to TikTok (${tiktokPrivacy})`);
        continue;
      }
      if (!(await isLive(q.link))) { console.log(`${name}: ${q.link} is not live yet, will try on the next run.`); continue; }
      // The post is out. Make sure the database hears about it, or the next run would post it again.
      const record = async (label, body) => {
        for (let i = 0; i < 4; i++) {
          try { await api(base, apiToken, "posted", { slug: q.slug, ...body }); return; }
          catch (err) { console.error(`${name}: could not record ${label} (${err.message}); retrying.`); await new Promise((r) => setTimeout(r, 2000 * (i + 1))); }
        }
        console.error(`::error::${name} was posted to ${label} but not recorded. Mark it posted in /admin/ before the next run.`); failed++;
      };
      const attempt = async (label, fn) => {
        try { return await fn(); } catch (err) { console.error(`${name}: ${label}: ${err.message}`); failed++; return null; }
      };
      if (wantFb) {
        if (!q.facebook) console.log(`${name}: no Facebook text, skipping.`);
        else if (!fbToken) { console.log(`${name}: no FACEBOOK_PAGE_TOKEN_${envName(site)} set, skipping.`); failed++; }
        else {
          const id = await attempt("Facebook", () => postToFacebook(fbToken, q.facebook, q.link));
          if (id) { console.log(`${name}: posted to Facebook as ${id}.`); posted++; await record(`Facebook id ${id}`, { facebookId: id }); }
        }
      }
      let video = null;
      const needVideo = async () => (video ??= await attempt("video download", () => downloadVideo(q.videoUrl, TIKTOK_MAX_BYTES)));
      if (wantYt) {
        const creds = { clientId: secret("YOUTUBE_CLIENT_ID"), clientSecret: secret("YOUTUBE_CLIENT_SECRET"), refreshToken: secret(`YOUTUBE_REFRESH_TOKEN_${envName(site)}`) };
        if (!Object.values(creds).every(Boolean)) { console.log(`${name}: YouTube secrets not set (YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN_${envName(site)}), skipping.`); }
        else if (!q.videoUrl) { console.log(`${name}: no videoUrl in the draft, skipping YouTube.`); }
        else if (await needVideo()) {
          const text = q.youtube || q.facebook || q.title;
          const id = await attempt("YouTube", () => postToYouTube({ ...creds, title: `${q.title} #Shorts`, description: `${text}\n\n${q.link}`, video, privacy: config.modules?.social?.youtubePrivacy ?? "public" }));
          if (id) { console.log(`${name}: uploaded to YouTube as ${id}.`); posted++; await record(`YouTube id ${id}`, { platform: "youtube", id }); }
        }
      }
      if (wantTt) {
        const creds = { clientKey: secret("TIKTOK_CLIENT_KEY"), clientSecret: secret("TIKTOK_CLIENT_SECRET"), refreshToken: secret(`TIKTOK_REFRESH_TOKEN_${envName(site)}`) };
        if (!Object.values(creds).every(Boolean)) { console.log(`${name}: TikTok secrets not set (TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, TIKTOK_REFRESH_TOKEN_${envName(site)}), skipping.`); }
        else if (!q.videoUrl) { console.log(`${name}: no videoUrl in the draft, skipping TikTok.`); }
        else if (await needVideo()) {
          const id = await attempt("TikTok", () => postToTikTok({ ...creds, title: q.tiktok || q.facebook || q.title, video, privacy: tiktokPrivacy,
            onNewRefreshToken: () => console.log(`::warning::TikTok issued a new refresh token; update the TIKTOK_REFRESH_TOKEN_${envName(site)} secret if the next run fails to sign in.`) }));
          if (id) { console.log(`${name}: sent to TikTok as ${id} (${tiktokPrivacy}).`); posted++; await record(`TikTok id ${id}`, { platform: "tiktok", id }); }
        }
      }
    }
  } catch (err) {
    if (err.retryLater) {
      // Nothing was synced or posted, and the schedule runs again in two hours, so don't fail the run.
      console.log(`::warning::${site}: the site's host kept answering with a check page or a busy error (${err.message.slice(0, 200)}). Nothing changed; the next run will try again.`);
      continue;
    }
    console.error(`${site}: ${err.message}`);
    failed++;
  }
}

if (process.env.GITHUB_OUTPUT && undrafted.length) fs.appendFileSync(process.env.GITHUB_OUTPUT, `undrafted=${[...new Set(undrafted)].join(" ")}\n`);
console.log(live ? `Posted ${posted}, failed ${failed}.` : "Dry run, nothing changed.");
process.exit(failed ? 1 : 0);
