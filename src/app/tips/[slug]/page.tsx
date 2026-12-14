import Link from "next/link";
import { notFound } from "next/navigation";
import { getEntry, getTips, formatDate } from "@/lib/site";
import { atLeastOne } from "@/lib/params";
import NewsletterBand from "@/components/store/NewsletterBand";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return atLeastOne("slug", getTips().map((t) => t.slug)); }
export async function generateMetadata({ params }: Props) {
  const e = getEntry("tips", (await params).slug);
  return e ? { title: e.title, description: e.data.summary } : {};
}

export default async function Tip({ params }: Props) {
  const t = getEntry("tips", (await params).slug);
  if (!t) notFound();
  return (
    <>
      <article className="mx-auto max-w-[820px] px-6 pb-[72px] pt-10">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-muted">
          <Link href="/tips/" className="text-accent hover:text-ink">Tips</Link> <span aria-hidden="true">/</span> {t.data.topic}
        </nav>
        <p className="m-0 text-[13px] text-muted">{t.data.topic} · {formatDate(t.data.date)}</p>
        <h1 className="glow-text m-0 mt-3 text-[36px] leading-10 md:text-[48px] md:leading-[52px]">{t.title}</h1>
        {t.data.summary && <p className="m-0 mt-5 text-lg leading-7 text-muted">{t.data.summary}</p>}
        <div className="prose-site mt-10" dangerouslySetInnerHTML={{ __html: t.html }} />
      </article>
      <NewsletterBand />
    </>
  );
}
