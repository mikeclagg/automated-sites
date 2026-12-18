// Renders slideshow scripts (sites/<site>/social/series/*.md) to PNG images in the site's colors.
// Slides are separated by a line with only "---". The first slide is the cover.
//
//   node scripts/render-slides.mjs --site milleresq                  all series, 1080x1350 (Facebook, Instagram)
//   node scripts/render-slides.mjs --site milleresq --size story     1080x1920 (TikTok, Reels, Stories)
//   node scripts/render-slides.mjs --site milleresq --series divorce-timeline
//   node scripts/render-slides.mjs --site milleresq --samples        4 sample slides per design for /admin/
//   node scripts/render-slides.mjs --site milleresq --design dark    classic | dark | light | bold | paper (default: the pick from /admin/, else paper on paper-style sites, else classic)
//
// Output: out/slides/<site>/<series>[-story]/01.png, 02.png, ...
// Needs Playwright with Chromium (npx playwright install chromium on a new machine).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { marked } from "marked";
import { loadSite, readMd, arg, root } from "./lib/sites.mjs";
import { deckle, grain } from "./lib/paper.mjs";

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
const defaultDesign = config.theme.style === "paper" ? "paper" : "classic";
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
  paper: { dark: (n) => n === 1 }, // paper-craft sheets with the classic colors, whatever the site theme
};

// Paper-craft version (theme.style "paper"): layered cut-paper sheets with deckled edges, soft shadows,
// paper grain and a folded corner. Same content, same colors.
function paperPage(slide, n, total, design) {
  const d = DESIGNS[design] ?? DESIGNS.classic;
  const cover = d.dark(n);
  const first = n === 1;
  const big = height > 1500;
  const inset = 44, sheetW = width - inset * 2, sheetH = height - inset * 2 - 6;
  const fold = 96;
  const sheet = deckle(sheetW, sheetH, n * 7 + 1, { amp: 4, step: 20, fold });
  const under1 = deckle(sheetW, sheetH, n * 7 + 2, { amp: 6, step: 26 });
  const under2 = deckle(sheetW, sheetH, n * 7 + 3, { amp: 6, step: 30 });
  const sheetBg = d.boldCover && first ? c.accent : cover ? c.ink : c.surface;
  const fg = cover ? c.paper : c.ink;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${width}px; height: ${height}px; overflow: hidden; }
  body { font-family: ${fonts.body}; background: ${c.paper}; color: ${fg}; position: relative; }
  body::before { content: ""; position: absolute; inset: 0; background-image: ${grain(0.05)}; mix-blend-mode: multiply; z-index: 9; pointer-events: none; }
  .layer { position: absolute; left: ${inset}px; top: ${inset}px; width: ${sheetW}px; height: ${sheetH}px; }
  .shadow { filter: drop-shadow(0 3px 2px rgba(10,26,47,.22)) drop-shadow(0 14px 18px rgba(10,26,47,.20)); }
  .under2 { transform: rotate(-1.6deg) translate(-6px, 6px); } .under2 i { background: ${cover ? c.highlight : c.copper}; }
  .under1 { transform: rotate(1.2deg) translate(8px, 2px); } .under1 i { background: ${cover ? c.accent : c.accentSoft}; }
  .layer i { display: block; width: 100%; height: 100%; }
  .under2 i { clip-path: ${under2}; } .under1 i { clip-path: ${under1}; }
  .sheet { clip-path: ${sheet}; background: ${sheetBg}; display: flex; flex-direction: column; padding: ${big ? 120 : 84}px 72px 52px; }
  .fold { position: absolute; top: 0; right: 0; width: ${fold}px; height: ${fold}px;
    background: linear-gradient(225deg, transparent 50%, ${cover ? c.highlight : c.accentSoft} 50%); filter: drop-shadow(-3px 3px 3px rgba(10,26,47,.28)); }
  .bar { height: 14px; width: 160px; background: ${cover ? c.highlight : c.accent}; margin-bottom: 48px; clip-path: ${deckle(160, 14, n, { amp: 2, step: 12 })}; }
  main { flex: 1; display: flex; flex-direction: column; justify-content: center; padding-bottom: 36px; }
  h1 { font-family: ${fonts.heading}; font-weight: 700; line-height: 1.08; letter-spacing: -0.01em;
    font-size: ${first ? 100 : 74}px; color: ${fg}; margin-bottom: 40px; }
  p, li { font-size: ${first ? 44 : 42}px; line-height: 1.38; color: ${cover ? c.highlight : c.charcoal}; }
  p + p { margin-top: 28px; }
  ul { list-style: none; }
  li { padding-left: 48px; position: relative; margin-bottom: 24px; }
  li::before { content: ""; position: absolute; left: 0; top: 20px; width: 22px; height: 22px; background: ${c.copper}; transform: rotate(8deg); box-shadow: 2px 2px 0 ${c.highlight}; }
  strong { color: ${cover ? c.paper : c.accent}; }
  footer { display: flex; justify-content: space-between; align-items: flex-end; gap: 32px;
    border-top: 4px dashed ${cover ? c.highlight : c.line}; padding-top: 24px; font-size: 25px; color: ${cover ? c.paper : c.muted}; }
  footer b { font-family: ${fonts.heading}; font-size: 32px; color: ${cover ? c.highlight : c.ink}; display: block; margin-bottom: 6px; }
  .num { font-size: 30px; white-space: nowrap; font-weight: 600; color: ${cover ? c.highlight : c.accent}; }
  </style></head><body>
  <div class="layer shadow under2"><i></i></div>
  <div class="layer shadow under1"><i></i></div>
  <div class="layer shadow"><div class="sheet" style="height:100%">
    <div class="bar"></div>
    <main>${marked.parse(slide)}</main>
    <footer><div><b>${esc(config.name)}</b>${esc(config.domain ?? "")} · ${esc(disclaimer)}</div><div class="num">${n} / ${total}</div></footer>
  </div><div class="fold"></div></div>
  </body></html>`;
}

function page(slide, n, total, design) {
  if (design === "paper") return paperPage(slide, n, total, design);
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

// --samples: the first four slides of the first slideshow in every design, as JPEGs for the /admin/ gallery
// (sites/<site>/public/admin/samples/<design>/1.jpg ... 4.jpg). Run it again after changing a design.
if (arg("samples")) {
  const { content } = readMd(path.join(seriesDir, files[0]));
  const slides = content.split(/^---\s*$/m).map((s) => s.trim()).filter(Boolean);
  for (const design of Object.keys(DESIGNS)) {
    const out = path.join(dir, "public", "admin", "samples", design);
    fs.mkdirSync(out, { recursive: true });
    for (const i of [0, 1, 2, 3]) {
      await tab.setContent(page(slides[i], i + 1, slides.length, design), { waitUntil: "load" });
      await tab.screenshot({ path: path.join(out, `${i + 1}.jpg`), type: "jpeg", quality: 82 });
    }
    console.log(`samples: ${design}`);
  }
  await browser.close();
  process.exit(0);
}

for (const f of files) {
  const { content } = readMd(path.join(seriesDir, f));
  const design = typeof arg("design") === "string" ? arg("design") : picked[path.basename(f, ".md")] ?? defaultDesign;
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
