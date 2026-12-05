import { getSite, getEntry } from "@/lib/site";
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
        {entry && <div className="prose-site" dangerouslySetInnerHTML={{ __html: entry.html }} />}
      </div>
    </>
  );
}
