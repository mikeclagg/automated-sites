import { notFound } from "next/navigation";
import Link from "next/link";
import { getSite, getTips, formatDate } from "@/lib/site";

export const metadata = { title: "Tips" };

export default function Tips() {
  const m = getSite().modules.tips;
  if (!m?.enabled) notFound();
  const tips = getTips();
  return (
    <section className="mx-auto max-w-[1200px] px-6 pb-[88px] pt-16">
      <p className="eyebrow m-0">Tips</p>
      <h1 className="glow-text m-0 mt-4 text-[40px] leading-[44px] md:text-[56px] md:leading-[60px]">{m?.title ?? "Tips"}</h1>
      {m?.intro && <p className="m-0 mt-4 max-w-[640px] text-lg leading-7 text-muted">{m.intro}</p>}
      {tips.length ? (
        <div className="mt-10 grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))]">
          {tips.map((t) => (
            <Link key={t.slug} href={`/tips/${t.slug}/`} className="flex flex-col gap-2.5 glow-highlight rounded-2xl border border-line bg-surface p-6 text-ink hover:border-accent">
              <span className="text-[13px] leading-[18px] text-muted">{t.data.topic} · {formatDate(t.data.date)}</span>
              <span className="font-sub text-xl font-semibold leading-[26px]">{t.title}</span>
              {t.data.summary && <span className="text-muted">{t.data.summary}</span>}
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-10 text-muted">The first tips arrive with the newsletter. <Link href="/#starter" className="text-accent hover:text-ink">Get them by email</Link>.</p>
      )}
    </section>
  );
}
