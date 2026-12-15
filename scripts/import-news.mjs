// Adds news items to a dispatch site as update posts, one Markdown file per item.
//
//   npm run news:import -- --site hypedscifi path/to/items.json [more.json ...]
//   npm run news:import -- --site hypedscifi --dry-run path/to/items.json
//
// Each file is a JSON object with a "news_items" list, the dispatch.json shape used by
// hypedhorror.video and hypedscifi.space: id, headline, summary, category, published_at,
// dispatch_date and source_url. An item whose id already has a file is skipped, so a file can be
// imported twice safely and nothing already published is changed.
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const site = flag("--site") || process.env.SITE;
const dry = args.includes("--dry-run");
const files = args.filter((a) => a !== "--dry-run");
if (!site || !files.length) {
  console.error("Usage: npm run news:import -- --site <site> [--dry-run] <items.json> [...]");
  process.exit(1);
}
const dir = path.join("sites", site, "content", "updates");
if (!fs.existsSync(path.join("sites", site, "site.json"))) { console.error(`Unknown site "${site}"`); process.exit(1); }
fs.mkdirSync(dir, { recursive: true });

const slugify = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90).replace(/-$/, "");
const q = (s) => JSON.stringify(String(s ?? ""));

let added = 0, skipped = 0;
for (const file of files) {
  const items = JSON.parse(fs.readFileSync(file, "utf8")).news_items ?? [];
  for (const it of items) {
    if (!it.headline || !it.source_url) { console.warn(`  ! skipped an item without a headline or source_url in ${file}`); continue; }
    const slug = slugify(it.id || `${(it.dispatch_date || it.published_at || "").slice(0, 10)}-${it.headline}`);
    const out = path.join(dir, `${slug}.md`);
    if (fs.existsSync(out)) { skipped++; continue; }
    const published = it.published_at || `${it.dispatch_date}T12:00:00Z`;
    const date = String(it.dispatch_date || published).slice(0, 10);
    let host = "";
    try { host = new URL(it.source_url).hostname.replace(/^www\./, ""); } catch { console.warn(`  ! bad source_url for "${it.headline}"`); continue; }
    const category = it.category || "News";
    const md = [
      "---",
      `title: ${q(it.headline)}`,
      `date: ${date}`,
      `publishedAt: ${q(published)}`,
      `category: ${q(category)}`,
      `tags: [${slugify(category)}]`,
      `summary: ${q(it.summary)}`,
      "sources:",
      `  - label: ${q(host)}`,
      `    url: ${q(it.source_url)}`,
      "---",
      it.summary || "",
      "",
    ].join("\n");
    console.log(`  + ${slug}`);
    if (!dry) fs.writeFileSync(out, md);
    added++;
  }
}
console.log(`${dry ? "Would add" : "Added"} ${added}, skipped ${skipped} already in ${dir}`);
