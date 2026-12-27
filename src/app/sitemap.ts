import type { MetadataRoute } from "next";
import fs from "node:fs";
import path from "node:path";
import { getSite, getUpdates, getPracticeAreas, getProducts, getTips, getCollection, absoluteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const m = getSite().modules;
  const site = getSite();
  const paths = ["/", ...getCollection("legal").map((e) => `/legal/${e.slug}/`), ...getCollection("connect").map((e) => `/connect/${e.slug}/`)];
  if (fs.existsSync(path.join(process.cwd(), "sites", process.env.SITE || site.id, "content/pages/about.md"))) paths.push("/about/");
  if (m.store?.enabled) paths.push("/shop/", ...getProducts().filter((p) => !p.data.href).map((p) => `/shop/${p.slug}/`));
  if (m.tips?.enabled) paths.push("/tips/", ...getTips().map((t) => `/tips/${t.slug}/`));
  if (m.contact?.enabled) paths.push("/contact/");
  if (m.calendar?.enabled) paths.push("/calendar/");
  if (m.practiceAreas?.enabled) paths.push("/practice-areas/", ...getPracticeAreas().map((p) => `/practice-areas/${p.slug}/`));
  const updates = m.feed?.enabled ? getUpdates() : [];
  if (m.feed?.enabled) paths.push("/updates/");
  return [
    ...paths.map((p) => ({ url: absoluteUrl(p) })),
    ...updates.map((u) => ({ url: absoluteUrl(`/updates/${u.slug}/`), lastModified: u.data.updated ?? u.data.date })),
  ];
}
