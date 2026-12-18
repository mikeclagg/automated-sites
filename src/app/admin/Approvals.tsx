"use client";
import { useCallback, useEffect, useState } from "react";

// Sample slides per design: public/admin/samples/<design>/1.jpg to 4.jpg (npm run social:slides -- --site <site> --samples).
const SAMPLES = [1, 2, 3, 4];

export function DesignSamples({ designs }: { designs: { id: string; label: string }[] }) {
  const [zoom, setZoom] = useState<{ id: string; n: number } | null>(null);
  const [missing, setMissing] = useState<Record<string, boolean>>({});
  const step = useCallback((d: number) => setZoom((z) => (z ? { id: z.id, n: ((z.n - 1 + d + 4) % 4) + 1 } : z)), []);
  useEffect(() => {
    if (!zoom) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setZoom(null); if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [zoom, step]);
  const shown = designs.filter((d) => !missing[d.id]);
  if (!shown.length) return null;
  const label = designs.find((d) => d.id === zoom?.id)?.label;
  return (
    <section aria-label="Slide design samples" className="mb-8">
      <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-muted">Slide design samples</h2>
      <div className="flex flex-wrap gap-x-8 gap-y-5">
        {shown.map((d) => (
          <figure key={d.id}>
            <figcaption className="mb-1 text-xs text-muted">{d.label}</figcaption>
            <div className="flex gap-2">
              {SAMPLES.map((n) => (
                <button key={n} type="button" aria-label={`Enlarge ${d.label}, slide ${n}`} onClick={() => setZoom({ id: d.id, n })} className="block overflow-hidden rounded border border-line hover:border-accent">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/admin/samples/${d.id}/${n}.jpg`} alt={`${d.label}, slide ${n}`} width={72} height={90} loading="lazy" className="block h-[90px] w-[72px] object-cover" onError={() => n === 1 && setMissing((m) => ({ ...m, [d.id]: true }))} />
                </button>
              ))}
            </div>
          </figure>
        ))}
      </div>
      {zoom && (
        <div role="dialog" aria-modal="true" aria-label={`${label}, slide ${zoom.n}`} className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/80 p-4" onClick={() => setZoom(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/admin/samples/${zoom.id}/${zoom.n}.jpg`} alt={`${label}, slide ${zoom.n}`} className="max-h-[85vh] max-w-full rounded shadow-xl" onClick={(e) => e.stopPropagation()} />
          <div className="flex items-center gap-3 text-sm text-white" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="rounded border border-white/60 px-3 py-1 hover:bg-white/20" onClick={() => step(-1)}>Previous</button>
            <span>{label}, slide {zoom.n} of 4</span>
            <button type="button" className="rounded border border-white/60 px-3 py-1 hover:bg-white/20" onClick={() => step(1)}>Next</button>
            <button type="button" className="rounded border border-white/60 px-3 py-1 hover:bg-white/20" onClick={() => setZoom(null)}>Close</button>
          </div>
        </div>
      )}
    </section>
  );
}

type Post = {
  id: number; kind: "update" | "series"; slug: string; title: string; link: string | null; file: string | null;
  networks: string[]; facebook: string | null; x: string | null; video: string | null; postDraft: boolean;
  status: "pending" | "approved" | "rejected"; publishAt: string | null; decidedBy: string | null; decidedAt: string | null;
  design: string | null; voice: string | null; music: string | null;
  note: string | null; facebookPostId: string | null; facebookPostedAt: string | null; manualPostedAt: string | null;
};

type Choice = { id: string; label: string; legacyIds?: string[] };
type Choices = { voices: Choice[]; music: Choice[]; designs: Choice[] };
/** A saved choice may hold an older id (e.g. a voice name); show it as the current option. */
function canonical(list: Choice[], v: string) {
  return list.find((c) => c.id === v || c.legacyIds?.includes(v))?.id ?? v;
}
type Pick = { design: string; voice: string; music: string };

const REPO = "https://github.com/mikeclagg/automated-sites";
const API = "/admin/api.php";

function describe(p: Post, tz: string): { label: string; tone: string } {
  const day = (iso: string) => new Date(iso).toLocaleString("en-US", { timeZone: tz, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  if (p.facebookPostId) return { label: `Posted to Facebook ${day(p.facebookPostedAt!)}`, tone: "text-ink" };
  if (p.manualPostedAt) return { label: `Marked as posted ${day(p.manualPostedAt)}`, tone: "text-ink" };
  if (p.status === "rejected") return { label: `Rejected${p.decidedBy ? ` by ${p.decidedBy}` : ""}`, tone: "text-muted" };
  if (p.status === "pending") return { label: "Waiting for approval", tone: "text-muted" };
  if (p.kind === "series") return { label: "Approved. Post it by hand, then mark it posted", tone: "text-accent" };
  if (p.publishAt && new Date(p.publishAt) > new Date()) return { label: `Approved. Held until ${day(p.publishAt)}`, tone: "text-accent" };
  return { label: p.postDraft ? "Approved. Publishes on the next run" : "Approved. Posts to Facebook on the next run", tone: "text-accent" };
}

// A datetime-local value (the browser's clock) to an ISO time, and back.
const toIso = (v: string) => (v ? new Date(v).toISOString() : null);
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

export default function Approvals({ timezone, choices }: { timezone: string; choices: Choices }) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [user, setUser] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [when, setWhen] = useState<Record<number, string>>({});
  const [picks, setPicks] = useState<Record<number, Partial<Pick>>>({});

  const load = useCallback(async () => {
    try {
      const res = await fetch(API, { cache: "no-store", credentials: "same-origin" });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error ?? "Could not load posts.");
      setPosts(j.posts);
      setUser(j.user);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function act(p: Post, action: "approve" | "reject" | "reset" | "mark_posted") {
    setBusy(p.id);
    try {
      const body: Record<string, unknown> = { id: p.id, action };
      if (action === "approve") body.publishAt = toIso(when[p.id] ?? toLocal(p.publishAt));
      const res = await fetch(API, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-Admin": "1" }, body: JSON.stringify(body) });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error ?? "That did not work.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  async function saveOptions(p: Post) {
    setBusy(p.id);
    try {
      const v = { design: p.design ?? "", voice: p.voice ?? "", music: p.music ?? "", ...picks[p.id] };
      const res = await fetch(API, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-Admin": "1" }, body: JSON.stringify({ id: p.id, action: "set_options", ...v }) });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error ?? "That did not work.");
      setPicks((x) => { const { [p.id]: _gone, ...rest } = x; return rest; });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  if (error && !posts) return <p role="alert" className="text-accent">{error}</p>;
  if (!posts) return <p className="text-muted">Loading…</p>;
  if (!posts.length) return <p className="text-muted">No drafts yet. They appear here after the next publish run syncs them.</p>;

  const btn = "rounded-[var(--radius)] border border-accent bg-transparent px-4 py-2 text-sm font-medium text-accent hover:bg-accent hover:text-accent-ink disabled:opacity-50";
  const btnPrimary = "rounded-[var(--radius)] border border-accent bg-accent px-4 py-2 text-sm font-medium text-accent-ink hover:brightness-110 disabled:opacity-50";
  return (
    <div>
      {error && <p role="alert" className="mb-4 text-accent">{error}</p>}
      {user && <p className="mb-4 text-xs text-muted">Signed in as {user}.</p>}
      <ul className="divide-y divide-line border-y border-line">
        {posts.map((p) => {
          const s = describe(p, timezone);
          const final = !!(p.facebookPostId || p.manualPostedAt);
          return (
            <li key={p.id} className="py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 max-w-xl">
                  <span className="text-ink">{p.title}</span>
                  <span className="block text-xs text-muted">{p.kind === "series" ? "Slideshow" : p.postDraft ? "Update (not yet on the site)" : "Update (on the site)"}</span>
                  <span className={`block text-sm ${s.tone}`}>{s.label}</span>
                  {p.note && <span className="block text-xs text-muted">Note: {p.note}</span>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(choices.voices.length > 0 || choices.music.length > 0 || choices.designs.length > 0) && !final && (
                    <div className="flex flex-wrap items-end gap-3">
                      {([["design", "Slide design", choices.designs], ["voice", "Voice", choices.voices], ["music", "Music", choices.music]] as const).map(([key, label, list]) => list.length > 0 && (
                        <label key={key} className="text-xs text-muted">{label}
                          <select className="ml-1 rounded border border-line bg-surface px-2 py-1 text-sm text-ink" value={canonical(list, picks[p.id]?.[key] ?? p[key] ?? "")} onChange={(e) => setPicks({ ...picks, [p.id]: { ...picks[p.id], [key]: e.target.value } })}>
                            <option value="">Default</option>
                            {list.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                          </select>
                        </label>
                      ))}
                      {picks[p.id] && <button className={btn} disabled={busy === p.id} onClick={() => saveOptions(p)}>Save choices</button>}
                    </div>
                  )}
                  {!final && p.status !== "approved" && (
                    <>
                      {p.kind === "update" && (
                        <label className="text-xs text-muted">Hold until
                          <input type="datetime-local" className="ml-1 rounded border border-line px-2 py-1 text-sm text-ink" value={when[p.id] ?? toLocal(p.publishAt)} onChange={(e) => setWhen({ ...when, [p.id]: e.target.value })} />
                        </label>
                      )}
                      <button className={btnPrimary} disabled={busy === p.id} onClick={() => act(p, "approve")}>Approve</button>
                    </>
                  )}
                  {!final && p.status !== "rejected" && <button className={btn} disabled={busy === p.id} onClick={() => act(p, "reject")}>Reject</button>}
                  {!final && p.status !== "pending" && <button className={btn} disabled={busy === p.id} onClick={() => act(p, "reset")}>Back to pending</button>}
                  {!final && p.status === "approved" && p.kind === "series" && <button className={btn} disabled={busy === p.id} onClick={() => act(p, "mark_posted")}>Mark posted</button>}
                  <button className={btn} onClick={() => setOpen(open === p.id ? null : p.id)}>{open === p.id ? "Hide text" : "Read"}</button>
                </div>
              </div>
              {open === p.id && (
                <div className="mt-3 space-y-3 rounded border border-line bg-surface p-4 text-sm">
                  {p.facebook && <div><p className="text-xs uppercase tracking-wide text-muted">{p.kind === "series" ? "Caption" : "Facebook"}</p><p className="whitespace-pre-wrap">{p.facebook}</p></div>}
                  {p.x && <div><p className="text-xs uppercase tracking-wide text-muted">X</p><p className="whitespace-pre-wrap">{p.x}</p></div>}
                  {p.video && <div><p className="text-xs uppercase tracking-wide text-muted">Video script</p><p className="whitespace-pre-wrap">{p.video}</p></div>}
                  {p.link && <p><a className="text-accent hover:text-ink" href={p.link}>{p.link}</a></p>}
                  {p.file && <p className="text-xs text-muted">To change the text, <a className="text-accent hover:text-ink" href={`${REPO}/edit/main/${p.file}`}>edit it on GitHub</a>. An edit clears the approval.</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-6 max-w-[640px] text-sm text-muted">Approving a post that is still a draft also publishes it on the site, then it is posted to Facebook once the site is updated. Slideshows, X and TikTok posts are made by hand: approve, post, then mark posted.</p>
    </div>
  );
}
