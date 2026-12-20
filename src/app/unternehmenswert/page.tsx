import type { Metadata } from "next";
import Rechner from "./Rechner";

export const metadata: Metadata = {
  title: "Unternehmenswert berechnen — kostenlos mit EBITDA",
  description:
    "Was ist Ihr Unternehmen wert? Kostenlose Sofort-Bewertung nach Branche und EBITDA. Indikativer Unternehmenswert in Sekunden — ohne E-Mail oder Konto.",
  alternates: { canonical: "https://www.firmadeal.de/unternehmenswert" },
  openGraph: {
    title: "Unternehmenswert berechnen — kostenlos mit EBITDA",
    description:
      "Kostenlose Sofort-Bewertung nach Branche und EBITDA. Indikativer Unternehmenswert in Sekunden — ohne E-Mail oder Konto.",
    url: "https://www.firmadeal.de/unternehmenswert",
    type: "website",
  },
};

export default function UnternehmenswertPage() {
  return <Rechner />;
}
