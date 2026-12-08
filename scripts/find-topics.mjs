// Checks each site's watched sources (modules.feed.watch in site.json) for new
// items, such as new Arizona court rule orders, and prints them as Markdown.
// New items are recorded in sites/<site>/topics-seen.json so each one is reported once.
//
//   node scripts/find-topics.mjs                 check every site, print new items
//   node scripts/find-topics.mjs --site milleresq
//   node scripts/find-topics.mjs --fixtures dir  read saved pages (<source-name-slug>.html) instead of fetching
//   node scripts/find-topics.mjs --dry-run       don't update topics-seen.json
//   node scripts/find-topics.mjs --out new.md    also write the report to a file
import fs from "node:fs";
import path from "node:path";
import { listSites, loadSite, arg } from "./lib/sites.mjs";

const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|’/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const abs = (href, base) => { try { return new URL(href.replace(/&amp;/g, "&"), base).toString(); } catch { return base; } };
const titleFromUrl = (u) => decodeURIComponent(new URL(u).pathname.split("/").filter(Boolean).pop() ?? "").replace(/[-_]+/g, " ").replace(/\b\w/, (c) => c.toUpperCase());

// Parsers turn a page into items: { id, title, url, detail? }.
// Each gets (html, source, state), where state is a per-source folder for snapshots.
const parsers = {
  // https://www.azcourts.gov/rules/Rule-Amendments-from-Recent-Rules-Agenda-s
  // Each order is a <p> that starts with a linked "R-YY-NNNN" number.
  "azcourts-rules"(html, source) {
    const items = [];
    for (const [, p] of html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
      const t = text(p);
      const m = t.match(/^\[?\s*(R-\d{2}-\d{4})\s*\]?\s*(.+)$/);
      if (!m) continue;
      const href = p.match(/href="([^"]+)"/i)?.[1];
      const title = m[2].trim();
      // The same order number can appear twice (emergency, then permanent), so the id includes the wording.
      items.push({ id: `${m[1]}:${title.slice(0, 80)}`, label: m[1], title, url: href ? abs(href, source.url) : source.url });
    }
    return items;
  },

  // A table whose rows each hold a linked item, such as the local rules orders page.
  "table-rows"(html, source) {
    const items = [];
    for (const [, row] of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const href = row.match(/href="([^"]+)"/i)?.[1];
      if (!href) continue;
      const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => text(c[1])).filter(Boolean);
      if (!cells.length) continue;
      items.push({ id: abs(href, source.url), label: cells[0], title: cells.slice(1).join(" · ") || cells[0], url: abs(href, source.url) });
    }
    return items;
  },

  // Links on a news page whose address matches source.match. titleStrip removes boilerplate from titles.
  links(html, source) {
    const re = new RegExp(source.match, "i");
    const items = new Map();
    for (const [, href, inner] of html.matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
      if (!re.test(href)) continue;
      const url = abs(href, source.url);
      let title = text(inner);
      if (source.titleStrip) title = title.replace(new RegExp(source.titleStrip, "i"), "").trim();
      if (!title || title.length < 12 || /^(read more|more|learn more|details)$/i.test(title)) title = titleFromUrl(url);
      if (!items.has(url) || items.get(url).title.length < title.length) items.set(url, { id: url, title, url });
    }
    return [...items.values()];
  },

  // An RSS feed, such as a Google News search. maxAgeDays drops old stories.
  rss(xml, source) {
    const maxAge = (source.maxAgeDays ?? 14) * 864e5;
    const items = [];
    for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
      const get = (tag) => (item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"))?.[1] ?? "").replace(/<!\[CDATA\[|\]\]>/g, "").trim();
      const url = get("link");
      const date = new Date(get("pubDate"));
      if (!url || (Number.isFinite(+date) && Date.now() - date > maxAge)) continue;
      items.push({ id: url, title: text(get("title")), url, label: Number.isFinite(+date) ? date.toISOString().slice(0, 10) : undefined });
    }
    return items;
  },

  // Watches the tables on a page, such as a fee schedule, and reports the lines that changed.
  tables(html, source, state) {
    const tables = [...html.matchAll(/<table[\s\S]*?<\/table>/gi)].map((m) => m[0]);
    const lines = tables.flatMap((t) => [...t.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((r) => text(r[1]))).filter(Boolean);
    if (!lines.length) return [];
    const snap = path.join(state, `${slugify(source.name)}.txt`);
    const before = fs.existsSync(snap) ? fs.readFileSync(snap, "utf8").split("\n").filter(Boolean) : null;
    if (!dry) { fs.mkdirSync(state, { recursive: true }); fs.writeFileSync(snap, lines.join("\n") + "\n"); }
    if (!before) return []; // first run: just take the snapshot
    const was = new Set(before), now = new Set(lines);
    const added = lines.filter((l) => !was.has(l)), removed = before.filter((l) => !now.has(l));
    if (!added.length && !removed.length) return [];
    const detail = [...added.slice(0, 15).map((l) => `+ ${l}`), ...removed.slice(0, 15).map((l) => `- ${l}`)];
    return [{ id: `${source.url}#${Date.now()}`, label: "Changed", title: `${added.length} line(s) added, ${removed.length} removed`, url: source.url, detail }];
  },
};

async function getHtml(source) {
  const dir = arg("fixtures");
  if (typeof dir === "string") {
    const f = fs.readdirSync(dir).find((f) => f.startsWith(slugify(source.name) + "."));
    if (!f) return "";
    return fs.readFileSync(path.join(dir, f), "utf8");
  }
  const res = await fetch(source.url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; automated-sites topic check)" } });
  if (!res.ok) throw new Error(`${source.url} answered ${res.status}`);
  return res.text();
}

const dry = !!arg("dry-run");
const only = arg("site");
const sites = typeof only === "string" ? [only] : listSites();
let report = "";
const problems = [];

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
    let items;
    try {
      items = parse(await getHtml(source), source, path.join(dir, "watch"));
    } catch (err) {
      problems.push(`${config.name}: could not read "${source.name}" (${err.message})`);
      continue;
    }
    for (const item of items) {
      if (include && !include.test(`${item.title} ${item.label ?? ""}`)) continue;
      if (seen.has(item.id)) continue;
      found.push({ ...item, source: source.name });
      seen.add(item.id);
    }
  }

  if (found.length) {
    report += `## ${config.name} (${site})\n\n${found.length} new item${found.length === 1 ? "" : "s"}:\n\n`;
    const bySource = Map.groupBy(found, (i) => i.source);
    for (const [name, items] of bySource) {
      report += `### ${name}\n\n` + items.map((i) => `- [ ] ${i.label ? `**[${i.label}](${i.url})** ${i.title}` : `[${i.title}](${i.url})`}${i.detail ? "\n" + i.detail.map((d) => `  \`${d}\``).join("\n") : ""}`).join("\n") + "\n\n";
    }
  }
  if (!dry) fs.writeFileSync(seenFile, JSON.stringify([...seen].sort(), null, 2) + "\n");
}

if (problems.length) report += `## Sources that could not be read\n\n${problems.map((p) => `- ${p}`).join("\n")}\n`;
if (report) {
  report = `New items to consider for update posts. Tick the ones worth writing about, or ask Claude to draft them.\n\n${report}`;
  console.log(report);
} else {
  console.log("No new items.");
}
const out = arg("out");
if (typeof out === "string") fs.writeFileSync(out, report);
