import type { Metadata } from "next";

export function bookMeta(us: boolean, free: boolean, buyer: boolean): Metadata {
  const title = us
    ? buyer ? "How to Buy a Profitable Small Business" : "Selling Your Business"
    : buyer ? "Ein profitables Unternehmen kaufen" : "Die eigene Firma gut verkaufen";
  const brand = us ? "Dealovr" : "Firmadeal";
  const offer = free ? (us ? "Free PDF" : "Kostenloses PDF") : (us ? "Test checkout" : "Testkauf");
  const description = us
    ? buyer ? "Verify earnings, compare financing options and set your walk-away price. A 48-page U.S. buyer’s guide."
            : "Estimate a price range, screen buyers and compare cash at closing. A 48-page U.S. seller’s guide."
    : buyer ? "Erträge prüfen, die Finanzierung planen und einen tragbaren Kaufpreis berechnen. 48 Seiten für Käufer."
            : "Den Preis begründen, Käufer prüfen und Angebote vergleichen. 48 Seiten für Inhaber.";
  const path = us
    ? buyer ? "/us/buyer-guide/" + (free ? "free" : "start") : "/us/seller-guide" + (free ? "/free" : "")
    : (buyer ? "/kaufguide" : "/ebook") + (free ? "/kostenlos" : "");
  const url = "https://www.firmadeal.de" + path;
  const full = title + " · " + offer;
  const image = "https://www.firmadeal.de/book-card/" + (us?"us":"de") + (buyer?"-buy":"-sell") + (free?"-free":"-test");
  return {
    title: { absolute: full + " | " + brand }, description,
    alternates: { canonical: url },
    robots: { index: false, follow: true },
    openGraph: { type: "website", title: full, url, description, siteName: brand, locale: us?"en_US":"de_DE",
      images: [{url:image,width:1200,height:630,alt:full}] },
    twitter: { card:"summary_large_image", title:full,description,images:[image] },
  };
}
