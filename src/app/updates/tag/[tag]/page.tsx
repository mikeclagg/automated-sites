import Link from "next/link";
import { notFound } from "next/navigation";
import { getSite, getUpdates } from "@/lib/site";
import { atLeastOne } from "@/lib/params";
import PageHeader from "@/components/PageHeader";
import UpdateCard from "@/components/UpdateCard";

type Props = { params: Promise<{ tag: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return atLeastOne("tag", Object.keys(getSite().modules.feed?.tags ?? {})); }
export async function generateMetadata({ params }: Props) {
  const label = getSite().modules.feed?.tags[(await params).tag];
  return label ? { title: `${label} updates` } : {};
}

export default async function TagPage({ params }: Props) {
  const { tag } = await params;
  const feed = getSite().modules.feed;
  const label = feed?.tags[tag];
  if (!label) notFound();
  const updates = getUpdates().filter((u) => (u.data.tags ?? []).includes(tag));
  return (
    <>
      <PageHeader eyebrow={feed!.title} title={`${label} updates`} />
      <div className="mx-auto max-w-6xl px-5 py-10">
        <Link href="/updates/" className="text-sm text-accent hover:underline">← All updates</Link>
        <div className="mt-6 border-b border-line">
          {updates.length ? updates.map((u) => <UpdateCard key={u.slug} entry={u} />) : <p className="py-10 text-muted">Nothing tagged {label} yet.</p>}
        </div>
      </div>
    </>
  );
}
