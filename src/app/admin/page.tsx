import { notFound } from "next/navigation";
import { getSite, getAdminRows, formatDate, type AdminRow } from "@/lib/site";
import PageHeader from "@/components/PageHeader";

export const metadata = { title: "Admin: post approvals", robots: { index: false, follow: false } };

const REPO = "https://github.com/mikeclagg/automated-sites";
const edit = (file: string) => `${REPO}/edit/main/${file}`;

function status(r: AdminRow): { label: string; tone: "done" | "ready" | "wait" } {
  if (r.facebook) return { label: `Posted to Facebook ${new Date(r.facebook.at).toLocaleDateString("en-US", { timeZone: "America/Phoenix", month: "short", day: "numeric", year: "numeric" })}`, tone: "done" };
  if (r.kind === "series") return { label: r.approved ? "Approved. Post it by hand" : "Not approved", tone: r.approved ? "ready" : "wait" };
  if (!r.approved) return { label: "Not approved", tone: "wait" };
  if (r.postDraft) return { label: "Social approved, but the site post is still a draft", tone: "wait" };
  if (r.publishAt && new Date(r.publishAt) > new Date()) return { label: `Scheduled for ${r.publishAt}`, tone: "ready" };
  return { label: "Approved. Posts on the next daily run", tone: "ready" };
}

const tones = { done: "text-ink", ready: "text-accent", wait: "text-muted" };

export default function Admin() {
  const rows = getAdminRows();
  if (!rows) notFound();
  const site = getSite();
  return (
    <>
      <PageHeader eyebrow="Admin" title="Post approvals" lead={`Status of every social draft for ${site.name}. This page is a snapshot from the last site build. Approving a post means editing its two files on GitHub and merging the pull request.`} />
      <div className="mx-auto max-w-6xl px-5 py-12">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2 pr-4 font-medium">Post</th>
                <th className="py-2 pr-4 font-medium">Site post</th>
                <th className="py-2 pr-4 font-medium">Social</th>
                <th className="py-2 font-medium">Edit on GitHub</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const s = status(r);
                return (
                  <tr key={`${r.kind}-${r.slug}`} className="border-b border-line align-top">
                    <td className="py-3 pr-4">
                      <span className="text-ink">{r.title}</span>
                      <span className="block text-xs text-muted">{r.kind === "series" ? "Slideshow" : r.date ? formatDate(r.date) : "Update"}</span>
                    </td>
                    <td className="py-3 pr-4 text-muted">{r.postDraft === null ? "n/a" : r.postDraft ? "Draft" : "Published"}</td>
                    <td className={`py-3 pr-4 ${tones[s.tone]}`}>{s.label}</td>
                    <td className="py-3">
                      <div className="flex flex-col gap-1">
                        {r.postFile && <a className="text-accent hover:text-ink" href={edit(r.postFile)}>Site post (draft: true)</a>}
                        <a className="text-accent hover:text-ink" href={edit(r.socialFile)}>Social (approved: true)</a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-8 max-w-[640px] text-sm text-muted">To approve an update: on the site post, delete the line <code>draft: true</code>; on the social file, change <code>approved: false</code> to <code>approved: true</code> (add <code>publishAt: 2027-01-02T16:00:00Z</code> to hold it). Merge the pull request and the next publish run posts it once.</p>
      </div>
    </>
  );
}
