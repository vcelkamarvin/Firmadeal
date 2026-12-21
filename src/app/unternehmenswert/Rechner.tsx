"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { BRANCHEN, REGIONEN, getBranche } from "./pseoData";
import { categoryBySlug, prepareCategory } from "@/lib/sellerHandoff";

const number = new Intl.NumberFormat("de-DE");
const euro = (value: number) => number.format(Math.round(value)) + " €";
const field = "block w-full bg-white rounded-xl border border-[#999999] px-3 h-12 text-base focus-visible:outline-offset-2 focus-visible:outline-[#1c1c1c]";

type Props = { initialBranche?: string; initialRegion?: string; hideHero?: boolean; compact?: boolean; home?: boolean };

export default function Rechner({ initialBranche, initialRegion, hideHero, compact, home }: Props) {
  const id = useId();
  const [slug, setSlug] = useState(BRANCHEN.find(b => b.calc === initialBranche)?.slug ?? (home ? "produktion" : ""));
  const [input, setInput] = useState(home ? "100.000" : "");
  const [earningsEdited,setEarningsEdited] = useState(false);
  const [sectorChosen,setSectorChosen] = useState(false);
  const [consent, setConsent] = useState(false);
  const sector = getBranche(slug);
  const region = REGIONEN.find(r => r.name === initialRegion);
  const category = categoryBySlug[slug];
  const formatted = input.replace(/,00$/,"").replace(/[\u00a0\u202f]/g," ");
  const amount = Number(formatted.replace(/[. ]/g,""));
  const valid = /^(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?: \d{3})+)$/.test(formatted) && amount > 0 && Number.isSafeInteger(amount * 8);
  const base = amount * (region?.f ?? 1);
  const ready = sector && valid;
  const panel = compact ? "min-w-0" : "min-w-0 rounded-2xl bg-white p-5 sm:p-8 shadow-sm";
  if (home) return <div className="fd-home-calculator" data-clarity-mask="true">
    <div className="fd-home-calculator-fields">
      <h2>Unternehmenswert berechnen</h2>
      <label htmlFor={id+"-sector"}>Branche</label>
      <select id={id+"-sector"} value={slug} onChange={(event)=>{setSectorChosen(true);setConsent(false);setSlug(event.target.value);}}>
        <option value="">Branche auswählen</option>
        {BRANCHEN.map(b=><option key={b.slug} value={b.slug}>{b.calc}</option>)}
      </select>
      <label htmlFor={id+"-earnings"}>EBITDA pro Jahr in Euro</label>
      <input id={id+"-earnings"} inputMode="numeric" autoComplete="off" placeholder="z. B. 120.000"
        value={input} onChange={(event)=>{setEarningsEdited(true);setInput(event.target.value.trim());}} aria-invalid={Boolean(input&&!valid)}
        aria-describedby={id+"-hint"}/>
      <p id={id+"-hint"} className="fd-calc-hint">Betriebsergebnis vor Zinsen, Steuern und Abschreibungen.</p>
    </div>
    <div className="fd-home-calculator-result">
      <div role="status" aria-atomic="true">
        <p>{earningsEdited ? "Ihre Schätzung" : "Beispiel"}</p>
        {ready ? <strong key={slug+input}>{euro(base*sector.m[0])} – {euro(base*sector.m[1])}</strong>
          : <p>{input&&!valid ? "Bitte geben Sie einen positiven Betrag in ganzen Euro ein." : "Nach Eingabe erscheint hier Ihre Wertspanne."}</p>}
      </div>
      <div className="fd-valuation-scale" aria-hidden="true">
        <svg viewBox="0 0 360 28" preserveAspectRatio="none">
          <path d="M7 14H353" className="fd-valuation-scale-track"/>
          {[7,93.5,180,266.5,353].map(x=><line key={x} x1={x} x2={x} y1="10" y2="18" className="fd-valuation-scale-tick"/>)}
          {ready && <g key={slug+input}>
            <line x1={7 + 346*sector.m[0]/sector.m[1]} x2="353" y1="14" y2="14" className="fd-valuation-scale-range" pathLength="1"/>
            <circle cx={7 + 346*sector.m[0]/sector.m[1]} cy="14" r="4" className="fd-valuation-scale-dot"/>
            <circle cx="353" cy="14" r="4" className="fd-valuation-scale-dot"/>
          </g>}
        </svg>
        <span>0 €</span>{ready && <span>{euro(base*sector.m[1])}</span>}
      </div>
      {ready && <p className="fd-valuation-method">{number.format(sector.m[0])}–{number.format(sector.m[1])} × EBITDA laut Branchenmodell</p>}
      <p>Vor Schulden, Bargeld und Immobilien.</p>
      {sectorChosen && category && <label className="fd-check fd-calc-consent">
        <input type="checkbox" checked={consent} onChange={(event)=>setConsent(event.target.checked)}/> Branche „{category}“ übernehmen
      </label>}
      <div className="fd-calc-next">
        <Link className="fd-button" href="/sell" onNavigate={()=>prepareCategory(consent && sectorChosen ? category : undefined)}>Kostenlosen Entwurf starten</Link>
        <Link className="fd-text-link" href="/unternehmenswert/szenario">Genauer berechnen</Link>
      </div>
      <p>Inserat erst bei Einreichung kostenpflichtig · 87 €</p>
    </div>
  </div>;

  return (
    <div data-clarity-mask="true" className={compact ? "text-[#1c1c1c]" : "bg-[#f5f5f5] text-[#1c1c1c] py-6 sm:py-12 px-4"}>
      <div className="max-w-5xl mx-auto">
        {!hideHero && !compact && (
          <header className="mb-6 sm:mb-9">
            <p className="text-xs tracking-widest font-bold uppercase text-[#515151]">Kostenlose Ersteinschätzung</p>
            <h1 className="text-[27px] sm:text-[36px] font-bold tracking-tight mt-2">Was ist Ihr Unternehmen wert?</h1>
            <p className="mt-3">Zwei Angaben genügen. Ohne E-Mail, Anmeldung oder Kreditkarte.</p>
          </header>
        )}
        <div className={compact ? "grid gap-4" : "grid md:grid-cols-2 gap-4 sm:gap-6 items-start"}>
          <div className={panel}>
            <label htmlFor="sector" className="block font-semibold mb-2">Branche</label>
            <select id="sector" value={slug} onChange={e => { setSlug(e.target.value); setConsent(false); }} className={field}>
              <option value="">Branche auswählen</option>
              {BRANCHEN.map(b => <option key={b.slug} value={b.slug}>{b.calc}</option>)}
            </select>
            <label htmlFor="earnings" className="block font-semibold mb-2 mt-4">{compact ? "EBITDA pro Jahr (€)" : "Nachhaltiges EBITDA pro Jahr (€)"}</label>
            <input id="earnings" inputMode="numeric" autoComplete="off" placeholder="z. B. 120.000"
              value={input} onChange={e => { setInput(e.target.value.trim()); setConsent(false); }}
              aria-invalid={!!input && !valid} aria-describedby="hint estimate" className={field} />
            <p id="hint" className={compact ? "sr-only" : "text-sm mt-2"}>Betriebsergebnis eines typischen Jahres vor Zinsen, Steuern und Abschreibungen. Lassen Sie Einmaleffekte weg. Der Jahresüberschuss nach Steuern ist dafür ungeeignet.</p>
            {!compact && <details className="mt-4 text-sm">
              <summary className="cursor-pointer font-semibold">Wie finde ich einen passenden Wert?</summary>
              <p className="mt-2">Vergleichen Sie das EBITDA der letzten drei Jahre. Bei geschätzten Angaben ist die Spanne entsprechend unsicher. Fragen Sie im Zweifel Ihre Steuerberatung.</p>
            </details>}
          </div>
          <div className={compact ? "min-w-0" : panel}>
            <div className={compact && !input ? "sr-only" : "rounded-xl bg-[#eeeeee] p-4"}>
              <div id="estimate" role="status" aria-atomic="true">
                {(!compact || ready) && <p className="uppercase tracking-widest text-xs font-bold">
                  {compact ? "Unverbindliche Schätzung" : "Grobe Wertspanne"}
                </p>}
                {ready ? <>
                  <p className="text-2xl font-semibold tracking-tight my-2 break-words">
                    {euro(base * sector.m[0])} – {euro(base * sector.m[1])}
                  </p>
                  {!compact && <p className="text-sm">{euro(amount)} × {number.format(sector.m[0])} bis {number.format(sector.m[1])}
                    {region && <> · Region {region.name} × {number.format(region.f)}</>}</p>}
                </> : <p className="mt-2 text-sm">{input && !valid
                  ? Number(input) <= 0 ? "Bei null oder Verlust ist diese Methode ungeeignet." : "Bitte geben Sie einen gültigen Betrag in ganzen Euro ein."
                  : !sector ? "Wählen Sie Ihre Branche und geben Sie Ihr EBITDA ein." : "Geben Sie ein positives EBITDA ein."}</p>}
              </div>
              {!compact && <p className="mt-3 text-sm">Die Faktoren sind Modellannahmen von Firmadeal ohne geprüfte Verkaufsdaten. Schulden, Bargeld und separate Immobilien bleiben außen vor.</p>}
            </div>
            <div className={compact && !input ? "text-sm" : "mt-4 text-sm"}>
              {ready && category && <label className="flex items-start gap-3 mb-4 cursor-pointer">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#1c1c1c]" checked={consent} onChange={e => setConsent(e.target.checked)} />
                {compact ? `Nur Branche „${category}“ übernehmen` : `Nur die Branche „${category}“ in einen neuen Entwurf übernehmen. Den Wunschpreis lege ich selbst fest.`}
              </label>}
              <Link href="/sell" onNavigate={() => prepareCategory(ready && consent ? category : undefined)}
                className="block rounded-xl bg-[#1c1c1c] text-white text-center font-bold px-3 py-3 hover:bg-[#111111] focus-visible:outline-offset-4">
                Unternehmen zum Verkauf einreichen
              </Link>
              {!compact && <p className="mt-3">Berechnung und Entwurf sind kostenlos. Erst wenn Sie die Zahlung im letzten Schritt bestätigen, kostet das Inserat einmalig 87 €. Kein Abo, keine Provision.</p>}
            </div>
          </div>
        </div>
        {!compact && <nav className="mt-10 border-t border-[#d4d4d4] pt-5">
          <h2 className="font-semibold">Bewertung nach Branche und Bundesland</h2>
          <div className="flex flex-wrap gap-2 mt-3">
            {BRANCHEN.map(b => <Link className="rounded-full bg-white px-3 py-2 text-sm hover:underline" key={b.slug}
              href={`/unternehmenswert/${b.slug}/${region?.slug ?? "bayern"}`}>{b.label}</Link>)}
          </div>
          {sector && <div className="flex flex-wrap gap-3 mt-4">
            {REGIONEN.map(r => <Link className="text-sm underline" key={r.slug}
              href={`/unternehmenswert/${sector.slug}/${r.slug}`}>{sector.label} in {r.name}</Link>)}
          </div>}
        </nav>}
      </div>
    </div>
  );
}
