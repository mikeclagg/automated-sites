import type { Metadata } from "next";
import "./globals.css";
import "./dispatch.css";
import "./paper.css";
import { getSite, absoluteUrl } from "@/lib/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import StoreHeader from "@/components/store/StoreHeader";
import StoreFooter from "@/components/store/StoreFooter";
import DispatchHeader from "@/components/dispatch/DispatchHeader";
import DispatchFooter from "@/components/dispatch/DispatchFooter";

const site = getSite();

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  icons: site.theme.favicon ? { icon: site.theme.favicon } : undefined,
  openGraph: { siteName: site.name, description: site.shareDescription ?? site.description, type: "website", locale: site.locale.replace("-", "_"), images: site.theme.hero ? [site.theme.hero.image] : [] },
  twitter: { card: "summary_large_image" },
  alternates: site.modules.feed?.enabled ? { types: { "application/rss+xml": "/rss.xml" } } : undefined,
};

function themeCss() {
  const vars = Object.entries(site.theme.colors).map(([k, v]) => `--c-${k}:${v};`).join("");
  const { heading, body, sub, title } = site.theme.fonts;
  const faces = (site.theme.fontFaces ?? [])
    .map((f) => `@font-face{font-family:"${f.family}";src:url("${f.src}");font-display:swap;${f.weight ? `font-weight:${f.weight};` : ""}}`)
    .join("");
  return `${faces}:root{${vars}--f-heading:${heading};--f-body:${body};--f-sub:${sub ?? body};--f-title:${title ?? heading};--radius:${site.theme.radius};}`;
}

const isStore = site.layout === "store";
const isDispatch = site.layout === "dispatch";

function jsonLd() {
  const b = site.business;
  return {
    "@context": "https://schema.org",
    "@type": b.schemaType,
    name: b.legalName,
    url: site.url,
    description: site.description,
    image: site.theme.hero ? absoluteUrl(site.theme.hero.image) : undefined,
    areaServed: b.areaServed,
    telephone: b.phone || undefined,
    email: b.email || undefined,
    address: b.address.region ? { "@type": "PostalAddress", streetAddress: b.address.street || undefined, addressLocality: b.address.locality || undefined, addressRegion: b.address.region, postalCode: b.address.postalCode || undefined, addressCountry: "US" } : undefined,
    ...(b.attorney ? { employee: { "@type": "Person", name: b.attorney, jobTitle: "Attorney", image: b.attorneyPhoto ? absoluteUrl(b.attorneyPhoto) : undefined } } : {}),
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={site.locale.split("-")[0]}>
      <head>
        <meta name="theme-color" content={site.theme.colors.paper} />
        <style dangerouslySetInnerHTML={{ __html: themeCss() }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()) }} />
      </head>
      <body className={`min-h-screen flex flex-col${isStore ? " layout-store" : ""}${isDispatch ? " layout-dispatch" : ""}${site.theme.style === "paper" ? " style-paper" : ""}`}>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:m-2 focus:p-2 focus:bg-surface">Skip to content</a>
        {isStore ? <StoreHeader /> : isDispatch ? <DispatchHeader /> : <Header />}
        <main id="main" className="flex-1">{children}</main>
        {isStore ? <StoreFooter /> : isDispatch ? <DispatchFooter /> : <Footer />}
      </body>
    </html>
  );
}
