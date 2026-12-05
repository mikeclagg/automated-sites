import type { MetadataRoute } from "next";
import { getSite, getUpdates, getPracticeAreas, absoluteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const m = getSite().modules;
  const paths = ["/", "/about/", "/legal/disclaimer/", "/legal/privacy/"];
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
