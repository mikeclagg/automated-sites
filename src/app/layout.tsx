import type { Metadata } from "next";
import "./globals.css";
import { getSite, absoluteUrl } from "@/lib/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const site = getSite();

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { siteName: site.name, type: "website", locale: site.locale.replace("-", "_"), images: site.theme.hero ? [site.theme.hero.image] : [] },
  twitter: { card: "summary_large_image" },
  alternates: site.modules.feed?.enabled ? { types: { "application/rss+xml": "/rss.xml" } } : undefined,
};

function themeCss() {
  const vars = Object.entries(site.theme.colors).map(([k, v]) => `--c-${k}:${v};`).join("");
  return `:root{${vars}--f-heading:${site.theme.fonts.heading};--f-body:${site.theme.fonts.body};--radius:${site.theme.radius};}`;
}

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
    address: { "@type": "PostalAddress", streetAddress: b.address.street || undefined, addressLocality: b.address.locality || undefined, addressRegion: b.address.region, postalCode: b.address.postalCode || undefined, addressCountry: "US" },
    ...(b.attorney ? { employee: { "@type": "Person", name: b.attorney, jobTitle: "Attorney", image: b.attorneyPhoto ? absoluteUrl(b.attorneyPhoto) : undefined } } : {}),
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={site.locale.split("-")[0]}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss() }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()) }} />
      </head>
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:m-2 focus:p-2 focus:bg-surface">Skip to content</a>
        <Header />
        <main id="main" className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
