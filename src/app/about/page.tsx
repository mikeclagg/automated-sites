import { getSite, getEntry, hasPublicFile } from "@/lib/site";
import PageHeader from "@/components/PageHeader";

export function generateMetadata() {
  const e = getEntry("pages", "about");
  return { title: e?.title ?? "About", description: e?.data.description };
}

export default function About() {
  const entry = getEntry("pages", "about");
  return (
    <>
      <PageHeader eyebrow={getSite().name} title={entry?.title ?? "About"} lead={entry?.data.description} />
      <div className="mx-auto max-w-6xl px-5 py-12">
        <div className="grid gap-12 md:grid-cols-[1fr_18rem]">
          {entry && <div className="prose-site" dangerouslySetInnerHTML={{ __html: entry.html }} />}
          {entry?.data.photo && hasPublicFile(entry.data.photo) && (
            <img src={entry.data.photo} alt={entry.data.photoAlt ?? entry.title} className="paper-photo order-first w-full max-w-xs self-start rounded-[var(--radius)] border border-line md:order-last" />
          )}
        </div>
      </div>
    </>
  );
}
