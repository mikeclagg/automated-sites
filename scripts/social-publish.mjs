// Publishes approved social drafts (sites/<site>/social/*.md) to each site's Facebook Page.
// A draft is posted when all of these hold:
//   - the site has "launched": true in site.json, so the link works
//   - the draft has approved: true, and the update post itself is not a draft
//   - publishAt is empty or in the past
//   - it has not been posted to that network yet (posted.facebook is empty)
// After posting, the post id is written back into the draft so it is never posted twice.
//
//   node scripts/social-publish.mjs           dry run: shows what would be posted
//   node scripts/social-publish.mjs --live    really posts
//
// Tokens: FACEBOOK_PAGE_TOKEN_<SITE> (for example FACEBOOK_PAGE_TOKEN_MILLERESQ), either
// as an environment variable or inside SECRETS_JSON (GitHub Actions passes toJSON(secrets)).
import fs from "node:fs";
import path from "node:path";
import { listSites, loadSite, updates, readMd, writeMd, arg } from "./lib/sites.mjs";

const live = !!arg("live");
const GRAPH = `${process.env.GRAPH_API_BASE || "https://graph.facebook.com"}/${process.env.GRAPH_API_VERSION || "v27.0"}`;
const secrets = process.env.SECRETS_JSON ? JSON.parse(process.env.SECRETS_JSON) : {};
const secret = (name) => process.env[name] || secrets[name];
const envName = (site) => site.toUpperCase().replace(/[^A-Z0-9]/g, "_");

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

let posted = 0, failed = 0;
for (const site of listSites()) {
  const { dir, config } = loadSite(site);
  const socialDir = path.join(dir, "social");
  if (!fs.existsSync(socialDir)) continue;
  if (!config.launched) { console.log(`${site}: not launched yet, skipping.`); continue; }

  const published = new Set(updates(site).filter((u) => !u.data.draft).map((u) => u.slug));
  const token = secret(`FACEBOOK_PAGE_TOKEN_${envName(site)}`);

  for (const f of fs.readdirSync(socialDir).filter((f) => f.endsWith(".md")).sort()) {
    const file = path.join(socialDir, f);
    const { data, content } = readMd(file);
    const name = `${site}/${f}`;
    if (!data.approved) continue;
    if (!published.has(data.update)) { console.log(`${name}: its update post is still a draft, waiting.`); continue; }
    if (data.publishAt && new Date(data.publishAt) > new Date()) { console.log(`${name}: scheduled for ${data.publishAt}.`); continue; }
    if (!(data.networks ?? []).includes("facebook") || data.posted?.facebook) continue;

    const message = section(content, "Facebook");
    if (!message) { console.log(`${name}: no Facebook section, skipping.`); continue; }
    if (!live) { console.log(`${name}: would post to Facebook (${message.length} characters) with link ${data.link}`); continue; }
    if (!token) { console.log(`${name}: no FACEBOOK_PAGE_TOKEN_${envName(site)} set, skipping.`); failed++; continue; }

    try {
      const id = await postToFacebook(token, message, data.link);
      data.posted = { ...(data.posted ?? {}), facebook: { id, at: new Date().toISOString() } };
      writeMd(file, data, content);
      console.log(`${name}: posted to Facebook as ${id}.`);
      posted++;
    } catch (err) {
      console.error(`${name}: ${err.message}`);
      failed++;
    }
  }
}
console.log(live ? `Posted ${posted}, failed ${failed}.` : "Dry run, nothing posted.");
process.exit(failed ? 1 : 0);
