import Link from "next/link";
import { getSite, getPracticeAreas } from "@/lib/site";
import PageHeader from "@/components/PageHeader";

export const metadata = { title: "Practice areas" };

export default function PracticeAreas() {
  const site = getSite();
  const areas = getPracticeAreas();
  return (
    <>
      <PageHeader eyebrow={site.name} title={site.modules.practiceAreas?.title ?? "Practice areas"} lead={site.referral ? `What we handle, and what we refer to ${site.referral.name}.` : undefined} />
      <div className="mx-auto max-w-6xl px-5 py-12 grid gap-6 md:grid-cols-2">
        {areas.map((a) => (
          <Link key={a.slug} href={`/practice-areas/${a.slug}/`} className="paper-card group rounded-[var(--radius)] border border-line bg-surface p-7 hover:border-accent">
            <h2 className="text-2xl group-hover:text-accent">{a.title}</h2>
            <p className="mt-2 text-muted leading-relaxed">{a.data.summary}</p>
            {a.data.referral && <p className="mt-3 text-xs uppercase tracking-wider text-accent">Handled by {site.referral?.name ?? "our partner practice"}</p>}
          </Link>
        ))}
      </div>
    </>
  );
}
