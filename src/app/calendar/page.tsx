import { notFound } from "next/navigation";
import Link from "next/link";
import { getSite, getCalendar, formatDate } from "@/lib/site";
import PageHeader from "@/components/PageHeader";
import Tag from "@/components/Tag";

export const metadata = { title: "Key dates" };

export default function Calendar() {
  if (!getSite().modules.calendar?.enabled) notFound();
  const cal = getSite().modules.calendar!;
  const events = getCalendar();
  const months = new Map<string, typeof events>();
  for (const e of events) {
    const k = e.date.slice(0, 7);
    months.set(k, [...(months.get(k) ?? []), e]);
  }
  return (
    <>
      <PageHeader eyebrow="Calendar" title={cal.title} lead={cal.intro} />
      <div className="mx-auto max-w-4xl px-5 py-10 space-y-12">
        {[...months].map(([month, list]) => (
          <section key={month}>
            <h2 className="text-2xl border-b border-line pb-2">{formatDate(`${month}-01`, { month: "long", year: "numeric" })}</h2>
            <ul className="mt-4 space-y-5">
              {list.map((e) => (
                <li key={e.date + e.title} className="grid grid-cols-[4rem_1fr] gap-4">
                  <span className="font-heading text-3xl text-accent leading-none">{formatDate(e.date, { day: "numeric" })}</span>
                  <span>
                    {e.internal ? <Link href={e.url} className="hover:text-accent">{e.title}</Link> : <a href={e.url} className="hover:text-accent" rel="noopener">{e.title}</a>}
                    <span className="mt-2 flex flex-wrap gap-2">{e.tags.map((t) => <Tag key={t} tag={t} />)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {events.length === 0 && <p className="text-muted">No dates yet.</p>}
      </div>
    </>
  );
}
