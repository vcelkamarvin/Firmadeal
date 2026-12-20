import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Inserat vorbereiten",
  description:
    "Unternehmen ohne Makler inserieren. Bewertung kostenlos. Veröffentlichung kostenpflichtig. Kein Abo, keine Verkaufsprovision. Ohne Firmennamen.",
  alternates: { canonical: "https://www.firmadeal.de/sell" },
  openGraph: {
    title: "Unternehmen vertraulich einreichen | Firmadeal.de",
    description:
      "Unternehmen ohne Makler inserieren. Bewertung kostenlos. Veröffentlichung kostenpflichtig. Kein Abo, keine Verkaufsprovision. Ohne Firmennamen.",
    url: "https://www.firmadeal.de/sell",
  },
};

export default function SellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
