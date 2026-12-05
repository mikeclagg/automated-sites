import Link from "next/link";
import { notFound } from "next/navigation";
import { getSite, getEntry, getPracticeAreas } from "@/lib/site";
import { atLeastOne } from "@/lib/params";
import PageHeader from "@/components/PageHeader";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return atLeastOne("slug", getPracticeAreas().map((p) => p.slug)); }
export async function generateMetadata({ params }: Props) {
  const e = getEntry("practice", (await params).slug);
  return e ? { title: e.title, description: e.data.summary } : {};
}

export default async function PracticeArea({ params }: Props) {
  const entry = getEntry("practice", (await params).slug);
  if (!entry) notFound();
  const site = getSite();
  const ref = site.referral;
  return (
    <>
      <PageHeader eyebrow="Practice area" title={entry.title} lead={entry.data.summary} />
      <div className="mx-auto max-w-6xl px-5 py-12 grid gap-12 lg:grid-cols-[1fr_18rem]">
        <div className="prose-site" dangerouslySetInnerHTML={{ __html: entry.html }} />
        <aside className="self-start rounded-[var(--radius)] border border-line bg-surface p-6 text-sm">
          {entry.data.referral ? (
            <>
              <p className="font-heading text-lg">Referred to {ref?.name || "our associate practice"}</p>
              {ref?.phone && <p className="mt-2">{ref.phone}</p>}
              {ref?.url && <a href={ref.url} className="mt-2 block text-accent underline">Visit their site</a>}
            </>
          ) : (
            <p className="font-heading text-lg">Talk with {site.business.attorney ?? site.name}</p>
          )}
          {site.cta && <Link href={site.cta.href} className="mt-4 inline-block rounded-[var(--radius)] bg-accent px-4 py-2 font-medium text-accent-ink">{site.cta.label}</Link>}
        </aside>
      </div>
    </>
  );
}
