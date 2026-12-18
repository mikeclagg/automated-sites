// Fetches the slide design, voice and music picked on /admin/ and applies them to the builders.
//
//   SOCIAL_API_TOKEN_MILLERESQ=... node scripts/social-choices.mjs --site milleresq [--shorts <folder of short.json specs>]
//
// Writes out/choices/<site>.json, which `npm run social:slides` reads for each slideshow's design.
// With --shorts, each short spec whose id equals a post's slug (or ends with "-<slug>") gets
// "voice_id" (the voice's ElevenLabs id from site.json), "music" (the style id) and "design".
// A choice left on Default is not written, so the builder keeps its own default.
// SOCIAL_API_BASE overrides the site URL (tests).
import fs from "node:fs";
import path from "node:path";
import { loadSite, arg, root } from "./lib/sites.mjs";

const site = arg("site");
if (typeof site !== "string") throw new Error("Pass --site <name>");
const { config } = loadSite(site);
const token = process.env[`SOCIAL_API_TOKEN_${site.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`];
if (!token) throw new Error(`Set SOCIAL_API_TOKEN_${site.toUpperCase()} (the same token the publish workflow uses).`);
const base = (process.env.SOCIAL_API_BASE || config.url).replace(/\/$/, "");

const res = await fetch(`${base}/social-api.php?action=choices`, { headers: { Authorization: `Bearer ${token}` } });
const json = await res.json().catch(() => ({}));
if (!res.ok || !json.ok) throw new Error(`choices: ${res.status} ${json.error ?? "no JSON answer"}`);

const out = path.join(root, "out", "choices");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, `${site}.json`), JSON.stringify(json.choices, null, 2) + "\n");
console.log(`${site}: ${json.choices.length} post(s) with choices -> out/choices/${site}.json`);

const shorts = arg("shorts");
if (typeof shorts === "string") {
  const voices = config.modules?.social?.voices ?? [];
  for (const dir of fs.readdirSync(shorts, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const file = path.join(shorts, dir.name, "short.json");
    if (!fs.existsSync(file)) continue;
    const spec = JSON.parse(fs.readFileSync(file, "utf8"));
    const c = json.choices.find((x) => spec.id === x.slug || String(spec.id).endsWith(`-${x.slug}`));
    if (!c) continue;
    const voice = voices.find((v) => v.id === c.voice || v.legacyIds?.includes(c.voice));
    if (c.voice && !voice?.voiceId) console.warn(`  ${spec.id}: voice "${c.voice}" is not in ${site}/site.json; left unchanged.`);
    if (voice?.voiceId) spec.voice_id = voice.voiceId;
    if (c.music) spec.music = c.music;
    if (c.design) spec.design = c.design;
    fs.writeFileSync(file, JSON.stringify(spec, null, 2) + "\n");
    console.log(`  ${spec.id}: ${[c.design && `design ${c.design}`, voice && `voice ${voice.label}`, c.music && `music ${c.music}`].filter(Boolean).join(", ")}`);
  }
}
