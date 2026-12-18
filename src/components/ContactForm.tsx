"use client";
import { useState } from "react";
import type { CaseType } from "@/lib/site";

type Props = { endpoint: string; caseTypes: CaseType[]; referralName: string };

export default function ContactForm({ endpoint, caseTypes, referralName }: Props) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  const [caseType, setCaseType] = useState(caseTypes[0]?.value ?? "");
  const isReferral = caseTypes.find((c) => c.value === caseType)?.route === "referral";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    try {
      const res = await fetch(endpoint, { method: "POST", body: new FormData(e.currentTarget) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error(json.error || "Something went wrong. Please try again.");
      setState("sent");
    } catch (err) {
      setError((err as Error).message);
      setState("error");
    }
  }

  if (state === "sent") {
    return <div role="status" className="rounded-[var(--radius)] border border-line bg-surface p-8"><h2 className="text-2xl">Thank you.</h2><p className="mt-2 text-muted">Your request was sent{isReferral ? ` to ${referralName}` : ""}. Expect a reply within one business day.</p></div>;
  }

  const field = "paper-field mt-1 block w-full rounded-[var(--radius)] border border-line bg-surface px-3 py-2.5 focus:border-accent";
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium">Name<input name="name" required autoComplete="name" className={field} /></label>
        <label className="block text-sm font-medium">Email<input name="email" type="email" required autoComplete="email" className={field} /></label>
        <label className="block text-sm font-medium">Phone <span className="font-normal text-muted">(optional)</span><input name="phone" type="tel" autoComplete="tel" className={field} /></label>
        <label className="block text-sm font-medium">What is this about?
          <select name="caseType" value={caseType} onChange={(e) => setCaseType(e.target.value)} className={field}>
            {caseTypes.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </label>
      </div>
      {isReferral && <p className="rounded-[var(--radius)] bg-accent-soft px-4 py-3 text-sm">This is handled by {referralName}. We will pass your request straight to them.</p>}
      <label className="block text-sm font-medium">Briefly, how can we help?
        <textarea name="message" rows={5} className={field} placeholder="A sentence or two is enough. Please don't include confidential details yet." />
      </label>
      <label className="hidden" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      {state === "error" && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={state === "sending"} className="paper-btn rounded-[var(--radius)] bg-accent px-6 py-3 font-medium text-accent-ink hover:brightness-110 disabled:opacity-60">
        {state === "sending" ? "Sending…" : "Send request"}
      </button>
      <p className="text-xs text-muted">Sending this form does not create an attorney-client relationship.</p>
    </form>
  );
}
