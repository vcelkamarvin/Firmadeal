import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Preise — Einmalig 87 € · Unternehmen inserieren",
  description: "Unternehmen ohne Makler inserieren. Einmalig 87 € pro Inserat. Kein Abo, keine Verkaufsprovision. Der Firmenname ist optional.",
  alternates: { canonical: "https://www.firmadeal.de/pricing" },
  openGraph: {
    title: "Preise — Einmalig 87 € | Firmadeal.de",
    description: "Unternehmen ohne Makler inserieren. Einmalig 87 € pro Inserat. Kein Abo, keine Verkaufsprovision. Der Firmenname ist optional.",
    url: "https://www.firmadeal.de/pricing",
  },
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
