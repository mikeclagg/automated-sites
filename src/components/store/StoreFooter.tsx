import Link from "next/link";
import { getSite } from "@/lib/site";
import BrandMark from "./BrandMark";

export default function StoreFooter() {
  const site = getSite();
  const social = site.modules.social?.enabled ? site.modules.social.accounts : [];
  const columns = [...(site.footer?.columns ?? [])];
  if (social.length) columns.push({ title: "Follow", links: social.map((s) => ({ label: s.label, href: s.url })) });
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex max-w-[1200px] flex-wrap gap-x-16 gap-y-8 px-6 py-12">
        <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-2.5">
          <BrandMark className="text-2xl" />
          {site.footer?.blurb && <p className="m-0 text-muted">{site.footer.blurb}</p>}
        </div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title} className="flex flex-col gap-2">
            <span className="font-sub font-semibold text-highlight">{c.title}</span>
            {c.links.map((l) =>
              l.href.startsWith("/") ? (
                <Link key={l.label} href={l.href} className="text-ink hover:text-accent">{l.label}</Link>
              ) : (
                <a key={l.label} href={l.href} rel="me noopener" className="text-ink hover:text-accent">{l.label}</a>
              ),
            )}
          </nav>
        ))}
      </div>
      <div className="mx-auto max-w-[1200px] border-t border-line px-6 pb-8 pt-5 text-[13px] leading-[18px] text-muted">
        {site.legal.footerNotice} © {new Date().getFullYear()} {site.business.legalName}.
      </div>
    </footer>
  );
}
