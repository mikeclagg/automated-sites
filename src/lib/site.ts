// Loads the current site's config and content from sites/<SITE>/.
// Runs only at build time (static export), so plain fs reads are fine.
import defaults from "../../packages/social-options.json";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";

export type NavLink = { label: string; href: string };
export type CaseType = { value: string; label: string; route: string };
export type FooterColumn = { title: string; links: NavLink[] };
export type FaqItem = { q: string; a: string };
export type SiteConfig = {
  id: string;
  /** "store" swaps the home page, header and footer for the shop layout (src/components/store);
   *  "dispatch" for the daily news layout (src/components/dispatch). */
  layout?: "default" | "store" | "dispatch";
  /** The site name split in two for a two-color wordmark, such as ["Auto", "Synaptik"]. */
  brandParts?: [string, string];
  name: string;
  shortName: string;
  domain: string;
  url: string;
  tagline: string;
  description: string;
  /** Optional shorter text for link previews (Open Graph); description is used when it's missing. */
  shareDescription?: string;
  locale: string;
  timezone: string;
  theme: {
    /** "paper" turns on the cut-paper craft look (src/app/paper.css): layered sheets, soft shadows, torn edges, paper grain. Other sites ignore it. */
    style?: "paper";
    colors: Record<string, string>;
    fonts: { heading: string; body: string; sub?: string; /** Optional font for small headline titles (h3.text-xl); falls back to heading. */ title?: string };
    /** Font files in the site's public/ folder, written as @font-face rules. */
    fontFaces?: { family: string; src: string; weight?: string }[];
    radius: string;
    hero?: { image: string; alt: string };
    /** An image wordmark for the header, in place of the site name as text. */
    wordmark?: { image: string; alt: string; width: number; height: number };
    favicon?: string;
  };
  nav: NavLink[];
  /** blurbHtml: the blurb with links, used by the dispatch footer. */
  footer?: { blurb?: string; blurbHtml?: string; columns: FooterColumn[] };
  cta?: NavLink;
  modules: {
    practiceAreas?: { enabled: boolean; title: string };
    /** homeCount: posts on the dispatch home page. dispatchJson: also write /dispatch.json (the old hypedscifi/hypedhorror news file). */
    feed?: { enabled: boolean; title: string; intro: string; eyebrow?: string; tags: Record<string, string>; homeCount?: number; dispatchJson?: boolean };
    /** "This day in" calendar on the dispatch home page, from sites/<site>/history.json. */
    history?: { enabled: boolean; title: string; intro: string };
    calendar?: { enabled: boolean; title: string; intro: string };
    contact?: { enabled: boolean; title: string; endpoint: string; caseTypes: CaseType[] };
    social?: { enabled: boolean; accounts: { network: string; label: string; url: string }[]; voices?: { id: string; label: string; voiceId?: string; legacyIds?: string[] }[]; music?: { id: string; label: string }[]; designs?: { id: string; label: string }[] };
    store?: { enabled: boolean; title: string; intro: string; checkoutNote?: string; filters?: { id: string; label: string; includes?: string[] }[]; faq?: FaqItem[] };
    tips?: { enabled: boolean; title: string; intro: string };
    newsletter?: { enabled: boolean; action: string; method?: string; field?: string; title: string; text: string; starterNote?: string; thanks?: string };
  };
  referral?: { name: string; url: string; phone: string; email: string };
  business: {
    schemaType: string;
    legalName: string;
    attorney?: string;
    attorneyPhoto?: string;
    areaServed: string[];
    areaServedText?: string;
    address: { street: string; locality: string; region: string; postalCode: string };
    phone: string;
    email: string;
  };
  legal: { footerNotice: string };
};

export type Entry = {
  slug: string;
  title: string;
  html: string;
  data: Record<string, any>;
};

const SITE = process.env.SITE || "milleresq";
const siteDir = path.join(process.cwd(), "sites", SITE);
// Drafts show in previews (INCLUDE_DRAFTS=1) and are left out of production builds.
export const includeDrafts = process.env.INCLUDE_DRAFTS === "1";

let cached: SiteConfig | null = null;
export function getSite(): SiteConfig {
  if (!cached) cached = JSON.parse(fs.readFileSync(path.join(siteDir, "site.json"), "utf8"));
  return cached!;
}

function readEntry(file: string): Entry {
  const raw = fs.readFileSync(file, "utf8");
  const { data, content } = matter(raw);
  // gray-matter turns YAML dates into Date objects; keep them as YYYY-MM-DD strings.
  for (const k of Object.keys(data)) {
    if (data[k] instanceof Date) data[k] = data[k].toISOString().slice(0, 10);
  }
  return {
    slug: path.basename(file, ".md"),
    title: data.title ?? path.basename(file, ".md"),
    html: marked.parse(content, { async: false }) as string,
    data,
  };
}

export function getCollection(name: string): Entry[] {
  const dir = path.join(siteDir, "content", name);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => readEntry(path.join(dir, f)))
    .filter((e) => includeDrafts || !e.data.draft);
}

export function getEntry(name: string, slug: string): Entry | null {
  const file = path.join(siteDir, "content", name, `${slug}.md`);
  if (!fs.existsSync(file)) return null;
  const e = readEntry(file);
  if (e.data.draft && !includeDrafts && name !== "pages") return null;
  return e;
}

/** Newest first. Posts on the same day are ordered by publishedAt (a full timestamp) when they have one. */
export function getUpdates(): Entry[] {
  const key = (e: Entry) => `${e.data.date}|${e.data.publishedAt ?? ""}`;
  return getCollection("updates").sort((a, b) => key(b).localeCompare(key(a)));
}

export type HistoryEvent = { month: number; day: number; year: number; title: string; text: string; source?: string; url?: string };
export function getHistory(): HistoryEvent[] {
  const file = path.join(siteDir, "history.json");
  if (!fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, "utf8")).events ?? [];
}

export function getPracticeAreas(): Entry[] {
  return getCollection("practice").sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99));
}

export function getProducts(): Entry[] {
  return getCollection("products").sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99));
}

/** A product gets its own page at /shop/<slug>/ unless it only links elsewhere (href). */
export function productHref(p: Entry) {
  return p.data.href ?? `/shop/${p.slug}/`;
}

export function getTips(): Entry[] {
  return getCollection("tips").sort((a, b) => String(b.data.date).localeCompare(String(a.data.date)));
}

export type CalendarEvent = { date: string; title: string; tags: string[]; url: string; internal: boolean };
export function getCalendar(): CalendarEvent[] {
  const events: CalendarEvent[] = getUpdates()
    .filter((u) => u.data.effective)
    .map((u) => ({ date: u.data.effective, title: `Takes effect: ${u.title}`, tags: u.data.tags ?? [], url: `/updates/${u.slug}/`, internal: true }));
  const file = path.join(siteDir, "calendar.json");
  if (fs.existsSync(file)) {
    for (const e of JSON.parse(fs.readFileSync(file, "utf8")).events ?? []) events.push({ tags: [], ...e, internal: false });
  }
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { month: "long", day: "numeric", year: "numeric" }) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString(getSite().locale, { timeZone: "UTC", ...opts });
}

export function absoluteUrl(p: string) {
  return new URL(p, getSite().url).toString();
}

// True when sites/<SITE>/public has this file, so a page can skip an image that hasn't been added yet.
export function hasPublicFile(p: string) {
  return fs.existsSync(path.join(siteDir, "public", p.replace(/^\//, "")));
}

// ---- Admin approvals page (/admin/) ----
/** True when the site has social drafts, so the /admin/ approvals page ships. Approval state lives in the database. */
export function hasSocialDrafts() {
  return fs.existsSync(path.join(siteDir, "social"));
}

export type Choice = { id: string; label: string; legacyIds?: string[] };
/** The pickers shown on /admin/: voices come from the site's config, music and designs default to the shared lists. */
export function socialChoices(): { voices: Choice[]; music: Choice[]; designs: Choice[] } {
  const s = getSite().modules?.social;
  return { voices: s?.voices ?? [], music: s?.music ?? defaults.music, designs: s?.designs ?? defaults.designs };
}
