import { notFound } from "next/navigation";
import { getSite, getUpdates } from "@/lib/site";
import PageHeader from "@/components/PageHeader";
import UpdateCard from "@/components/UpdateCard";
import Tag from "@/components/Tag";

export function generateMetadata() { return { title: getSite().modules.feed?.title ?? "Updates" }; }

export default function Updates() {
  if (!getSite().modules.feed?.enabled) notFound();
  const feed = getSite().modules.feed!;
  const updates = getUpdates();
  return (
    <>
      <PageHeader eyebrow={feed.eyebrow ?? "Commentary"} title={feed.title} lead={feed.intro} />
      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-muted mr-1">Filter:</span>{Object.keys(feed.tags).map((t) => <Tag key={t} tag={t} />)}</div>
        <div className="paper-list mt-6 border-b border-line">
          {updates.length ? updates.map((u) => <UpdateCard key={u.slug} entry={u} />) : <p className="py-10 text-muted">No updates published yet.</p>}
        </div>
      </div>
    </>
  );
}
