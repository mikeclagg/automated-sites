// Builds every site in sites/ (or the ones named on the command line).
import fs from "node:fs";
import { execSync } from "node:child_process";

const all = fs.readdirSync("sites").filter((s) => fs.existsSync(`sites/${s}/site.json`));
const sites = process.argv.slice(2).length ? process.argv.slice(2) : all;
for (const site of sites) {
  console.log(`\n=== ${site} ===`);
  execSync("npm run build", { stdio: "inherit", env: { ...process.env, SITE: site } });
}
