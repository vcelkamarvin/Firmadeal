"use client";
import { useId, useState } from "react";
import { Check } from "lucide-react";
import {
  DUB_SOURCE, KFW_STUDY, KFW_FINANCE, IHK_CHECKLIST, sectors, valueRange,
  buyerModel, financeAssumptions,
} from "./model";
import s from "./market.module.css";

const eur = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const money = (value: number) => eur.format(value);
const multiple = (value: number) => decimal.format(value) + "×";

export function BuyerBullets() {
  const bullets = [
    "Eine tragbare Kaufpreisgrenze ausrechnen.",
    "Eigenkapital, Kredit und Verkäuferdarlehen sinnvoll kombinieren.",
    "Prüfen, wie viel Geld nach den Kreditraten übrig bleibt.",
  ];
  return <ul>{bullets.map(b => <li key={b}><Check size={18} aria-hidden="true" />{b}</li>)}</ul>;
}

function MoneySlider({ label, value, min, max, step = 5000, onChange }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void;
}) {
  const id = useId();
  return <div className={s.control}>
    <div className={s.controlLine}><label htmlFor={id}>{label}</label><output htmlFor={id}>{money(value)}</output></div>
    <input id={id} type="range" min={min} max={max} step={step} value={value}
      aria-valuetext={money(value)} onChange={event => onChange(Number(event.currentTarget.value))} />
    <div className={s.bounds} aria-hidden="true"><span>{money(min)}</span><span>{money(max)}</span></div>
  </div>;
}

function MarketRange() {
  const [sectorId, setSectorId] = useState<string>("services");
  const [ebitda, setEbitda] = useState(100000);
  const id = useId();
  const sector = sectors.find(row => row.id === sectorId) ?? sectors[0];
  const estimate = valueRange(ebitda, sector);
  const axisMax = 7;
  return <div className={s.panel}>
    <p className={s.kicker}>Marktvergleich · Deutschland und deutschsprachiger Raum</p>
    <h3>Welche Größenordnung ist in Ihrer Branche üblich?</h3>
    <p>DUB KMU Multiples, Q4 2026 · Micro-Cap (unter 5 Mio. € Jahresumsatz). Auswahl von sechs Branchen. Die Bandbreiten beruhen auf Einschätzungen von M&amp;A-Beratern und Finanzinstituten, nicht auf einer Liste dokumentierter Kaufabschlüsse.</p>

    <div className={s.chart} role="group" aria-label="EBITDA-Multiplikatoren nach Branche, DUB Q4 2026">
      <div className={s.axisTitle}>Unternehmenswert / bereinigtes EBITDA (Faktor)</div>
      <div className={s.axis} aria-hidden="true">{Array.from({ length: axisMax + 1 }, (_, n) => <span key={n}>{n}×</span>)}</div>
      <ul className={s.rows}>
        {sectors.map(row => <li key={row.id} className={row.id === sector.id ? s.selected : undefined}>
          <div className={s.rowLabel}><span>{row.label}{row.id === sector.id && <span className={s.selection}> · Auswahl</span>}</span><strong>{multiple(row.low)}–{multiple(row.high)}</strong></div>
          <div className={s.track} aria-hidden="true"><span className={s.band} style={{ left: (row.low / axisMax * 100) + "%", width: ((row.high - row.low) / axisMax * 100) + "%" }} /></div>
        </li>)}
      </ul>
      <p className={s.source}>Quelle: <a href={DUB_SOURCE} target="_blank" rel="noopener noreferrer">DUB KMU Multiples Q4/2026</a>, veröffentlicht am 21.12.2026.</p>
    </div>

    <div className={s.model}>
      <p className={s.kicker}>Eigene Modellrechnung</p>
      <label htmlFor={id}>Branche</label>
      <select id={id} value={sector.id} onChange={event => setSectorId(event.currentTarget.value)}>
        {sectors.map(row => <option key={row.id} value={row.id}>{row.label}</option>)}
      </select>
      <MoneySlider label="Bereinigtes EBITDA pro Jahr" value={ebitda} min={25000} max={500000} onChange={setEbitda} />
      <div className={s.result} role="status">
        <span>Rechnerischer Unternehmenswert (Enterprise Value)</span>
        <strong>{money(estimate.low)} – {money(estimate.high)}</strong>
        <span>{money(ebitda)} × {multiple(sector.low)} bis {multiple(sector.high)}</span>
      </div>
      <p className={s.note}>EBITDA ist das Betriebsergebnis vor Zinsen, Steuern und Abschreibungen; EBIT berücksichtigt Abschreibungen. Hier gelten ausschließlich EBITDA-Faktoren. Bereinigen Sie Einmaleffekte und einen fehlenden marktüblichen Geschäftsführerlohn ohne Doppelzählung.</p>
      <p className={s.note}>Die Spanne ist kein erzielter Kaufpreis und kein Gutachten. Für den Wert der Anteile sind etwa verzinsliche Schulden abzuziehen und überschüssige liquide Mittel hinzuzurechnen. Weitere Kaufpreisanpassungen können folgen.</p>
    </div>
    <p className={s.context}><strong>Marktkontext:</strong> Laut <a href={KFW_STUDY} target="_blank" rel="noopener noreferrer">KfW-Nachfolge-Monitoring Mittelstand 2025</a> (09.01.2026) streben bis Ende 2029 jährlich rund 109.000 mittelständische Unternehmen eine Nachfolge an. Die durchschnittlichen Kaufpreisvorstellungen lagen 34 % über 2019 (nominal). Das sind Preisvorstellungen, keine realisierten Transaktionspreise.</p>
  </div>;
}

export function SellerChart() {
  return <section className={s.market} aria-label="Interaktive Kaufpreisorientierung für Verkäufer">
    <MarketRange />
  </section>;
}

export function SellerPlan() {
  return <section className={s.plan} aria-labelledby="seller-plan-title">
    <p className={s.kicker}>90 Tage Vorbereitung</p>
    <h3 id="seller-plan-title">In drei Monaten zum belastbaren Verkaufsdossier</h3>
    <ol className={s.steps}>
      <li><span>Tag 1–30</span><strong>Zahlen und Übergabe klären</strong><p>Drei Jahresabschlüsse, bereinigtes EBITDA, Verträge und Inhaberabhängigkeit erfassen. Überlegen, wann und wie Sie Verantwortung abgeben wollen.</p></li>
      <li><span>Tag 31–60</span><strong>Preis und Suchprofil definieren</strong><p>Bewertungsspanne mit Annahmen dokumentieren, anonymes Kurzprofil erstellen und potenzielle Nachfolger über das eigene Netzwerk, die IHK oder <a href="https://www.nexxt-change.org/" target="_blank" rel="noopener noreferrer">nexxt change</a> suchen.</p></li>
      <li><span>Tag 61–90</span><strong>Kandidaten und Angebote prüfen</strong><p>Erfahrung, Finanzierung und Fortführungskonzept prüfen. Vertraulichkeit vereinbaren und Barzahlung, Raten und Sicherheiten vergleichen.</p></li>
    </ol>
    <p className={s.note}>Ziel ist die Vorbereitung eines strukturierten Prozesses, nicht ein garantierter Abschluss in 90 Tagen. Orientierung: <a href={IHK_CHECKLIST} target="_blank" rel="noopener noreferrer">IHK-Checkliste zur Unternehmensübergabe</a>.</p>
  </section>;
}

function Financing() {
  const [price, setPrice] = useState(400000);
  const [equity, setEquity] = useState(100000);
  const [cash, setCash] = useState(85000);
  const m = buyerModel(price, equity, cash);
  const a = financeAssumptions;
  return <div className={s.panel}>
    <p className={s.kicker}>Modell · Finanzierung und Liquidität</p>
    <h3>Was bleibt nach den Kreditraten?</h3>
    <p>Beispiel für einen Erwerb ohne übernommene Finanzschulden. Die Kaufpreisannahme ist frei wählbar und vom Marktvergleich oben unabhängig.</p>
    <MoneySlider label="Kaufpreis" min={100000} max={1000000} step={10000} value={price} onChange={value => {
      setPrice(value); setEquity(old => Math.min(old, value + a.costsAndReserve));
    }} />
    <MoneySlider label="Eigenkapital" min={0} max={Math.min(500000, price + a.costsAndReserve)} value={equity} onChange={setEquity} />
    <MoneySlider label="Verfügbarer Cashflow pro Jahr vor Kreditraten" min={0} max={250000} value={cash} onChange={setCash} />
    <p className={s.note}>Cashflow nach marktüblicher Geschäftsführervergütung, laufenden Steuern, Ersatzinvestitionen und zusätzlichem Betriebskapital. Modellannahmen: 50.000 € für Erwerbsnebenkosten und Startreserve; 6 % Sollzins p. a., 10 Jahre, gleichbleibende Monatsrate ohne tilgungsfreie Zeit. Keine aktuellen Kreditkonditionen.</p>
    <div className={s.metrics} role="status">
      <div><span>Finanzierungsbedarf (Kredit)</span><strong>{money(m.loan)}</strong></div>
      <div><span>Schuldendienst / Jahr (Zins + Tilgung)</span><strong>{money(m.service)}</strong></div>
      <div className={m.remaining < 0 ? s.negative : s.positive}><span>Überschuss / Jahr nach Raten</span><strong>{money(m.remaining)}</strong></div>
      <div className={m.stressRemaining < 0 ? s.negative : s.positive}><span>Überschuss bei 20 % weniger Cashflow</span><strong>{money(m.stressRemaining)}</strong></div>
    </div>
    <div className={s.result} role="status">
      <span>Modell-Kaufpreisgrenze mit 15.000 € jährlichem Liquiditätspuffer nach Raten</span>
      <strong>{m.maxPrice === null ? "Puffer nicht gedeckt" : money(m.maxPrice)}</strong>
      <span>Bei unveränderten Annahmen, nicht als Kredit- oder Kaufzusage.</span>
    </div>
    <p className={s.note}>Eigenkapital, Bankdarlehen und nachrangige Verkäuferdarlehen kommen als Bausteine infrage. Die <a href={KFW_FINANCE} target="_blank" rel="noopener noreferrer">KfW-Förderung Nr. 077</a> sieht für geeignete deutsche Übernahmen eigene Voraussetzungen und Tilgungsverläufe vor; diese Annuitätenrechnung bildet sie nicht ab. Finanzierung und Steuern individuell prüfen.</p>
  </div>;
}

export function BuyerChart() {
  return <section id="example" className={s.market} aria-labelledby="buyer-model-title">
    <h2 id="buyer-model-title">Vom Marktwert zur tragbaren Finanzierung</h2>
    <MarketRange />
    <Financing />
    <section className={s.plan} aria-label="90 Tage Vorbereitung für Käufer">
      <p className={s.kicker}>90 Tage Vorbereitung</p>
      <h3>Mit klarer Kaufpreisgrenze in die Verhandlung</h3>
      <ol className={s.steps}>
        <li><span>Tag 1–30</span><strong>Suchprofil und Kapitalrahmen</strong><p>Branche, Eigenmittel und Mindestliquidität festlegen.</p></li>
        <li><span>Tag 31–60</span><strong>Erträge und Risiken prüfen</strong><p>Abschlüsse, Kundenabhängigkeit und tatsächlichen Bedarf an Investitionen prüfen.</p></li>
        <li><span>Tag 61–90</span><strong>Finanzierung und Angebot</strong><p>Kreditkonditionen, Reserven und Risiken vergleichen; erst dann ein belastbares Angebot ausarbeiten.</p></li>
      </ol>
      <p className={s.note}>Eine Vorbereitung in 90 Tagen ist kein Versprechen eines Kaufabschlusses. <a href="/listings">Unternehmen ansehen</a></p>
    </section>
  </section>;
}
