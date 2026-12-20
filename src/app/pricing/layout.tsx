import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Preise im Testbetrieb · Unternehmen inserieren",
  description: "Unternehmen ohne Makler inserieren. Ein Inserat ohne Abo oder Verkaufsprovision. Testbetrag 87 €, Umsatzsteuer noch ungeklärt.",
  alternates: { canonical: "https://www.firmadeal.de/pricing" },
  openGraph: {
    title: "Preise im Testbetrieb | Firmadeal.de",
    description: "Unternehmen ohne Makler inserieren. Ein Inserat ohne Abo oder Verkaufsprovision. Testbetrag 87 €, Umsatzsteuer noch ungeklärt.",
    url: "https://www.firmadeal.de/pricing",
  },
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
