import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./nachfolge.css";
import { LanguageProvider } from "@/context/LanguageContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CookieBanner from "@/components/CookieBanner";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default:
      "Firmadeal.de — Unternehmensnachfolge: den richtigen Nachfolger finden",
    template: "%s | Firmadeal.de",
  },
  description:
    "Unternehmen vertraulich verkaufen, ohne Makler. Bewertung kostenlos. Veröffentlichung kostenpflichtig. Kein Abo, keine Verkaufsprovision.",
  metadataBase: new URL("https://www.firmadeal.de"),
  icons: { icon: "/favicon.svg" },
  robots:
    process.env.NODE_ENV === "production"
      ? { index: true, follow: true }
      : { index: false, follow: false },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="de">
      <body className="min-h-screen flex flex-col">
        <LanguageProvider>
          <Navbar />
          <main id="inhalt" className="flex-1">
            {children}
          </main>
          <Footer />
          <CookieBanner />
        </LanguageProvider>
      </body>
    </html>
  );
}
