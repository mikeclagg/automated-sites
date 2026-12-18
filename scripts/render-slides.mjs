// Renders slideshow scripts (sites/<site>/social/series/*.md) to PNG images in the site's colors.
// Slides are separated by a line with only "---". The first slide is the cover.
//
//   node scripts/render-slides.mjs --site milleresq                  all series, 1080x1350 (Facebook, Instagram)
//   node scripts/render-slides.mjs --site milleresq --size story     1080x1920 (TikTok, Reels, Stories)
//   node scripts/render-slides.mjs --site milleresq --series divorce-timeline
//   node scripts/render-slides.mjs --site milleresq --design dark    classic | dark | light | bold (default: the pick from /admin/, else classic)
//
// Output: out/slides/<site>/<series>[-story]/01.png, 02.png, ...
// Needs Playwright with Chromium (npx playwright install chromium on a new machine).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { marked } from "marked";
import { loadSite, readMd, arg, root } from "./lib/sites.mjs";

const site = arg("site");
if (typeof site !== "string") throw new Error("Pass --site <name>");
const sizes = { feed: [1080, 1350], story: [1080, 1920] };
const sizeName = typeof arg("size") === "string" ? arg("size") : "feed";
const [width, height] = sizes[sizeName] ?? sizes.feed;
const only = arg("series");
// Design per slideshow: --design wins, then the pick saved on /admin/ (npm run social:choices), then classic.
let picked = {};
const choicesFile = path.join(root, "out", "choices", `${site}.json`);
if (fs.existsSync(choicesFile)) picked = Object.fromEntries(JSON.parse(fs.readFileSync(choicesFile, "utf8")).filter((x) => x.kind === "series" && x.design).map((x) => [x.slug, x.design]));

const { dir, config } = loadSite(site);
const c = config.theme.colors;
const fonts = config.theme.fonts;
const disclaimer = config.modules?.social?.disclaimer ?? "";
const seriesDir = path.join(dir, "social", "series");
const files = fs.readdirSync(seriesDir).filter((f) => f.endsWith(".md") && (typeof only !== "string" || f === `${only}.md`));
if (!files.length) throw new Error(`No slideshow scripts found in ${seriesDir}`);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Designs: which slides use the dark treatment (cover colors), and the cover's top bar.
const DESIGNS = {
  classic: { dark: (n) => n === 1 },
  dark: { dark: () => true },
  light: { dark: () => false },
  bold: { dark: (n) => n === 1, boldCover: true },
};

function page(slide, n, total, design) {
  const d = DESIGNS[design] ?? DESIGNS.classic;
  const cover = d.dark(n);
  const first = n === 1;
  const big = height > 1500;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${width}px; height: ${height}px; }
  body { font-family: ${fonts.body}; background: ${d.boldCover && first ? c.accent : cover ? c.ink : c.paper}; color: ${cover ? c.paper : c.ink};
    display: flex; flex-direction: column; padding: ${big ? 120 : 84}px 84px 64px; }
  .bar { height: 14px; width: 160px; background: ${cover ? c.highlight : c.accent}; border-radius: 7px; margin-bottom: 48px; }
  main { flex: 1; display: flex; flex-direction: column; justify-content: center; padding-bottom: 40px; }
  h1 { font-family: ${fonts.heading}; font-weight: 700; line-height: 1.08; letter-spacing: -0.01em;
    font-size: ${first ? 104 : 76}px; color: ${cover ? c.paper : c.ink}; margin-bottom: 44px; }
  p, li { font-size: ${first ? 46 : 44}px; line-height: 1.38; color: ${cover ? c.highlight : c.charcoal}; }
  p + p { margin-top: 30px; }
  ul { list-style: none; }
  li { padding-left: 48px; position: relative; margin-bottom: 26px; }
  li::before { content: ""; position: absolute; left: 0; top: 22px; width: 20px; height: 20px; background: ${c.copper}; border-radius: 3px; }
  strong { color: ${cover ? c.paper : c.accent}; }
  footer { display: flex; justify-content: space-between; align-items: flex-end; gap: 32px;
    border-top: 3px solid ${cover ? c.highlight : c.line}; padding-top: 26px; font-size: 26px; color: ${cover ? c.paper : c.muted}; }
  footer b { font-family: ${fonts.heading}; font-size: 32px; color: ${cover ? c.highlight : c.ink}; display: block; margin-bottom: 6px; }
  .num { font-size: 30px; white-space: nowrap; font-weight: 600; color: ${cover ? c.highlight : c.accent}; }
  </style></head><body>
  <div class="bar"></div>
  <main>${marked.parse(slide)}</main>
  <footer><div><b>${esc(config.name)}</b>${esc(config.domain ?? "")} · ${esc(disclaimer)}</div><div class="num">${n} / ${total}</div></footer>
  </body></html>`;
}

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch {}
}
if (!chromium) {
  throw new Error("Playwright isn't installed. Run: npm i -D playwright && npx playwright install chromium");
}
const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });

for (const f of files) {
  const { content } = readMd(path.join(seriesDir, f));
  const design = typeof arg("design") === "string" ? arg("design") : picked[path.basename(f, ".md")] ?? "classic";
  if (!DESIGNS[design]) throw new Error(`Unknown design "${design}". Use: ${Object.keys(DESIGNS).join(", ")}`);
  const slides = content.split(/^---\s*$/m).map((s) => s.trim()).filter(Boolean);
  const name = path.basename(f, ".md") + (sizeName === "story" ? "-story" : "");
  const out = path.join(root, "out", "slides", site, name);
  fs.mkdirSync(out, { recursive: true });
  for (const [i, slide] of slides.entries()) {
    await tab.setContent(page(slide, i + 1, slides.length, design), { waitUntil: "load" });
    const overflow = await tab.evaluate(() => document.body.scrollHeight > window.innerHeight);
    if (overflow) console.warn(`  ${name} slide ${i + 1} is too long for ${width}x${height}; shorten it.`);
    await tab.screenshot({ path: path.join(out, `${String(i + 1).padStart(2, "0")}.png`) });
  }
  console.log(`${name} (${design}): ${slides.length} slides -> ${path.relative(root, out)}/`);
}
await browser.close();
