import Link from "next/link";
import { getSite } from "@/lib/site";

export default function DispatchHeader() {
  const site = getSite();
  const wm = site.theme.wordmark;
  return (
    <header className="dx-header">
      <div className="dx-wrap">
        <Link className="dx-brand" href="/#top" aria-label={`${site.name} home`}>
          {wm ? <img src={wm.image} alt={wm.alt} width={wm.width} height={wm.height} /> : <span>{site.name}</span>}
        </Link>
        <nav aria-label="Primary">
          {site.nav.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}
        </nav>
      </div>
    </header>
  );
}
