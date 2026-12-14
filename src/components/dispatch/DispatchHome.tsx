import { getSite, getEntry, getUpdates, getHistory, formatDate } from "@/lib/site";
import { marked } from "marked";
import HistoryCalendar from "./HistoryCalendar";

type Link = { label: string; href: string };
type Card = { tag: string; title: string; text?: string; meta?: string; link: Link };

const ext = (href: string) => /^https?:/.test(href);
function A({ link, className }: { link: Link; className?: string }) {
  return <a className={className} href={link.href} rel={ext(link.href) ? "noopener" : undefined}>{link.label}</a>;
}
function Head({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: string }) {
  return (
    <div className="dx-section-head">
      {eyebrow && <span className="dx-tag warm">{eyebrow}</span>}
      <h2>{title}</h2>
      {intro && <p>{intro}</p>}
    </div>
  );
}

export default function DispatchHome() {
  const site = getSite();
  const home = getEntry("pages", "home");
  const h = home?.data ?? {};
  const feed = site.modules.feed?.enabled ? site.modules.feed : undefined;
  const news = feed ? getUpdates().slice(0, feed.homeCount ?? 12) : [];
  const history = site.modules.history?.enabled ? site.modules.history : undefined;
  const ticker: string[] = h.ticker ?? [];
  const tickerText = [...ticker, ...ticker].join("  //  ");
  const radar = h.radar as { eyebrow?: string; title: string; intro?: string; items: Card[] } | undefined;
  const watch = h.watchlist as { eyebrow?: string; title: string; intro?: string; feature?: Card & { image: string; alt: string }; items: Card[] } | undefined;

  return (
    <>
      <div className="dx-hero" id="top" style={site.theme.hero ? ({ "--hero": `url(${site.theme.hero.image})` } as React.CSSProperties) : undefined}>
        <div className="dx-wrap">
          {h.eyebrow && <span className="dx-tag">{h.eyebrow}</span>}
          <h1>{home?.title ?? site.name}</h1>
          {h.lead && <p className="lede" dangerouslySetInnerHTML={{ __html: marked.parseInline(h.lead, { async: false }) as string }} />}
          {h.button && <A className="dx-btn" link={h.button} />}
        </div>
      </div>
      {ticker.length > 0 && <div className="dx-ticker" aria-hidden="true"><span>{tickerText}</span></div>}

      <section id="news" className="dx-section"><div className="dx-wrap">
        {feed && (
          <>
            <Head eyebrow={h.newsEyebrow} title={feed.title} intro={feed.intro} />
            {news.length ? (
              <div className="dx-grid">
                {news.map((n) => {
                  const src = n.data.sources?.[0];
                  return (
                    <article key={n.slug} className="dx-card">
                      <span className="dx-tag">{n.data.category ?? "News"}</span>
                      <h3>{n.title}</h3>
                      {n.data.summary && <p>{n.data.summary}</p>}
                      <span className="meta"><time dateTime={n.data.publishedAt ?? n.data.date}>{formatDate(n.data.date, { month: "short", day: "numeric", year: "numeric" })}</time></span>
                      {src && <a className="src" href={src.url} rel="noopener">Read the source</a>}
                    </article>
                  );
                })}
              </div>
            ) : <p className="dx-feed-note">The dispatch is warming up. Check back soon.</p>}
            <p className="dx-feed-note"><a href="/updates/">All past dispatches</a></p>
          </>
        )}
        {radar && (
          <div className="dx-sub">
            <Head eyebrow={radar.eyebrow} title={radar.title} intro={radar.intro} />
            <div className="dx-grid">
              {radar.items.map((c) => (
                <article key={c.title} className="dx-card"><span className="dx-tag">{c.tag}</span><h3>{c.title}</h3>{c.text && <p>{c.text}</p>}<A className="src" link={c.link} /></article>
              ))}
            </div>
          </div>
        )}
      </div></section>

      {history && (
        <section id="history" className="dx-section"><div className="dx-wrap">
          <Head eyebrow={h.historyEyebrow} title={history.title} intro={history.intro} />
          <HistoryCalendar events={getHistory()} />
        </div></section>
      )}

      {watch && (
        <section id="videos" className="dx-section"><div className="dx-wrap">
          <Head eyebrow={watch.eyebrow} title={watch.title} intro={watch.intro} />
          {watch.feature && (
            <div className="dx-feature">
              <img src={watch.feature.image} alt={watch.feature.alt} loading="lazy" />
              <div className="body"><span className="dx-tag">{watch.feature.tag}</span><h3>{watch.feature.title}</h3>{watch.feature.text && <p>{watch.feature.text}</p>}<A className="dx-btn" link={watch.feature.link} /></div>
            </div>
          )}
          <div className="dx-grid">
            {watch.items.map((c) => (
              <article key={c.title} className="dx-card"><span className="dx-tag">{c.tag}</span><h3>{c.title}</h3>{c.meta && <p className="meta">{c.meta}</p>}<A className="src" link={c.link} /></article>
            ))}
          </div>
        </div></section>
      )}
    </>
  );
}
