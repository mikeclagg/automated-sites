import Link from "next/link";
import { notFound } from "next/navigation";
import { getSite, getEntry, getUpdates, formatDate, absoluteUrl } from "@/lib/site";
import { atLeastOne } from "@/lib/params";
import Tag from "@/components/Tag";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return atLeastOne("slug", getUpdates().map((u) => u.slug)); }
export async function generateMetadata({ params }: Props) {
  const e = getEntry("updates", (await params).slug);
  return e ? { title: e.title, description: e.data.summary, openGraph: { type: "article", publishedTime: e.data.date } } : {};
}

export default async function Update({ params }: Props) {
  const entry = getEntry("updates", (await params).slug);
  if (!entry) notFound();
  const site = getSite();
  const d = entry.data;
  const url = absoluteUrl(`/updates/${entry.slug}/`);
  const share = [
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { label: "X", href: `https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(entry.title)}` },
  ];
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: entry.title, datePublished: d.date, dateModified: d.updated ?? d.date, author: { "@type": "Person", name: site.business.attorney ?? site.name }, publisher: { "@type": "Organization", name: site.name }, mainEntityOfPage: url };

  return (
    <article className="mx-auto max-w-3xl px-5 py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {d.draft && <p className="mb-6 rounded-[var(--radius)] bg-accent-soft px-4 py-3 text-sm text-accent">Draft. Waiting for approval, and not shown on the live site.</p>}
      <Link href="/updates/" className="text-sm text-accent hover:underline">← {site.modules.feed?.title}</Link>
      <h1 className="mt-4 text-3xl md:text-4xl leading-tight">{entry.title}</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
        <span>Published <time dateTime={d.date}>{formatDate(d.date)}</time></span>
        {d.effective && <span className="text-accent">Takes effect {formatDate(d.effective)}</span>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{(d.tags ?? []).map((t: string) => <Tag key={t} tag={t} />)}</div>
      <div className="prose-site mt-10" dangerouslySetInnerHTML={{ __html: entry.html }} />
      {d.sources?.length > 0 && (
        <section className="mt-12 border-t border-line pt-6">
          <h2 className="text-lg">Sources</h2>
          <ul className="mt-3 space-y-2 text-sm">{d.sources.map((s: { label: string; url: string }) => <li key={s.url + s.label}><a href={s.url} className="text-accent underline underline-offset-2" rel="noopener">{s.label}</a></li>)}</ul>
        </section>
      )}
      <div className="mt-10 flex items-center gap-3 text-sm"><span className="text-muted">Share:</span>{share.map((s) => <a key={s.label} href={s.href} className="rounded-full border border-line px-3 py-1 hover:border-accent hover:text-accent" rel="noopener">{s.label}</a>)}</div>
      <p className="mt-10 text-xs leading-relaxed text-muted">{site.legal.footerNotice}</p>
    </article>
  );
}
