import { notFound } from "next/navigation";
import { getEntry, getCollection } from "@/lib/site";
import { atLeastOne } from "@/lib/params";
import PageHeader from "@/components/PageHeader";

// Legal pages for the social-publishing (MCP) service, served at /connect/terms/ and /connect/privacy/.
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return atLeastOne("slug", getCollection("connect").map((e) => e.slug)); }
export async function generateMetadata({ params }: Props) {
  const e = getEntry("connect", (await params).slug);
  return e ? { title: e.title } : {};
}

export default async function ConnectLegal({ params }: Props) {
  const entry = getEntry("connect", (await params).slug);
  if (!entry) notFound();
  return (
    <>
      <PageHeader title={entry.title} />
      <div className="mx-auto max-w-6xl px-5 py-12"><div className="prose-site" dangerouslySetInnerHTML={{ __html: entry.html }} /></div>
    </>
  );
}
