// Picks the site to build (SITE env var, default "milleresq") and copies its
// public/ folder into the app's public/ folder, which is generated and git-ignored.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const site = process.env.SITE || "milleresq";
const siteDir = path.join(root, "sites", site);

if (!fs.existsSync(path.join(siteDir, "site.json"))) {
  const known = fs.readdirSync(path.join(root, "sites")).join(", ");
  console.error(`Unknown site "${site}". Known sites: ${known}`);
  process.exit(1);
}

const pub = path.join(root, "public");
fs.rmSync(pub, { recursive: true, force: true });
fs.mkdirSync(pub, { recursive: true });
const sitePub = path.join(siteDir, "public");
if (fs.existsSync(sitePub)) fs.cpSync(sitePub, pub, { recursive: true });

fs.writeFileSync(path.join(root, ".current-site"), site + "\n");
console.log(`Prepared site: ${site}`);
