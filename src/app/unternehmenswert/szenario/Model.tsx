"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { money } from "@/lib/firmadeal-format";
import { median, normalizedEbitda, valuation } from "@/lib/firmadeal-model";

const adjustments = [
  ["expense","Einmalige Aufwendungen"],["income","Einmalige Erträge"],
  ["ownerPaid","Gebuchtes Inhabergehalt"],["ownerMarket","Marktgerechte Vergütung"],
  ["rentPaid","Gebuchte Miete"],["rentMarket","Marktgerechte Miete"],
] as const;

export default function Model() {
  const [count,setCount] = useState(1);
  const [model,setModel] = useState<{currency:string;years:number[];sustainable:number;result:ReturnType<typeof valuation>;reason:string;source:string;date:string} | null>(null);
  function calculate(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const number = (key:string) => Number(data.get(key) || "0");
    const nullable = (key:string) => data.get(key) ? number(key) : null;
    const years = Array.from({length:count},(_,i) => normalizedEbitda({
      ebitda:number(`ebitda-${i}`),expense:number(`expense-${i}`),income:number(`income-${i}`),
      ownerPaid:number(`ownerPaid-${i}`),ownerMarket:number(`ownerMarket-${i}`),rentPaid:number(`rentPaid-${i}`),rentMarket:number(`rentMarket-${i}`),
    }));
    const sustainable = nullable("override") ?? median(years) ?? 0;
    const result = valuation(sustainable,number("low"),number("high"),nullable("debt"),nullable("cash"),number("assets"));
    setModel({years,sustainable,result,currency:String(data.get("currency")),reason:String(data.get("reason") || ""),
      source:String(data.get("source") || ""),date:new Date().toLocaleDateString("de-DE")});
  }
  const format = (value:number) => money(value,model?.currency);
  return <div className="fd-two">
    <form className="fd-card fd-form fd-print-hide" onSubmit={calculate}>
      <div className="fd-field-row">
        <label>Währung<select name="currency"><option>EUR</option><option>CHF</option></select></label>
        <label>Abgeschlossene Geschäftsjahre<select value={count} onChange={(e) => setCount(Number(e.target.value))}><option>1</option><option>2</option><option>3</option></select></label>
      </div>
      {Array.from({length:count},(_,i) => <fieldset key={i}><legend>{i ? `${i}. Vorjahr` : "Letztes abgeschlossenes Geschäftsjahr"}</legend>
        <label>EBITDA<input name={`ebitda-${i}`} type="number" step="1" required/></label>
        <details><summary>EBITDA bereinigen</summary><p>Erfassen Sie nur bereits gebuchte Einmaleffekte. Tragen Sie für Gehalt und Miete jeweils den gebuchten und den passenden marktüblichen Wert ein.</p>
          <div className="fd-field-row">{adjustments.map(([key,label]) => <label key={key}>{label}<input name={`${key}-${i}`} type="number" min={0}/></label>)}</div></details>
      </fieldset>)}
      <label>Nachhaltiges EBITDA überschreiben <input type="number" name="override" placeholder="Standard: Median der bereinigten Jahre"/></label>
      <label>Begründung zur eigenen Annahme<input name="reason" maxLength={240}/></label>
      <div className="fd-field-row"><label>Unterer EBITDA-Multiplikator<input type="number" name="low" min={0.1} step={0.1} required/></label>
        <label>Oberer EBITDA-Multiplikator<input type="number" name="high" min={0.1} step={0.1} required/></label></div>
      <label>Quelle oder Kennzeichnung als eigene Annahme<input name="source" maxLength={240} placeholder="Eigene Annahme" required/></label>
      <div className="fd-field-row"><label>Verzinsliche Schulden<input type="number" min={0} name="debt"/></label><label>Überschüssige Liquidität<input type="number" min={0} name="cash"/></label></div>
      <label>Separat berücksichtigte, nicht betriebliche Vermögenswerte<input type="number" min={0} name="assets"/></label>
      <button className="fd-button">Szenario berechnen</button>
    </form>
    <section className="fd-card fd-form" aria-live="polite">
      <h2 className="fd-small-title">Orientierung, kein Gutachten</h2>
      {model ? <>
        <p>EBITDA-Szenario · Version 1 · {model.date}</p>
        <dl className="fd-facts"><div><dt>Bereinigte Jahre</dt><dd>{model.years.map(format).join(" · ")}</dd></div><div><dt>Nachhaltiges EBITDA</dt><dd>{format(model.sustainable)}</dd></div></dl>
        {model.years.length === 1 && <p>Das Szenario beruht auf einem einzigen Jahr. Prüfen Sie Schwankungen anhand weiterer Abschlüsse.</p>}
        {model.reason && <p>{model.reason}</p>}
        <p>Multiplikatoren: {model.source}</p>
        {model.result ? <>
          <dl className="fd-facts"><div><dt>Wert des Betriebs (EV)</dt><dd>{model.result.enterprise.map(format).join(" bis ")}</dd></div>
          <div><dt>Indikativer Wert für 100 % der Anteile</dt><dd>{model.result.equity ? model.result.equity.map(format).join(" bis ") : "Schulden oder Liquidität fehlen"}</dd></div></dl>
          <div className="fd-table-wrap"><table className="fd-table">
            <thead><tr><th>EBITDA</th>{model.result.multiples.map((multiple,index) => <th key={index}>{multiple.toLocaleString("de-DE")}×</th>)}</tr></thead>
            <tbody>{model.result.sensitivity.map((row,index) => <tr key={index}><th>{["−15 %","Basis","+15 %"][index]}</th>{row.map((value,i) => <td key={i}>{format(value)}</td>)}</tr>)}</tbody>
          </table></div>
          <p>Der Anteilswert setzt übliches Working Capital voraus. Steuern, Transaktionskosten und vertragliche Kaufpreisanpassungen bleiben offen. Prüfen Sie Kundenkonzentration, Abhängigkeit vom Inhaber und notwendige Investitionen.</p>
        </> : <p>Ein EBITDA-Multiplikator ist bei nicht positivem nachhaltigem EBITDA ungeeignet. Prüfen Sie eine alternative Bewertungsmethode oder die Reihenfolge der eingegebenen Multiplikatoren.</p>}
        <button type="button" className="fd-button fd-button-outline fd-print-hide" onClick={() => window.print()}>Drucken oder PDF speichern</button>
      </> : <p>Geben Sie Ihre Zahlen und ein eigenes Multiplikatorszenario ein. Die Berechnung läuft in Ihrem Browser.</p>}
      <Link href="/sell" className="fd-text-link fd-print-hide">Übergabe vorbereiten</Link>
    </section>
  </div>;
}
