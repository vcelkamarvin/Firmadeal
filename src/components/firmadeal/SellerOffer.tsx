"use client";

import { useId } from "react";
import { CalendarDays, Check, MessagesSquare, Users } from "lucide-react";
import { money } from "@/lib/firmadeal-format";
import { listingCurrency, listingDurationDays, listingPrice } from "@/lib/firmadeal-payment";
import "./seller-offer.css";

export const sellerPrice = money(listingPrice / 100,listingCurrency.toUpperCase());
export const sellerFeatures = [
  `1 Inserat für ${listingDurationDays} Tage`,
  "Nach Freigabe öffentlich oder nur für ausgewählte Käufer",
  "Bis zu 12 Fotos mit Vorschau",
  "Käuferanfragen zum öffentlichen Inserat per E-Mail",
  "Kein Abo, 0 % Verkaufsprovision",
];

export function SellerPackage({ compact = false }: {compact?: boolean}) {
  const features = compact
    ? ["1 Unternehmensinserat",`${listingDurationDays} Tage Laufzeit`,"Kein Abo","0 % Verkaufsprovision"]
    : sellerFeatures;
  return <section className={`fd-offer-summary${compact ? " fd-offer-summary-compact" : ""}`} aria-label="Preis und Leistung">
    <div className="fd-offer-price"><div><p>Ihr Inserat</p><small>Einmaliger Gesamtpreis</small></div>
      <strong>{sellerPrice}</strong></div>
    <ul className="fd-offer-features">
      {features.map(feature=><li key={feature}><Check size={15} aria-hidden="true"/>{feature}</li>)}
    </ul>
  </section>;
}

const marketVisits = 30_000;
const number = new Intl.NumberFormat("de-DE");

export function SellerExpectations({privateOnly = false}: {privateOnly?: boolean}) {
  const titleId = useId();
  return <section className="fd-expectations" aria-labelledby={titleId}>
    <h2 id={titleId}>Was Sie erwarten können</h2>
    <dl>
      <div>
        <dt><Users aria-hidden="true"/>Firmadeal</dt>
        <dd><strong>ca. {number.format(marketVisits)} Besuche</strong><span>pro Monat auf der Plattform (Schätzung)</span></dd>
      </div>
      <div>
        <dt><MessagesSquare aria-hidden="true"/>Anfragen</dt>
        <dd><strong>ca. 2–4 Nachrichten</strong><span>pro öffentlichem Inserat im Monat (Schätzung)</span></dd>
      </div>
      <div>
        <dt><CalendarDays aria-hidden="true"/>Laufzeit</dt>
        <dd><strong>{listingDurationDays} Tage</strong><span>einmalig {sellerPrice} ohne Abo</span></dd>
      </div>
    </dl>
    {privateOnly && <p>Sie haben „privat“ gewählt. Nur Käufer, die Sie auswählen, sehen das Inserat.</p>}
  </section>;
}
