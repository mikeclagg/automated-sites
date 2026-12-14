"use client";
import { useState, type ReactNode } from "react";

type Filter = { id: string; label: string; includes?: string[] };
type Item = { category: string; card: ReactNode; key: string };

// The filter pills on the shop page. Cards are rendered on the server and passed in.
export default function ShopGrid({ filters, items }: { filters: Filter[]; items: Item[] }) {
  const [current, setCurrent] = useState("all");
  const f = filters.find((x) => x.id === current);
  const shown = items.filter((i) => current === "all" || (f?.includes ?? [current]).includes(i.category));
  return (
    <>
      {filters.length > 1 && (
        <div role="group" aria-label="Filter packs" className="mt-3 flex flex-wrap gap-2.5">
          {filters.map((x) => (
            <button key={x.id} type="button" aria-pressed={current === x.id} onClick={() => setCurrent(x.id)}
              className={`btn cursor-pointer border text-[15px] ${current === x.id ? "border-accent bg-accent text-accent-ink" : "border-line bg-transparent text-ink hover:border-accent"}`}>
              {x.label}
            </button>
          ))}
        </div>
      )}
      <div className="mt-10 grid gap-6 [grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr))]">
        {shown.map((i) => <div key={i.key} className="flex [&>article]:w-full">{i.card}</div>)}
      </div>
    </>
  );
}
