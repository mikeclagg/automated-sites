import Link from "next/link";
import { getSite } from "@/lib/site";

export default function DispatchFooter() {
  const site = getSite();
  const f = site.footer;
  return (
    <footer className="dx-footer">
      <div className="dx-wrap">
        {f?.blurbHtml ? <p dangerouslySetInnerHTML={{ __html: f.blurbHtml }} /> : <p>{f?.blurb ?? site.description}</p>}
        {site.cta && <Link className="dx-btn" href={site.cta.href}>{site.cta.label}</Link>}
      </div>
    </footer>
  );
}
