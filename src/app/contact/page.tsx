import { notFound } from "next/navigation";
import { getSite } from "@/lib/site";
import PageHeader from "@/components/PageHeader";
import ContactForm from "@/components/ContactForm";

export const metadata = { title: "Request a consultation" };

export default function Contact() {
  const site = getSite();
  if (!site.modules.contact?.enabled) notFound();
  const c = site.modules.contact!;
  const b = site.business;
  return (
    <>
      <PageHeader eyebrow="Contact" title={c.title} lead="Tell us what you need. We reply within one business day." />
      <div className="mx-auto max-w-6xl px-5 py-12 grid gap-12 lg:grid-cols-[1fr_18rem]">
        <ContactForm endpoint={c.endpoint} caseTypes={c.caseTypes} referralName={site.referral?.name || "our partner practice"} />
        <aside className="self-start space-y-3 text-sm text-muted">
          <p className="font-heading text-lg text-ink">{b.legalName}</p>
          {b.phone && <p>{b.phone}</p>}
          {b.email && <p>{b.email}</p>}
          <p>{b.areaServedText ?? `Serving ${b.areaServed.join(", ")}.`}</p>
        </aside>
      </div>
    </>
  );
}
