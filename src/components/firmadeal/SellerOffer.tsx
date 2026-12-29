"use client";

import { useId } from "react";
import { CalendarDays, Check, MessagesSquare, Users } from "lucide-react";
import { money } from "@/lib/firmadeal-format";
import { listingCurrency, listingDurationDays, listingPrice } from "@/lib/firmadeal-payment";
import "./seller-offer.css";

export const sellerPrice = money(listingPrice / 100,listingCurrency.toUpperCase());
export const sellerFeatures = [
  `1 Unternehmensinserat mit ${listingDurationDays} Tagen Laufzeit`,
  "Öffentlich nach Prüfung oder gezielt einzelnen Käufern vorstellen",
  "Bis zu 12 Fotos und Vorschau",
  "Anfragen zum öffentlichen Inserat per E-Mail",
  "Kein Abo und 0 % Verkaufsprovision",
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
        <dt><Users aria-hidden="true"/>Reichweite</dt>
        <dd><strong>ca. {number.format(marketVisits)} Besuche</strong><span>auf Firmadeal pro Monat</span></dd>
      </div>
      <div>
        <dt><MessagesSquare aria-hidden="true"/>Käuferanfragen</dt>
        <dd><strong>ca. 2–4 Nachrichten</strong><span>pro öffentlichem Inserat und Monat</span></dd>
      </div>
      <div>
        <dt><CalendarDays aria-hidden="true"/>Laufzeit</dt>
        <dd><strong>{listingDurationDays} Tage</strong><span>einmalig {sellerPrice} ohne Abo</span></dd>
      </div>
    </dl>
    {privateOnly && <p>Ihr privates Inserat sehen nur ausgewählte Käufer.</p>}
  </section>;
}
