import Link from "next/link";
import { getSite } from "@/lib/site";

export default function Footer() {
  const site = getSite();
  const social = site.modules.social?.enabled ? site.modules.social.accounts : [];
  return (
    <footer className="paper-footer mt-24 bg-ink text-paper/85">
      <div className="palette-band" aria-hidden="true" />
      <div className="mx-auto max-w-6xl px-5 py-12 grid gap-10 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <p className="font-heading text-xl text-paper">{site.name}</p>
          <p className="mt-2 text-sm">{site.tagline}</p>
          <p className="mt-6 text-xs leading-relaxed text-paper/60 max-w-md">{site.legal.footerNotice}</p>
        </div>
        <nav aria-label="Footer" className="text-sm space-y-2">
          {site.nav.map((l) => (<Link key={l.href} href={l.href} className="block hover:text-paper">{l.label}</Link>))}
          {site.cta && <Link href={site.cta.href} className="block hover:text-paper">{site.cta.label}</Link>}
        </nav>
        <div className="text-sm space-y-2">
          <Link href="/legal/disclaimer/" className="block hover:text-paper">Disclaimer</Link>
          <Link href="/legal/privacy/" className="block hover:text-paper">Privacy</Link>
          {site.modules.feed?.enabled && <a href="/rss.xml" className="block hover:text-paper">RSS feed</a>}
          {social.map((s) => (<a key={s.network} href={s.url} className="block hover:text-paper" rel="me noopener">{s.label}</a>))}
        </div>
      </div>
      <div className="border-t border-paper/10 py-4 text-center text-xs text-paper/50">© {new Date().getFullYear()} {site.business.legalName}</div>
    </footer>
  );
}
