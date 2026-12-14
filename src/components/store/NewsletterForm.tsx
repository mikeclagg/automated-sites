"use client";
import { useState } from "react";

type Props = { action: string; method?: string; field?: string; label: string; thanks?: string; id: string };

// Posts the email to the newsletter provider (beehiiv) in a new tab, then thanks the reader.
// With no action set yet, it says sign-ups open at launch instead of losing the address.
export default function NewsletterForm({ action, method = "post", field = "email", label, thanks, id }: Props) {
  const [done, setDone] = useState(false);
  if (!action) {
    return <p role="status" className="m-0 max-w-[520px] glow-highlight rounded-2xl border border-line bg-surface px-5 py-3.5 text-muted">Sign-ups open at launch.</p>;
  }
  if (done) {
    return <p role="status" className="m-0 max-w-[520px] rounded-2xl border border-accent bg-surface px-5 py-3.5">{thanks ?? "Thanks. Check your inbox."}</p>;
  }
  return (
    <form action={action} method={method} target="_blank" onSubmit={() => setTimeout(() => setDone(true), 0)} className="flex max-w-[560px] flex-wrap gap-3">
      <label htmlFor={id} className="sr-only">Email address</label>
      <input id={id} name={field} type="email" required autoComplete="email" placeholder="you@example.com"
        className="min-h-[52px] min-w-0 flex-[1_1_260px] rounded-full border border-line bg-surface px-[18px] text-ink placeholder:text-muted" />
      <button type="submit" className="btn btn-accent glow-accent-strong min-h-[52px] cursor-pointer border-0 px-[26px]">{label}</button>
    </form>
  );
}
