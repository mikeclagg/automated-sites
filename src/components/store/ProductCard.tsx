import Link from "next/link";
import { productHref, type Entry } from "@/lib/site";

export default function ProductCard({ p, detail = false, heading: H = "h3" }: { p: Entry; detail?: boolean; heading?: "h2" | "h3" }) {
  const d = p.data;
  return (
    <article className={`flex flex-col gap-3.5 rounded-[20px] border bg-surface p-7 ${d.featured ? "border-accent glow-accent" : "border-line glow-highlight"}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="eyebrow text-[13px]">{d.tag}</span>
        {detail && d.when && <span className="text-[13px] leading-[18px] text-muted">{d.when}</span>}
      </div>
      <H className="m-0 font-sub text-2xl font-semibold leading-[30px]">{p.title}</H>
      <p className={`m-0 text-muted ${detail ? "" : "grow"}`}>{d.blurb}</p>
      {detail && d.inside && (
        <div className="grow rounded-xl border border-dashed border-line bg-paper px-4 py-3.5 text-sm leading-5">
          <span className="mb-1 block text-[13px] text-accent">Inside</span>
          {d.inside}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-heading text-[32px] leading-9">{d.price}</span>
        <Link href={productHref(p)} className="btn btn-accent">{d.cta ?? "See the pack"}</Link>
      </div>
    </article>
  );
}
