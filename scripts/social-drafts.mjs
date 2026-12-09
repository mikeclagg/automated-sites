// Writes social media drafts for update posts that don't have them yet:
// sites/<site>/social/<post-slug>.md with a Facebook post, an X post, and a
// short-form video script (TikTok, Reels, Shorts). Edit the drafts freely, then
// set `approved: true` to let scripts/social-publish.mjs post them.
//
//   node scripts/social-drafts.mjs                       every site, every post without drafts
//   node scripts/social-drafts.mjs --site milleresq --slug <post-slug> [--force]
import fs from "node:fs";
import path from "node:path";
import { listSites, loadSite, updates, writeMd, arg } from "./lib/sites.mjs";

const fmt = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" });
const hashtag = (s) => "#" + s.replace(/[^A-Za-z0-9]+/g, "");

function whereItApplies(tags, labels) {
  const places = tags.filter((t) => ["statewide", "maricopa", "pinal"].includes(t));
  if (places.includes("statewide")) return "It applies statewide, including Maricopa and Pinal counties.";
  if (places.length) return `It applies in ${places.map((t) => labels[t] ?? t).join(" and ")}.`;
  return "";
}

// Fits text into a limit by trimming at a word boundary.
function fit(text, max) {
  if (text.length <= max) return text;
  return text.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

function draft(config, post) {
  const d = post.data;
  const url = new URL(`/updates/${post.slug}/`, config.url).toString();
  const labels = config.modules?.feed?.tags ?? {};
  const tags = d.tags ?? [];
  const when = d.effective ? `Takes effect ${fmt(d.effective)}.` : "";
  const where = whereItApplies(tags, labels);
  const topicTags = tags.filter((t) => !["statewide", "maricopa", "pinal"].includes(t)).map((t) => hashtag(labels[t] ?? t));
  const tagsLine = [hashtag("Arizona"), ...topicTags, ...(config.modules?.social?.hashtags ?? [])].join(" ");
  const disclaimer = config.modules?.social?.disclaimer ?? "General information, not legal advice.";

  const facebook = [d.title, d.summary, [when, where].filter(Boolean).join(" "), "Our plain-language summary and a link to the court's order are on our site.", tagsLine, disclaimer].filter(Boolean).join("\n\n");

  // X counts any link as 23 characters.
  const xWhen = d.effective && d.title.includes(fmt(d.effective)) ? "" : when;
  const xBody = fit(`${d.title}. ${xWhen}`.trim().replace(/\.\./g, "."), 280 - 24 - 1);
  const x = `${xBody} ${url}`;

  const video = [
    `**Length:** 30 to 45 seconds, vertical 9:16. One person speaking to camera, captions on.`,
    ``,
    `**0-3s, hook.** On screen: "${fit(d.title, 60)}"`,
    `Say: "${d.effective ? `Arizona has a rule change taking effect ${fmt(d.effective)}.` : "Arizona just changed a court rule."} Here's what it means for you."`,
    ``,
    `**3-20s, what changed.** On screen: the rule number from the title.`,
    `Say: "${d.summary ?? ""}"`,
    ``,
    `**20-35s, who it affects.** On screen: "${where || "Who this affects"}"`,
    `Say: one sentence on who should care, in plain words.`,
    ``,
    `**35-45s, close.** On screen: "${config.domain}"`,
    `Say: "The full summary and the court's order are linked on ${config.domain}. This is general information, not legal advice."`,
    ``,
    `**Caption:** ${fit(d.title, 100)} ${tagsLine}`,
  ].join("\n");

  return {
    data: {
      update: post.slug,
      link: url,
      approved: false,
      publishAt: null,
      networks: config.modules?.social?.draftNetworks ?? ["facebook", "x", "video"],
      posted: {},
    },
    content: `<!-- Draft social posts for "${d.title}". Edit any section, then set approved: true. -->\n\n## Facebook\n\n${facebook}\n\n## X\n\n${x}\n\n## Video script\n\n${video}\n`,
  };
}

const onlySite = arg("site");
const onlySlug = arg("slug");
let made = 0;
for (const site of typeof onlySite === "string" ? [onlySite] : listSites()) {
  const { dir, config } = loadSite(site);
  if (!config.modules?.social?.enabled || !config.modules?.feed?.enabled) continue;
  const socialDir = path.join(dir, "social");
  fs.mkdirSync(socialDir, { recursive: true });
  for (const post of updates(site)) {
    if (typeof onlySlug === "string" && post.slug !== onlySlug) continue;
    const file = path.join(socialDir, `${post.slug}.md`);
    if (fs.existsSync(file) && !arg("force")) continue;
    const { data, content } = draft(config, post);
    writeMd(file, data, content);
    console.log(`Wrote ${path.relative(process.cwd(), file)}`);
    made++;
  }
}
console.log(made ? `${made} draft file(s) written.` : "Every post already has social drafts.");
