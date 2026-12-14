import Link from "next/link";
import { getSite } from "@/lib/site";

export default function NewsletterBand({ title, text, href = "/#starter", label = "Join the newsletter" }: { title?: string; text?: string; href?: string; label?: string }) {
  const nl = getSite().modules.newsletter;
  return (
    <section className="mx-auto mb-[88px] max-w-[1200px] px-6">
      <div className="glow-highlight flex flex-wrap items-center gap-8 rounded-[28px] border border-highlight bg-surface p-8 md:p-12">
        <div className="min-w-0 flex-[1_1_380px]">
          <h2 className="m-0 mb-2.5 text-[36px] leading-10">{title ?? nl?.title}</h2>
          <p className="m-0 text-muted">{text ?? nl?.text}</p>
        </div>
        <Link href={href} className="btn btn-highlight min-h-[52px] px-[26px]">{label}</Link>
      </div>
    </section>
  );
}
