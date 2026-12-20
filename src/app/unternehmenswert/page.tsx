import Link from "next/link";
import type { Metadata } from "next";
import Rechner from "./Rechner";

export const metadata: Metadata = {
  title: "Unternehmenswert berechnen — kostenlos & anonym | Firmadeal",
  description:
    "Was ist Ihr Unternehmen wert? Kostenlose Sofort-Bewertung nach Branche und EBITDA. Indikativer Unternehmenswert in Sekunden — anonym, ohne Makler, 0% Provision.",
  alternates: { canonical: "https://www.firmadeal.de/unternehmenswert" },
  openGraph: {
    title: "Unternehmenswert berechnen — kostenlos & anonym | Firmadeal",
    description:
      "Kostenlose Sofort-Bewertung nach Branche und EBITDA. Indikativer Unternehmenswert in Sekunden — anonym, ohne Makler.",
    url: "https://www.firmadeal.de/unternehmenswert",
    type: "website",
  },
};

export default function UnternehmenswertPage() {
  return <><Rechner />
    <div className="fd-page" style={{minHeight:0,paddingBottom:24}}><div className="fd-wrap">
      <Link className="fd-button fd-button-outline" href="/unternehmenswert/szenario">Genauer berechnen mit eigenen Szenarien →</Link>
    </div></div></>;
}
