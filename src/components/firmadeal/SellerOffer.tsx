"use client";

import { useId, useState } from "react";
import { BarChart3, Check } from "lucide-react";
import { money } from "@/lib/firmadeal-format";
import { listingCurrency, listingDurationDays, listingPrice } from "@/lib/firmadeal-payment";
import "./seller-offer.css";

export const sellerPrice = money(listingPrice / 100,listingCurrency.toUpperCase());
export const sellerFeatures = [
  `1 Unternehmensinserat mit ${listingDurationDays} Tagen Laufzeit`,
  "Öffentlich nach Prüfung oder gezielt einzelnen Käufern vorstellen",
  "Fotos und Inseratsvorschau",
  "Anfragen im Firmadeal-Postfach",
  "Kein Abo und 0 % Verkaufsprovision",
];

export function SellerPackage({ compact = false }: {compact?: boolean}) {
  const features = compact
    ? ["1 Unternehmensinserat",`${listingDurationDays} Tage Laufzeit`,"Kein Abo","0 % Verkaufsprovision"]
    : sellerFeatures;
  return <section className={`fd-offer-summary${compact ? " fd-offer-summary-compact" : ""}`} aria-label="Preis und Leistung">
    <div className="fd-offer-price"><div><p>{compact ? "Ihr Inserat" : "Leistung Ihrer Einreichung"}</p><small>Einmaliger Gesamtpreis</small></div>
      <strong>{sellerPrice}</strong></div>
    <ul className="fd-offer-features">
      {features.map(feature=><li key={feature}><Check size={15} aria-hidden="true"/>{feature}</li>)}
    </ul>
  </section>;
}

const marketVisits = 30_000;
const number = new Intl.NumberFormat("de-DE");

export function SellerReach({ publishedOffers, compact = false }: {publishedOffers?: number | null; compact?: boolean}) {
  const input = useId();
  const [offers,setOffers] = useState(100);
  const low = number.format(Math.round(marketVisits * 0.3 / offers));
  const high = number.format(Math.round(marketVisits * 0.5 / offers));
  return <section className={`fd-reach-model${compact ? " fd-reach-model-compact" : ""}`} aria-label="Reichweite als Modellschätzung">
    <p className="fd-reach-label"><BarChart3 size={15} aria-hidden="true"/>
      Modellschätzung · angenommene Plattformwerte pro Monat</p>
    <dl className="fd-reach-numbers">
      <div><dt>{compact ? "Besuche" : "Angenommene Besuche"}</dt><dd>{number.format(marketVisits)}</dd></div>
      <div><dt>{compact ? "Erstkontakte" : "Angenommene Erstkontakte"}</dt><dd>20–60</dd></div>
    </dl>
    <details className="fd-reach-details">
      <summary>Rechenbeispiel pro Inserat <span className="fd-reach-summary-range">ca. {low}–{high} Aufrufe/Monat</span></summary>
      <div className="fd-reach-input">
        <label htmlFor={input}>Gleichzeitig sichtbare Angebote im Beispiel <strong>{offers}</strong></label>
        <input id={input} type="range" min={20} max={300} step={10} value={offers} onChange={(event)=>setOffers(Number(event.target.value))}/>
      </div>
      <p className="fd-reach-result" aria-live="polite"><strong>{low}–{high}</strong> modellierte Detailaufrufe je Inserat und Monat</p>
      <p className="fd-reach-note">Das Modell rechnet mit einem Inseratsaufruf bei 30–50 % der angenommenen Besuche und verteilt diese Aufrufe gleichmäßig auf die Angebote. Einzelne Inserate können deutlich davon abweichen.</p>
      {publishedOffers != null && <p className="fd-reach-note">Aktueller Marktplatzbestand: {number.format(publishedOffers)} freigegebene Angebote.</p>}
    </details>
  </section>;
}
