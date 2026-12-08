// Checks each site's watched sources (modules.feed.watch in site.json) for new
// items, such as new Arizona court rule orders, and prints them as Markdown.
// New items are recorded in sites/<site>/topics-seen.json so each one is reported once.
//
//   node scripts/find-topics.mjs                 check every site, print new items
//   node scripts/find-topics.mjs --site milleresq
//   node scripts/find-topics.mjs --fixture file.html   parse a saved page instead of fetching
//   node scripts/find-topics.mjs --dry-run       don't update topics-seen.json
//   node scripts/find-topics.mjs --out new.md    also write the report to a file
import fs from "node:fs";
import path from "node:path";
import { listSites, loadSite, arg } from "./lib/sites.mjs";

const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|’/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

// Parsers turn a page into items: { id, title, url }.
const parsers = {
  // https://www.azcourts.gov/rules/Rule-Amendments-from-Recent-Rules-Agenda-s
  // Each order is a <p> that starts with a linked "R-YY-NNNN" number.
  "azcourts-rules"(html, base) {
    const items = [];
    for (const [, p] of html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
      const t = text(p);
      const m = t.match(/^\[?\s*(R-\d{2}-\d{4})\s*\]?\s*(.+)$/);
      if (!m) continue;
      const href = p.match(/href="([^"]+)"/i)?.[1];
      const title = m[2].trim();
      // The same order number can appear twice (emergency, then permanent), so the id includes the wording.
      const id = `${m[1]}:${title.slice(0, 80)}`;
      items.push({ id, number: m[1], title, url: href ? new URL(href.replace(/&amp;/g, "&"), base).toString() : base });
    }
    return items;
  },
};

async function getHtml(url) {
  const fixture = arg("fixture");
  if (fixture) return fs.readFileSync(fixture, "utf8");
  const res = await fetch(url, { headers: { "User-Agent": "automated-sites topic check (+https://github.com)" } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.text();
}

const only = arg("site");
const sites = typeof only === "string" ? [only] : listSites();
const dry = !!arg("dry-run");
let report = "";

for (const site of sites) {
  const { dir, config } = loadSite(site);
  const watch = config.modules?.feed?.watch ?? [];
  if (!watch.length) continue;
  const seenFile = path.join(dir, "topics-seen.json");
  const seen = new Set(fs.existsSync(seenFile) ? JSON.parse(fs.readFileSync(seenFile, "utf8")) : []);
  const found = [];

  for (const source of watch) {
    const parse = parsers[source.parser];
    if (!parse) throw new Error(`Unknown parser "${source.parser}" in sites/${site}/site.json`);
    const include = source.include ? new RegExp(source.include, "i") : null;
    const items = parse(await getHtml(source.url), source.url).filter((i) => !include || include.test(i.title));
    for (const item of items) if (!seen.has(item.id)) { found.push({ ...item, source: source.name }); seen.add(item.id); }
  }

  if (found.length) {
    report += `## ${config.name} (${site})\n\n${found.length} new item${found.length === 1 ? "" : "s"}:\n\n`;
    report += found.map((i) => `- [ ] **[${i.number}](${i.url})** ${i.title}  \n  _${i.source}_`).join("\n") + "\n\n";
  }
  if (!dry) fs.writeFileSync(seenFile, JSON.stringify([...seen].sort(), null, 2) + "\n");
}

if (report) {
  report = `New items to consider for update posts. Tick the ones worth writing about, or ask Claude to draft them.\n\n${report}`;
  console.log(report);
} else {
  console.log("No new items.");
}
const out = arg("out");
if (typeof out === "string") fs.writeFileSync(out, report);
