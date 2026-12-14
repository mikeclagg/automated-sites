"use client";
// "This day in" calendar. The page is built once, so today's date is read in the browser.
import { useEffect, useState } from "react";
import type { HistoryEvent } from "@/lib/site";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const safeUrl = (u?: string) => (u && /^https?:\/\//i.test(u) ? u : undefined);

export default function HistoryCalendar({ events }: { events: HistoryEvent[] }) {
  const [now, setNow] = useState<Date | null>(null);
  const [view, setView] = useState({ y: 2000, m: 1 });
  const [sel, setSel] = useState({ m: 1, d: 1 });
  useEffect(() => {
    const d = new Date();
    setNow(d);
    setView({ y: d.getFullYear(), m: d.getMonth() + 1 });
    setSel({ m: d.getMonth() + 1, d: d.getDate() });
  }, []);

  const on = (m: number, d: number) => events.filter((e) => e.month === m && e.day === d);
  const step = (n: number) => setView(({ y, m }) => { const t = m + n; return t < 1 ? { y: y - 1, m: 12 } : t > 12 ? { y: y + 1, m: 1 } : { y, m: t }; });
  const first = new Date(view.y, view.m - 1, 1).getDay();
  const count = new Date(view.y, view.m, 0).getDate();
  const picked = on(sel.m, sel.d);
  const head = `${MONTHS[sel.m - 1]} ${sel.d}`;

  return (
    <div className="dx-history-grid">
      <div className="dx-cal">
        <div className="dx-cal-head">
          <button type="button" aria-label="Previous month" onClick={() => step(-1)}>‹</button>
          <h3>{now ? `${MONTHS[view.m - 1]} ${view.y}` : " "}</h3>
          <button type="button" aria-label="Next month" onClick={() => step(1)}>›</button>
        </div>
        <div className="dx-dow" aria-hidden="true">{["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => <span key={d}>{d}</span>)}</div>
        <div className="dx-days" role="grid" aria-label="Calendar">
          {now && Array.from({ length: first }, (_, i) => <span key={`b${i}`} className="blank" />)}
          {now && Array.from({ length: count }, (_, i) => {
            const d = i + 1;
            const has = on(view.m, d).length > 0;
            const isToday = view.y === now.getFullYear() && view.m === now.getMonth() + 1 && d === now.getDate();
            const isSel = sel.m === view.m && sel.d === d;
            return (
              <button key={d} type="button" className={[has && "has", isToday && "today", isSel && "sel"].filter(Boolean).join(" ")}
                aria-label={`${MONTHS[view.m - 1]} ${d}${has ? ", milestone recorded" : ""}`} aria-pressed={isSel} onClick={() => setSel({ m: view.m, d })}>{d}</button>
            );
          })}
        </div>
        <p className="dx-cal-note">Ember dots mark a recorded sci-fi milestone. Select any date to explore.</p>
      </div>
      <article className="dx-entry" aria-live="polite">
        {!now ? null : picked.length ? picked.map((e) => (
          <div key={e.year + e.title}>
            <span className="date">{head}, {e.year}</span>
            <h3>{e.title}</h3>
            <p>{e.text}</p>
            {e.source && safeUrl(e.url) && <a href={safeUrl(e.url)} rel="noopener">Source: {e.source}</a>}
          </div>
        )) : (
          <>
            <span className="date">{head}</span>
            <h3>No milestone logged</h3>
            <p>Nothing recorded for this coordinate yet. Pick a date with an ember dot.</p>
          </>
        )}
      </article>
    </div>
  );
}
