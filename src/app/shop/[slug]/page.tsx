import Link from "next/link";
import { notFound } from "next/navigation";
import { getSite, getEntry, getProducts } from "@/lib/site";
import { atLeastOne } from "@/lib/params";
import NewsletterBand from "@/components/store/NewsletterBand";

type Props = { params: Promise<{ slug: string }> };
type Item = { title: string; text: string };
export const dynamicParams = false;

// Products with an href only link elsewhere (the starter pack, the waitlist), so they get no page.
const withPage = () => getProducts().filter((p) => !p.data.href);
export function generateStaticParams() { return atLeastOne("slug", withPage().map((p) => p.slug)); }
export async function generateMetadata({ params }: Props) {
  const e = getEntry("products", (await params).slug);
  return e ? { title: e.title, description: e.data.lead ?? e.data.blurb } : {};
}

export default async function Product({ params }: Props) {
  const p = getEntry("products", (await params).slug);
  if (!p || p.data.href) notFound();
  const d = p.data;
  const store = getSite().modules.store;
  const bundle = getProducts().find((x) => x.data.category === "bundles" && x.data.featured && x.slug !== p.slug);
  const card = "glow-highlight rounded-2xl border border-line p-[22px]";

  return (
    <>
      <section className="mx-auto max-w-[1200px] px-6 pb-[72px] pt-10">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-muted">
          <Link href="/shop/" className="text-accent hover:text-ink">Shop</Link> <span aria-hidden="true">/</span> {p.title}
        </nav>
        <div className="flex flex-wrap items-start gap-14">
          <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-[22px]">
            <p className="eyebrow m-0">{d.tag}</p>
            <h1 className="glow-text m-0 text-[44px] leading-[48px] md:text-[60px] md:leading-[64px]">{p.title}</h1>
            {d.lead && <p className="m-0 text-xl leading-[30px]">{d.lead}</p>}
            {d.sublead && <p className="m-0 text-muted">{d.sublead}</p>}
            {d.badges?.length > 0 && (
              <div className="flex flex-wrap gap-2.5">
                {d.badges.map((b: string, i: number) => (
                  <span key={b} className={`rounded-full border px-3 py-1.5 text-[13px] ${i === 0 ? "border-accent text-accent" : "border-line text-muted"}`}>{b}</span>
                ))}
              </div>
            )}
            <div className="glow-accent flex flex-wrap items-center gap-5 rounded-[20px] border border-accent bg-surface p-[22px]">
              <span className="font-heading text-[44px] leading-[48px]">{d.price}</span>
              {d.checkoutUrl ? (
                <a href={d.checkoutUrl} className="btn btn-accent glow-accent-strong min-h-[52px] px-7 text-[17px]">Buy the pack</a>
              ) : (
                <Link href="/#starter" className="btn btn-accent min-h-[52px] px-7 text-[17px]">Get notified at launch</Link>
              )}
              <span className="basis-full text-[13px] leading-[18px] text-muted">
                {store?.checkoutNote}
                {bundle && d.bundleNote && <> <Link href={`/shop/${bundle.slug}/`} className="text-accent hover:text-ink">{d.bundleNote}</Link></>}
              </span>
            </div>
          </div>
          {d.heroPlaceholder !== undefined || d.heroVideo ? (
            d.heroVideo ? (
              <video src={d.heroVideo} controls playsInline preload="metadata" className="mx-auto aspect-[9/16] w-[340px] max-w-full flex-[0_1_340px] glow-highlight rounded-[18px] border border-line bg-surface" />
            ) : (
              <div className="mx-auto flex aspect-[9/16] w-[340px] max-w-full flex-[0_1_340px] items-center justify-center glow-highlight rounded-[18px] border border-line bg-surface p-4 text-center text-muted">{d.heroPlaceholder}</div>
            )
          ) : null}
        </div>
      </section>

      {d.features?.length > 0 && (
        <section className="border-y border-line bg-surface">
          <div className="mx-auto max-w-[1200px] px-6 py-[72px]">
            <h2 className="m-0 mb-8 text-[40px] leading-[44px]">What it does</h2>
            <div className="grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
              {d.features.map((f: Item) => (
                <div key={f.title} className={`${card} bg-paper`}>
                  <h3 className="m-0 mb-1.5 font-sub text-xl font-semibold leading-[26px] text-accent">{f.title}</h3>
                  <p className="m-0 text-muted">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {(d.madeFor?.length > 0 || d.notFor?.length > 0) && (
        <section className="mx-auto grid max-w-[1200px] gap-6 px-6 py-[72px] [grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr))]">
          {d.madeFor?.length > 0 && (
            <div className={`${card} bg-surface p-7`}>
              <h2 className="m-0 mb-3.5 font-sub text-2xl font-semibold text-accent">Made for</h2>
              <ul className="m-0 flex list-disc flex-col gap-2 pl-5">{d.madeFor.map((x: string) => <li key={x}>{x}</li>)}</ul>
            </div>
          )}
          {d.notFor?.length > 0 && (
            <div className={`${card} bg-surface p-7`}>
              <h2 className="m-0 mb-3.5 font-sub text-2xl font-semibold text-highlight">Not for</h2>
              <ul className="m-0 flex list-disc flex-col gap-2 pl-5">{d.notFor.map((x: string) => <li key={x}>{x}</li>)}</ul>
            </div>
          )}
        </section>
      )}

      {d.samples?.length > 0 && (
        <section className="mx-auto max-w-[1200px] px-6 pb-[72px]">
          <h2 className="m-0 mb-2.5 text-[40px] leading-[44px]">Sample outputs</h2>
          <p className="m-0 mb-7 text-muted">Real results from the pack, unedited.</p>
          <div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))]">
            {d.samples.map((s: { label: string; image?: string }) =>
              s.image ? (
                <figure key={s.label} className="m-0">
                  <img src={s.image} alt={s.label} className="aspect-[4/3] w-full glow-highlight rounded-[18px] border border-line object-cover" />
                  <figcaption className="mt-2 text-sm text-muted">{s.label}</figcaption>
                </figure>
              ) : (
                <div key={s.label} className="flex aspect-[4/3] w-full items-center justify-center glow-highlight rounded-[18px] border border-line bg-surface p-4 text-center text-muted">{s.label}</div>
              ),
            )}
          </div>
        </section>
      )}

      {d.zip && (
        <section className="mx-auto flex max-w-[1200px] flex-wrap items-start gap-10 px-6 pb-[72px]">
          <div className="min-w-0 flex-[1_1_320px]">
            <h2 className="m-0 mb-3.5 text-[40px] leading-[44px]">What&apos;s in the zip</h2>
            {d.setup && <p className="m-0 text-muted">{d.setup}</p>}
          </div>
          <pre className="m-0 min-w-0 flex-[1_1_480px] overflow-x-auto glow-highlight rounded-2xl border border-line bg-surface px-7 py-6 font-mono text-sm leading-6">{d.zip}</pre>
        </section>
      )}

      {p.html.trim() && <div className="mx-auto max-w-[1200px] px-6 pb-[72px]"><div className="prose-site" dangerouslySetInnerHTML={{ __html: p.html }} /></div>}

      {bundle && (
        <NewsletterBand title={`Get every pack for ${bundle.data.price}`} text={bundle.data.blurb} href={`/shop/${bundle.slug}/`} label="See the bundle" />
      )}
    </>
  );
}
