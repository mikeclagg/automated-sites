import { getSite, getUpdates, absoluteUrl } from "@/lib/site";

export const dynamic = "force-static";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function GET() {
  const site = getSite();
  const items = getUpdates().slice(0, 30).map((u) => `<item><title>${esc(u.title)}</title><link>${absoluteUrl(`/updates/${u.slug}/`)}</link><guid>${absoluteUrl(`/updates/${u.slug}/`)}</guid><pubDate>${new Date(`${u.data.date}T12:00:00Z`).toUTCString()}</pubDate><description>${esc(u.data.summary ?? "")}</description></item>`).join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(site.name)}: ${esc(site.modules.feed?.title ?? "Updates")}</title><link>${site.url}</link><description>${esc(site.description)}</description>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
