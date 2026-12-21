import type { Metadata } from "next";
import "./seller.css";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: "Unternehmen vertraulich einreichen — Einmalig 87 €",
  description: "Unternehmen ohne Makler inserieren. Einmalig 87 € pro Inserat. Kein Abo, keine Verkaufsprovision. Der Firmenname ist optional.",
  alternates: { canonical: "https://www.firmadeal.de/sell" },
  openGraph: {
    title: "Unternehmen vertraulich einreichen | Firmadeal.de",
    description: "Unternehmen ohne Makler inserieren. Einmalig 87 € pro Inserat. Kein Abo, keine Verkaufsprovision. Der Firmenname ist optional.",
    url: "https://www.firmadeal.de/sell",
  },
};

export default function SellLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
