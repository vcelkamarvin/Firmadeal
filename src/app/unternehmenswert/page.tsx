import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Rechner from "./Rechner";
import "../sale-shell.css";

const title = "Unternehmenswert berechnen";
const description = "Schätzen Sie den Wert Ihres Unternehmens kostenlos nach Branche und Jahres-EBITDA. Zwei Angaben genügen. Die Berechnung liefert eine unverbindliche Wertspanne.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/unternehmenswert" },
  openGraph: { title, description, url: "/unternehmenswert", type: "website" },
};

export default function UnternehmenswertPage() {
  return <div className="fd-page fd-sale-shell fd-valuation-shell">
    <div className="fd-sale-band">
      <header className="fd-wrap fd-sale-heading">
        <h1>Was ist Ihr Unternehmen <em>wert?</em></h1>
        <p>Branche und Jahresergebnis eingeben, sofort eine erste Wertspanne sehen. Kostenlos und ohne Anmeldung.</p>
      </header>
      <Rechner hideHero/>
    </div>
    <section className="fd-wrap fd-sale-section fd-sale-split">
      <div>
        <h2>Wie verändert sich Ihr Firmenwert?</h2>
        <p>Vergleichen Sie verschiedene Ergebnisse, bevor Sie Ihren Angebotspreis festlegen.</p>
      </div>
      <div className="fd-actions">
        <Link className="fd-button" href="/unternehmenswert/szenario">Szenarien berechnen <ArrowRight size={16} aria-hidden="true"/></Link>
        <Link className="fd-button fd-button-outline" href="/unternehmen-verkaufen">Verkauf vorbereiten</Link>
      </div>
    </section>
  </div>;
}
