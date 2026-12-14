import Link from "next/link";
import { getSite, getEntry, getProducts, getTips, formatDate } from "@/lib/site";
import NewsletterForm from "./NewsletterForm";
import ProductCard from "./ProductCard";
import NewsletterBand from "./NewsletterBand";

type Item = { title: string; text: string };

export default function StoreHome() {
  const site = getSite();
  const home = getEntry("pages", "home");
  const d = home?.data ?? {};
  const nl = site.modules.newsletter?.enabled ? site.modules.newsletter : undefined;
  const packs = site.modules.store?.enabled ? getProducts().filter((p) => p.data.home) : [];
  const tips = site.modules.tips?.enabled ? getTips().slice(0, 3) : [];
  const hero = site.theme.hero;
  const demo = d.demo;

  return (
    <>
      <section id="starter" className="mx-auto flex max-w-[1200px] scroll-mt-4 flex-wrap items-center gap-12 px-6 pb-14 pt-[72px]">
        <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-6">
          {d.eyebrow && <p className="eyebrow m-0">{d.eyebrow}</p>}
          <h1 className="glow-text m-0 text-[44px] leading-[48px] md:text-[64px] md:leading-[68px]">{home?.title ?? site.name}</h1>
          {d.lead && <p className="m-0 max-w-[560px] text-lg leading-7 text-muted">{d.lead}</p>}
          {nl && <NewsletterForm id="hero-email" action={nl.action} method={nl.method} field={nl.field} label="Get the free starter pack" thanks={nl.thanks} />}
          {nl?.starterNote && <p className="m-0 text-[13px] leading-[18px] text-muted">{nl.starterNote}</p>}
        </div>
        {hero && (
          <div className="flex min-w-0 flex-[1_1_420px] justify-center">
            <img src={hero.image} alt={hero.alt} width={1200} height={1200} className="glow-hero aspect-square w-full max-w-[520px] rounded-[28px] border border-line object-cover" />
          </div>
        )}
      </section>

      {d.proof?.length > 0 && (
        <section aria-label="Why these work" className="border-y border-line bg-surface">
          <div className="mx-auto grid max-w-[1200px] gap-6 px-6 py-7 [grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
            {d.proof.map((p: Item) => (
              <div key={p.title}>
                <p className="m-0 mb-1 font-sub font-semibold text-accent">{p.title}</p>
                <p className="m-0 text-muted">{p.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {demo && (
        <section className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-14 px-6 py-[88px]">
          {demo.video ? (
            <video src={demo.video} poster={demo.poster || undefined} controls playsInline preload="metadata" className="mx-auto aspect-[9/16] w-[300px] flex-none glow-highlight rounded-3xl border border-line bg-surface" />
          ) : (
            <div className="mx-auto flex aspect-[9/16] w-[300px] flex-none items-center justify-center glow-highlight rounded-3xl border border-line bg-surface p-4 text-center text-muted">{demo.placeholder}</div>
          )}
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5">
            {demo.eyebrow && <p className="eyebrow m-0">{demo.eyebrow}</p>}
            <h2 className="m-0 text-[40px] leading-[44px]">{demo.title}</h2>
            {demo.text && <p className="m-0 text-lg leading-7 text-muted">{demo.text}</p>}
            {demo.steps?.length > 0 && (
              <ol className="m-0 flex list-none flex-col gap-3.5 p-0">
                {demo.steps.map((s: string, i: number) => (
                  <li key={s} className="flex items-baseline gap-4">
                    <span className="min-w-7 font-heading text-[22px] text-accent">{String(i + 1).padStart(2, "0")}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      )}

      {packs.length > 0 && (
        <section aria-labelledby="packs-h" className="mx-auto max-w-[1200px] px-6 pb-[88px]">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 id="packs-h" className="m-0 text-[40px] leading-[44px]">{d.packsTitle ?? "Packs"}</h2>
            <Link href="/shop/" className="font-sub font-semibold text-accent hover:text-ink">See the whole shop</Link>
          </div>
          <div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
            {packs.map((p) => <ProductCard key={p.slug} p={p} />)}
          </div>
        </section>
      )}

      {d.inside && (
        <section id="about" className="border-y border-line bg-surface">
          <div className="mx-auto flex max-w-[1200px] flex-wrap gap-12 px-6 py-20">
            <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-4">
              <h2 className="m-0 text-[40px] leading-[44px]">{d.inside.title}</h2>
              {d.inside.text && <p className="m-0 text-lg leading-7 text-muted">{d.inside.text}</p>}
            </div>
            <div className="grid min-w-0 flex-[2_1_520px] gap-5 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
              {d.inside.items?.map((it: Item) => (
                <div key={it.title} className="glow-highlight rounded-2xl border border-line bg-paper p-[22px]">
                  <h3 className="m-0 mb-1.5 font-sub text-xl font-semibold text-accent">{it.title}</h3>
                  <p className="m-0 text-muted">{it.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {tips.length > 0 && (
        <section aria-labelledby="tips-h" className="mx-auto max-w-[1200px] px-6 py-[88px]">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 id="tips-h" className="m-0 text-[40px] leading-[44px]">{site.modules.tips!.title}</h2>
            <Link href="/tips/" className="font-sub font-semibold text-accent hover:text-ink">All tips</Link>
          </div>
          <div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))]">
            {tips.map((t) => (
              <Link key={t.slug} href={`/tips/${t.slug}/`} className="flex flex-col gap-2.5 glow-highlight rounded-2xl border border-line bg-surface p-6 text-ink hover:border-accent">
                <span className="text-[13px] leading-[18px] text-muted">Tip · {t.data.topic} · {formatDate(t.data.date, { month: "short", day: "numeric" })}</span>
                <span className="font-sub text-xl font-semibold leading-[26px]">{t.title}</span>
                <span className="text-sm text-accent">Read the tip</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {nl && <div className={tips.length > 0 ? "" : "pt-[88px]"}><NewsletterBand /></div>}
    </>
  );
}

