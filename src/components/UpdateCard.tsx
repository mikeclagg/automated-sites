import Link from "next/link";
import type { Entry } from "@/lib/site";
import { formatDate } from "@/lib/site";
import Tag from "./Tag";

export default function UpdateCard({ entry }: { entry: Entry }) {
  const d = entry.data;
  return (
    <article className="paper-card border-t border-line py-6 grid gap-2 md:grid-cols-[10rem_1fr] md:gap-8">
      <div className="text-sm text-muted">
        <time dateTime={d.date}>{formatDate(d.date)}</time>
        {d.effective && <p className="mt-1 text-accent">Effective {formatDate(d.effective, { month: "short", day: "numeric", year: "numeric" })}</p>}
      </div>
      <div>
        <h3 className="text-xl leading-snug">
          <Link href={`/updates/${entry.slug}/`} className="hover:text-accent">{entry.title}</Link>
          {d.draft && <span className="ml-2 align-middle rounded bg-accent-soft px-1.5 py-0.5 font-body text-[0.65rem] uppercase tracking-wider text-accent">Draft</span>}
        </h3>
        {d.summary && <p className="mt-2 text-muted leading-relaxed">{d.summary}</p>}
        <div className="mt-3 flex flex-wrap gap-2">{(d.tags ?? []).map((t: string) => <Tag key={t} tag={t} />)}</div>
      </div>
    </article>
  );
}
