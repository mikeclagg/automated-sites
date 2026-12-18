import { notFound } from "next/navigation";
import { getSite, hasSocialDrafts, socialChoices } from "@/lib/site";
import PageHeader from "@/components/PageHeader";
import Approvals, { DesignSamples } from "./Approvals";

export const metadata = { title: "Admin: post approvals", robots: { index: false, follow: false } };

export default function Admin() {
  if (!hasSocialDrafts()) notFound();
  const site = getSite();
  return (
    <>
      <PageHeader eyebrow="Admin" title="Post approvals" lead={`Approve or reject social posts for ${site.name}. Approving also publishes the post on the site. Approved posts go out on the next publish run (every two hours).`} />
      <div className="mx-auto max-w-6xl px-5 py-12">
        <DesignSamples designs={socialChoices().designs} />
        <Approvals timezone={site.timezone} choices={socialChoices()} />
      </div>
    </>
  );
}
