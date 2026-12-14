import Link from "next/link";
import { getSite } from "@/lib/site";
import BrandMark from "./BrandMark";

export default function StoreHeader() {
  const site = getSite();
  return (
    <header className="border-b border-line">
      <nav aria-label="Main" className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-8 gap-y-4 px-6 py-[18px]">
        <Link href="/" aria-label={`${site.name} home`} className="text-[28px] leading-[34px] text-ink no-underline [text-shadow:0_0_12px_color-mix(in_srgb,var(--c-accent)_55%,transparent)]">
          <BrandMark />
        </Link>
        <div className="flex grow flex-wrap gap-x-7 gap-y-2 font-sub font-semibold">
          {site.nav.map((l) => (
            <Link key={l.href} href={l.href} className="text-ink hover:text-accent">{l.label}</Link>
          ))}
        </div>
        {site.cta && <Link href={site.cta.href} className="btn btn-accent">{site.cta.label}</Link>}
      </nav>
    </header>
  );
}
