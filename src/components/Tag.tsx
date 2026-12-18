import Link from "next/link";
import { getSite } from "@/lib/site";

export default function Tag({ tag }: { tag: string }) {
  const label = getSite().modules.feed?.tags[tag] ?? tag;
  return (
    <Link href={`/updates/tag/${tag}/`} className="paper-tag inline-block rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs text-muted hover:border-accent hover:text-accent">
      {label}
    </Link>
  );
}
