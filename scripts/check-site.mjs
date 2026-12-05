// Checks a built site in dist/<site>/ for internal links that point nowhere.
// Usage: SITE=milleresq npm run check
import fs from "node:fs";
import path from "node:path";

const site = process.env.SITE || "milleresq";
const dir = path.join("dist", site);
const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith(".html")) files.push(p);
  }
})(dir);

const exists = (href) => {
  const clean = decodeURI(href.split(/[?#]/)[0]);
  const p = path.join(dir, clean);
  return fs.existsSync(p) && (fs.statSync(p).isFile() || fs.existsSync(path.join(p, "index.html")));
};

let broken = 0;
for (const file of files) {
  const html = fs.readFileSync(file, "utf8");
  for (const [, href] of html.matchAll(/href="(\/[^"]*)"/g)) {
    if (href.startsWith("//") || href.startsWith("/_next/")) continue;
    if (!exists(href)) { broken++; console.log(`${path.relative(dir, file)} -> ${href}`); }
  }
}
console.log(`${files.length} pages checked, ${broken} broken internal links.`);
process.exit(broken ? 1 : 0);
