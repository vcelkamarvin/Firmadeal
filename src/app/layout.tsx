import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { LanguageProvider } from "@/context/LanguageContext";
import Header from "@/components/firmadeal/Header";
import "./firmadeal.css";
import Footer from "@/components/Footer";
import CookieBanner from "@/components/CookieBanner";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default: "Firmadeal.de — Unternehmensnachfolge: den richtigen Nachfolger finden",
    template: "%s | Firmadeal.de",
  },
  description:
    "Unternehmen vertraulich verkaufen, ohne Makler. Einmalig 87 € pro Inserat. Kein Abo, keine Verkaufsprovision.",
  keywords: [
    "Unternehmensnachfolge",
    "Nachfolger finden",
    "Nachfolge Unternehmen",
    "Betriebsübergabe",
    "Unternehmen übergeben",
    "Unternehmen übernehmen",
    "Nachfolge ohne Makler",
    "Übernahmefinanzierung",
    "Firma verkaufen",
    "Unternehmen verkaufen",
    "Unternehmensverkauf ohne Makler",
    "GmbH verkaufen",
    "Mittelstand Nachfolge",
    "Firmadeal",
  ],
  robots: {
    index: process.env.VERCEL_ENV !== "preview",
    follow: true,
    googleBot: {
      index: process.env.VERCEL_ENV !== "preview",
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    title: "Firmadeal.de — Unternehmensnachfolge: den richtigen Nachfolger finden",
    description: "Unternehmen vertraulich verkaufen, ohne Makler. Einmalig 87 € pro Inserat. Kein Abo, keine Verkaufsprovision.",
    url: "https://www.firmadeal.de",
    siteName: "Firmadeal.de",
    locale: "de_DE",
    type: "website",
    images: [{
      url: "https://www.firmadeal.de/opengraph-image",
      width: 1200,
      height: 630,
      alt: "Firmadeal — Unternehmensnachfolge, den richtigen Nachfolger finden",
    }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Firmadeal.de — Unternehmensnachfolge: den richtigen Nachfolger finden",
    description: "Ihr Lebenswerk in die richtigen Hände. Diskret den passenden Nachfolger finden — ohne Makler, 0 % Provision.",
    images: ["https://www.firmadeal.de/opengraph-image"],
  },
  metadataBase: new URL("https://www.firmadeal.de"),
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
    url: "https://www.firmadeal.de",
    description: "Marktplatz für Unternehmensnachfolge in Deutschland, Österreich und der Schweiz",
    potentialAction: {
      "@type": "SearchAction",
      target: "https://www.firmadeal.de/listings?q={search_term}",
      "query-input": "required name=search_term",
    },
  };

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Firmadeal.de",
    url: "https://www.firmadeal.de",
    logo: "https://www.firmadeal.de/firmadeal/logo.svg",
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
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
      </head>
      <body className="min-h-screen flex flex-col">
        <LanguageProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CookieBanner />
        </LanguageProvider>
      </body>
    </html>
  );
}
