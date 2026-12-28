import Link from "next/link";
import type { Metadata } from "next";
import { BRANCHEN } from "./pseoData";
import "./quick.css";
import Rechner from "./Rechner";
import "../sale-shell.css";

const title = "Unternehmenswert berechnen";
const description =
  "Schätzen Sie den Wert Ihres Unternehmens kostenlos nach Branche und Jahres-EBITDA. Zwei Angaben genügen. Die Berechnung liefert eine unverbindliche Wertspanne.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/unternehmenswert" },
  openGraph: { title, description, url: "/unternehmenswert", type: "website" },
};

export default function UnternehmenswertPage() {
  return (
    <div className="fd-page fd-sale-shell fd-valuation-shell">
      <div className="fd-quick">
        <header>
          <h1>Was ist Ihre Firma wert?</h1>
          <p>Kostenlos · Ohne Anmeldung</p>
        </header>
        <Rechner standalone />
        <details className="fd-quick-more">
          <summary>Branchen und Regionen</summary>
          <nav aria-label="Regionale Bewertungen">
            {BRANCHEN.map((b) => (
              <Link key={b.slug} href={`/unternehmenswert/${b.slug}/bayern`}>
                {b.label}
              </Link>
            ))}
          </nav>
        </details>
        <Link className="fd-text-link" href="/unternehmen-verkaufen">
          Wie läuft der Verkauf ab?
        </Link>
      </div>
    </div>
  );
}
