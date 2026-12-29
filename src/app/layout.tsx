import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { LanguageProvider } from "@/context/LanguageContext";
import Header from "@/components/firmadeal/Header";
import "./firmadeal.css";
import Footer from "@/components/Footer";
import CookieBanner from "@/components/CookieBanner";
import MetaGuideTracking from "@/components/MetaGuideTracking";
import { metaConfig } from "@/lib/meta/server";
import { canIndexSite, seoJsonLd, siteOrigin, siteShareImage } from "@/lib/firmadeal-seo";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const siteTitle = "Firmadeal – Marktplatz für Unternehmenskauf und Nachfolge";
const siteDescription = "Unternehmenswert einschätzen, einen Verkauf vorbereiten oder einen Betrieb übernehmen. Firmadeal verbindet Inhaber und Kaufinteressenten im DACH-Raum.";

export const metadata: Metadata = {
  title: {
    default: siteTitle,
    template: "%s | Firmadeal.de",
  },
  description: siteDescription,
  robots: {
    index: canIndexSite(),
    follow: canIndexSite(),
    googleBot: {
      index: canIndexSite(),
      follow: canIndexSite(),
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    siteName: "Firmadeal.de",
    locale: "de_DE",
    type: "website",
    images: [{
      url: siteShareImage,
      width: 1200,
      height: 630,
      alt: "Firmadeal – Marktplatz für Unternehmensnachfolge",
    }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [siteShareImage],
  },
  metadataBase: new URL(siteOrigin),
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/firmadeal/symbol-32.png", sizes: "32x32" }],
    shortcut: "/favicon.svg",
    apple: "/firmadeal/symbol-180.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Firmadeal.de",
    url: siteOrigin,
    description: siteDescription,
  };

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Firmadeal.de",
    url: siteOrigin,
    logo: `${siteOrigin}/firmadeal/logo.svg`,
    description: "Marktplatz für Unternehmensnachfolge in DACH — Nachfolger finden, Unternehmen übergeben und übernehmen, ohne Provision.",
    contactPoint: {
      "@type": "ContactPoint",
      email: "info@firmadeal.de",
      contactType: "customer service",
      availableLanguage: "German",
    },
    areaServed: ["DE", "AT", "CH"],
  };

  return (
    <html lang="de-DE" className={GeistSans.variable}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: seoJsonLd(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: seoJsonLd(orgJsonLd) }}
        />
      </head>
      <body className="min-h-screen flex flex-col">
        <LanguageProvider>
          <Header />
          <main id="hauptinhalt" className="flex-1" tabIndex={-1}>{children}</main>
          <Footer />
          <CookieBanner />
          <MetaGuideTracking dataset={metaConfig(process.env)?.dataset ?? null} />
        </LanguageProvider>
      </body>
    </html>
  );
}
