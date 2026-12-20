import type { Metadata } from "next";
import Link from "next/link";
import Model from "./Model";

export const metadata:Metadata = {title:"Unternehmenswert im EBITDA-Szenario berechnen",description:"Bereinigtes EBITDA, Betriebswert und Anteilswert mit eigenen Szenarien berechnen und ausdrucken.",alternates:{canonical:"/unternehmenswert/szenario"}};

export default function Page() {
  return <div className="fd-page">
    <header className="fd-wrap fd-page-head"><Link className="fd-crumb" href="/unternehmenswert">← Schnellrechner</Link>
      <h1>Unternehmenswert im Szenario berechnen</h1><p>Bereinigen Sie Ihr EBITDA und vergleichen Sie den Betriebswert mit dem indikativen Wert für die Anteile.</p>
    </header><div className="fd-wrap"><Model/>
      <a className="fd-text-link fd-print-hide mt-5" href="https://www.ihk.de/kassel-marburg/hauptnavigation/unternehmensnachfolge/uebergabe/unternehmenswert-4075912">IHK · Methoden zur Unternehmensbewertung</a></div>
  </div>;
}
