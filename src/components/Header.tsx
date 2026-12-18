import Link from "next/link";
import { getSite } from "@/lib/site";

export default function Header() {
  const site = getSite();
  return (
    <header className="paper-header bg-paper/95 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto max-w-6xl px-5 py-4 flex flex-wrap items-center gap-x-8 gap-y-3">
        <Link href="/" className="mr-auto leading-tight">
          <span className="block font-heading text-[1.45rem] text-ink">{site.name}</span>
          <span className="block text-[0.7rem] uppercase tracking-[0.18em] text-accent">Attorney at law · Arizona</span>
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.95rem]">
          {site.nav.map((l) => (
            <Link key={l.href} href={l.href} className="text-ink/80 hover:text-accent">{l.label}</Link>
          ))}
          {site.cta && (
            <Link href={site.cta.href} className="paper-btn rounded-[var(--radius)] bg-accent px-4 py-2 font-medium text-accent-ink hover:brightness-110">
              {site.cta.label}
            </Link>
          )}
        </nav>
      </div>
      <div className="palette-band" aria-hidden="true" />
    </header>
  );
}
