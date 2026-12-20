import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Unternehmen vertraulich einreichen — Entwurf vorbereiten",
  description: "Unternehmen ohne Makler inserieren. Veröffentlichung kostenpflichtig. Kein Abo, keine Verkaufsprovision. Der Firmenname ist optional.",
  alternates: { canonical: "https://www.firmadeal.de/sell" },
  openGraph: {
    title: "Unternehmen vertraulich einreichen | Firmadeal.de",
    description: "Unternehmen ohne Makler inserieren. Veröffentlichung kostenpflichtig. Kein Abo, keine Verkaufsprovision. Der Firmenname ist optional.",
    url: "https://www.firmadeal.de/sell",
  },
};

export default function SellLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
