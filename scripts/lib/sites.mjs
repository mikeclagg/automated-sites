// Shared helpers for the maintenance scripts (topics, social drafts, publishing).
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export const root = process.cwd();

export function listSites() {
  return fs.readdirSync(path.join(root, "sites")).filter((s) => fs.existsSync(path.join(root, "sites", s, "site.json")));
}

export function loadSite(site) {
  const dir = path.join(root, "sites", site);
  return { dir, config: JSON.parse(fs.readFileSync(path.join(dir, "site.json"), "utf8")) };
}

// Reads a Markdown file with front matter, keeping dates as YYYY-MM-DD strings.
export function readMd(file) {
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  for (const k of Object.keys(data)) if (data[k] instanceof Date) data[k] = data[k].toISOString().slice(0, 10);
  return { data, content };
}

export function writeMd(file, data, content) {
  fs.writeFileSync(file, matter.stringify(content, data));
}

export function updates(site) {
  const dir = path.join(root, "sites", site, "content", "updates");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => ({ slug: f.replace(/\.md$/, ""), file: path.join(dir, f), ...readMd(path.join(dir, f)) }));
}

export function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? undefined : process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : true;
}
