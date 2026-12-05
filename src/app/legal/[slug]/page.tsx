import { notFound } from "next/navigation";
import { getEntry, getCollection } from "@/lib/site";
import { atLeastOne } from "@/lib/params";
import PageHeader from "@/components/PageHeader";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return atLeastOne("slug", getCollection("legal").map((e) => e.slug)); }
export async function generateMetadata({ params }: Props) {
  const e = getEntry("legal", (await params).slug);
  return e ? { title: e.title } : {};
}

export default async function Legal({ params }: Props) {
  const entry = getEntry("legal", (await params).slug);
  if (!entry) notFound();
  return (
    <>
      <PageHeader title={entry.title} />
      <div className="mx-auto max-w-6xl px-5 py-12"><div className="prose-site" dangerouslySetInnerHTML={{ __html: entry.html }} /></div>
    </>
  );
}
