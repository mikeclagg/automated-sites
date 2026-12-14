import { notFound } from "next/navigation";
import { getSite, getProducts } from "@/lib/site";
import ProductCard from "@/components/store/ProductCard";
import ShopGrid from "@/components/store/ShopGrid";

export const metadata = { title: "Shop" };

export default function Shop() {
  const store = getSite().modules.store;
  if (!store?.enabled) notFound();
  const products = getProducts();
  return (
    <>
      <section className="mx-auto flex max-w-[1200px] flex-col gap-4 px-6 pb-8 pt-16">
        <p className="eyebrow m-0">Shop</p>
        <h1 className="glow-text m-0 text-[40px] leading-[44px] md:text-[56px] md:leading-[60px]">{store?.title ?? "Shop"}</h1>
        {store?.intro && <p className="m-0 max-w-[640px] text-lg leading-7 text-muted">{store.intro}</p>}
        <ShopGrid
          filters={store?.filters ?? []}
          items={products.map((p) => ({ key: p.slug, category: p.data.category ?? "", card: <ProductCard p={p} detail heading="h2" /> }))}
        />
      </section>

      {store?.faq?.length ? (
        <section id="faq" aria-labelledby="faq-h" className="mt-20 scroll-mt-4 border-t border-line bg-surface">
          <div className="mx-auto flex max-w-[820px] flex-col gap-3 px-6 pb-[88px] pt-[72px]">
            <h2 id="faq-h" className="m-0 mb-4 text-[40px] leading-[44px]">License, refunds and updates</h2>
            {store.faq.map((f) => (
              <details key={f.q} className="glow-highlight rounded-[14px] border border-line bg-paper px-5 py-4">
                <summary className="cursor-pointer font-sub text-lg font-semibold">{f.q}</summary>
                <p className="m-0 mt-3 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      ) : <div className="pb-20" />}
    </>
  );
}
