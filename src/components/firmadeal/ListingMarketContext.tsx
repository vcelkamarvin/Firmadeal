import Link from "next/link";
import { ArrowRight } from "lucide-react";
import atlas from "@/data/firmadeal/atlas.json";
import { sectorOverview } from "@/lib/firmadeal-sectors";
import { ListingMarketChart } from "./ListingMarketChart";
import type { Business } from "@/lib/firmadeal-catalog";
import type { ListingChart } from "@/lib/firmadeal-analysis";

const number = new Intl.NumberFormat("de-DE");
const regionalChecks: Record<string,string> = {
  Gastronomie:"Vergleichen Sie Laufkundschaft, Saisonverlauf und Miete im konkreten Einzugsgebiet.",
  Einzelhandel:"Fragen Sie nach Laufkundschaft und Stammkunden sowie nach den Umsätzen je Standort.",
  Produktion:"Prüfen Sie die Anbindung für Lieferanten, Abnehmer und Mitarbeitende sowie die Kosten für Fläche und Energie.",
  Handwerk:"Klären Sie den Radius für Aufträge und Service, Anfahrtszeiten und die Verfügbarkeit von Fachkräften.",
  "Transport & Logistik":"Vergleichen Sie Touren, Leerfahrten und die Anbindung des Standorts an wichtige Abnehmer.",
  Gesundheit:"Klären Sie, wie Patienten den Standort erreichen und wie sich qualifiziertes Personal vor Ort gewinnen lässt.",
};

export function ListingSectorContext({category,summary,checks=[]}: {category:string;summary?:string;checks?:string[]}) {
  const overview = sectorOverview(category);
  return <div className="fd-listing-context-card">
    <h3>Wie die Branche funktioniert</h3>
    <p>{summary || overview.text}</p>
    <p><strong>Vor der Übernahme prüfen</strong> {checks.length ? checks.join(" ") : overview.check}</p>
  </div>;
}

export function ListingMarketContext({item,charts}: {item:Business;charts:ListingChart[]}) {
  const region = item.country === "DE" ? atlas.find(candidate=>candidate.name===item.region) : undefined;
  const regionalCheck = regionalChecks[item.category] ??
    "Fragen Sie, aus welchem Gebiet die Kunden kommen und welche laufenden Kosten am Standort anfallen.";
  return <section className="fd-listing-section fd-listing-regional" id="standort">
    <h2>{item.region ? `Standort und Markt in ${item.region}` : "Standort und Markt"}</h2>
    <div className="fd-listing-context-card">
      <h3>Für diesen Standort prüfen</h3>
      <p>{regionalCheck}</p>
      {region && <>
        <dl className="fd-listing-context-facts">
          <div><dt>Erwartete Übergaben 2026–2030</dt><dd>ca. {number.format(region.transfers)}</dd></div>
          <div><dt>Je 1.000 Unternehmen</dt><dd>{number.format(region.rate)}</dd></div>
        </dl>
        <p className="fd-listing-muted">IfM-Schätzung für Familienunternehmen im gesamten Bundesland.</p>
        <Link className="fd-listing-text-link" href="/nachfolge-atlas">Quelle und Vergleich im Nachfolge-Atlas <ArrowRight size={15} aria-hidden="true"/></Link>
      </>}
    </div>
    {!!charts.length && <div className="fd-listing-charts">
      {charts.slice(0,2).map(chart=><ListingMarketChart key={chart.id} chart={chart}/>)}
    </div>}
  </section>;
}
