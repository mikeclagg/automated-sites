import Link from "next/link";
import { getSite, getEntry, getPracticeAreas, getUpdates, getCalendar, formatDate } from "@/lib/site";
import UpdateCard from "@/components/UpdateCard";
import StoreHome from "@/components/store/StoreHome";
import DispatchHome from "@/components/dispatch/DispatchHome";
import PaperRidges from "@/components/PaperRidges";

// Stretch the last card so the grid has no empty cells (2 columns on tablets, 3 on desktops).
function fillLastRow(i: number, n: number) {
  if (i !== n - 1) return "";
  const sm = n % 2 === 1 ? "sm:col-span-2" : "";
  const lg = n % 3 === 1 ? "lg:col-span-3" : n % 3 === 2 ? "lg:col-span-2" : "lg:col-span-1";
  return `${sm} ${lg}`;
}

export default function Home() {
  const site = getSite();
  if (site.layout === "store") return <StoreHome />;
  if (site.layout === "dispatch") return <DispatchHome />;
  const home = getEntry("pages", "home");
  const practice = site.modules.practiceAreas?.enabled ? getPracticeAreas() : [];
  const updates = site.modules.feed?.enabled ? getUpdates().slice(0, 3) : [];
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = site.modules.calendar?.enabled ? getCalendar().filter((e) => e.date >= today).slice(0, 4) : [];
  const hero = site.theme.hero;

  return (
    <>
      <section className="paper-hero relative isolate overflow-hidden bg-ink text-paper">
        {hero && <img src={hero.image} alt={hero.alt} className="absolute inset-0 -z-10 h-full w-full object-cover object-[60%_40%] opacity-80" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/80 to-ink/10" />
        {site.theme.style === "paper" && <PaperRidges />}
        <div className="mx-auto max-w-6xl px-5 py-24 md:py-32 md:pb-40">
          <p className="text-xs uppercase tracking-[0.2em] text-highlight">{site.tagline}</p>
          <h1 className="mt-4 max-w-2xl text-4xl md:text-6xl leading-[1.08]">{home?.title ?? site.name}</h1>
          {home?.data.lead && <p className="mt-6 max-w-xl text-lg text-paper/85 leading-relaxed">{home.data.lead}</p>}
          <div className="mt-10 flex flex-wrap gap-4">
            {site.cta && <Link href={site.cta.href} className="paper-btn rounded-[var(--radius)] bg-accent px-6 py-3 font-medium text-accent-ink hover:brightness-110">{site.cta.label}</Link>}
            {site.modules.feed?.enabled && <Link href="/updates/" className="paper-btn paper-btn-alt rounded-[var(--radius)] border border-highlight/70 px-6 py-3 font-medium hover:bg-paper/10">Read Arizona law updates</Link>}
          </div>
        </div>
      </section>

      {practice.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pt-20">
          <div className="flex items-end justify-between gap-6">
            <h2 className="text-3xl">{site.modules.practiceAreas!.title}</h2>
            <Link href="/practice-areas/" className="text-sm text-accent hover:underline">All practice areas</Link>
          </div>
          <div className="paper-grid mt-8 grid gap-px overflow-hidden rounded-[var(--radius)] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {practice.map((p, i) => (
              <Link key={p.slug} href={`/practice-areas/${p.slug}/`} className={`paper-card group bg-surface p-6 hover:bg-accent-soft/40 ${fillLastRow(i, practice.length)}`}>
                <h3 className="text-xl group-hover:text-accent">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{p.data.summary}</p>
                {p.data.referral && <p className="mt-3 text-xs uppercase tracking-wider text-accent">Handled by {site.referral?.name ?? "our partner practice"}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}

      {updates.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pt-20 grid gap-12 lg:grid-cols-[1fr_20rem]">
          <div>
            <div className="flex items-end justify-between gap-6">
              <h2 className="text-3xl">{site.modules.feed!.title}</h2>
              <Link href="/updates/" className="text-sm text-accent hover:underline">All updates</Link>
            </div>
            <p className="mt-3 max-w-2xl text-muted">{site.modules.feed!.intro}</p>
            <div className="paper-list mt-6 border-b border-line">{updates.map((u) => <UpdateCard key={u.slug} entry={u} />)}</div>
          </div>
          {upcoming.length > 0 && (
            <aside className="paper-card self-start rounded-[var(--radius)] border border-line bg-surface p-6">
              <h2 className="text-xl">{site.modules.calendar!.title}</h2>
              <ol className="mt-4 space-y-4">
                {upcoming.map((e) => (
                  <li key={e.date + e.title} className="grid grid-cols-[3.5rem_1fr] gap-3">
                    <span className="text-center leading-tight">
                      <span className="block text-[0.65rem] uppercase tracking-wider text-accent">{formatDate(e.date, { month: "short" })}</span>
                      <span className="block font-heading text-2xl">{formatDate(e.date, { day: "numeric" })}</span>
                      <span className="block text-[0.65rem] text-muted">{formatDate(e.date, { year: "numeric" })}</span>
                    </span>
                    <span className="text-sm leading-snug">{e.title}</span>
                  </li>
                ))}
              </ol>
              <Link href="/calendar/" className="mt-5 inline-block text-sm text-accent hover:underline">See all key dates</Link>
            </aside>
          )}
        </section>
      )}

      {site.cta && (
        <section className="mx-auto max-w-6xl px-5 pt-20">
          <div className="paper-cta rounded-[var(--radius)] border-l-4 border-copper bg-accent-soft px-8 py-10 md:flex md:items-center md:justify-between md:gap-8">
            <div>
              <h2 className="text-2xl md:text-3xl">{home?.data.ctaTitle ?? "Get in touch"}</h2>
              {home?.data.ctaText && <p className="mt-2 max-w-xl text-muted">{home.data.ctaText}</p>}
            </div>
            <Link href={site.cta.href} className="paper-btn mt-6 inline-block shrink-0 rounded-[var(--radius)] bg-accent px-6 py-3 font-medium text-accent-ink hover:brightness-110 md:mt-0">{site.cta.label}</Link>
          </div>
        </section>
      )}
    </>
  );
}
