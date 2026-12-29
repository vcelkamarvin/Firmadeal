"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BRANCHEN, REGIONEN, getBranche } from "./pseoData";
import { categoryBySlug, prepareCategory } from "@/lib/sellerHandoff";

const number = new Intl.NumberFormat("de-DE");
const euro = (value: number) => number.format(Math.round(value)) + " €";
const field = "block w-full bg-white rounded-xl border border-[#999999] px-3 h-12 text-base focus-visible:outline-offset-2 focus-visible:outline-[#1c1c1c]";

type Props = { initialBranche?: string; initialRegion?: string; hideHero?: boolean; compact?: boolean; home?: boolean; standalone?: boolean };

export default function Rechner({ initialBranche, initialRegion, hideHero, compact, home, standalone }: Props) {
  const id = useId();
  const [slug, setSlug] = useState(BRANCHEN.find(b => b.calc === initialBranche)?.slug ?? "");
  const [input, setInput] = useState("");
  const [estimateShown, setEstimateShown] = useState(false);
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
  if (home || standalone) return <section className={standalone?"fd-quick-card":"fd-home-estimate"} aria-labelledby={id+"-title"} data-clarity-mask="true">
    <h2 id={id+"-title"} className={standalone?"sr-only":undefined}>{standalone?"Unternehmenswert berechnen":"Was ist Ihr Betrieb wert?"}</h2>
    {home && <p className="fd-estimate-intro">Der Rechner schätzt den Wert Ihres Betriebs anhand von Branche und Jahres-EBITDA.</p>}
    <form onSubmit={event=>{event.preventDefault();setEstimateShown(true);}}>
      <div className="fd-estimate-fields"><div><label htmlFor={id+"-sector"}>Branche</label>
      <select id={id+"-sector"} value={slug} required onChange={event=>{setConsent(false);setEstimateShown(false);setSlug(event.target.value);}}>
        <option value="">Bitte wählen</option>
        {BRANCHEN.map(b=><option key={b.slug} value={b.slug}>{b.calc}</option>)}
      </select></div>
      <div><label htmlFor={id+"-earnings"}>EBITDA pro Jahr (€)</label>
      <input id={id+"-earnings"} inputMode="numeric" autoComplete="off" placeholder="z. B. 120.000" required
        value={input} onChange={event=>{setEstimateShown(false);setConsent(false);setInput(event.target.value.trim());}} aria-invalid={estimateShown&&!valid}
        aria-describedby={id+"-hint"+(estimateShown&&!valid ? " "+id+"-error" : "")}/>
      </div></div>
      <details className="fd-estimate-help" id={id+"-hint"}>
        <summary>Was ist das EBITDA?</summary>
        <p>Das ist der Gewinn vor Zinsen, Steuern und Abschreibungen. Lassen Sie außergewöhnliche Einnahmen oder Kosten weg.</p>
      </details>
      {!(estimateShown && ready) && <button type="submit" className="fd-button">Wert berechnen <ArrowRight size={17} aria-hidden="true"/></button>}

    </form>
    <div className="fd-estimate-feedback" role="status" aria-atomic="true">
      {estimateShown && (ready ? <div className="fd-estimate-value">
        <p>Geschätzter Firmenwert</p>
        <strong>{euro(base*sector.m[0])} – {euro(base*sector.m[1])}</strong>
        <details className="fd-estimate-help"><summary>So entsteht die Spanne</summary><p>{euro(amount)} × {number.format(sector.m[0])} bis {number.format(sector.m[1])}. Modellannahmen ohne geprüfte Verkaufsdaten. Schulden, Barmittel und Immobilien sind nicht enthalten.</p></details>
      </div> : <p id={id+"-error"} className="fd-estimate-error">Bitte geben Sie einen positiven Betrag in ganzen Euro ein.</p>)}
    </div>
    {estimateShown && ready && <div className="fd-estimate-next">
      {category && <label className="fd-check">
        <input type="checkbox" checked={consent} onChange={event=>setConsent(event.target.checked)}/> Nur Branche „{category}“ übernehmen
      </label>}
      <Link className="fd-button" href="/sell" onNavigate={()=>prepareCategory(consent ? category : undefined)}>Inserat erstellen <ArrowRight size={17} aria-hidden="true"/></Link>
      {standalone && <small>Entwurf kostenlos · 87 € bei Einreichung · 0 % Provision</small>}
      <Link className="fd-text-link" href="/unternehmenswert/szenario">Genauer berechnen</Link>
    </div>}
  </section>;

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
                Inserat erstellen
              </Link>
              {!compact && <p className="mt-3">Entwurf kostenlos · 87 € bei Einreichung · keine Provision</p>}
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
