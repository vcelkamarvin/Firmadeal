"use client";

import { useState, type FormEvent } from "react";
import { commission,monthlyPayment } from "@/lib/firmadeal-model";
import { money } from "@/lib/firmadeal-format";

export function Commission() {
  const [fees,setFees] = useState<number[]|null>(null);
  function calculate(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const n = (name:string) => Number(fields.get(name) || "0");
    setFees(["A","B"].map(key => commission(n("price"),n("percent"+key),n("floor"+key),n("fixed"+key),n("vat"+key))));
  }
  return <form className="fd-card fd-form" onSubmit={calculate}><h2 className="fd-small-title">Zwei Honorare vergleichen</h2>
    <label>Vereinbarter Kaufpreis (€)<input name="price" type="number" min={0} required/></label>
    <div className="fd-field-row">{["A","B"].map(key => <fieldset key={key}><legend>Angebot {key}</legend>
      <label>Erfolgshonorar (%)<input type="number" name={`percent${key}`} min={0} max={100} step={.01}/></label>
      <label>Mindesthonorar (€)<input type="number" name={`floor${key}`} min={0}/></label>
      <label>Zusätzliches Festhonorar (€)<input type="number" name={`fixed${key}`} min={0}/></label>
      <label>Umsatzsteuer im Angebot (%)<input type="number" name={`vat${key}`} min={0} max={100} step={.01}/></label>
    </fieldset>)}</div>
    <button className="fd-button">Honorare berechnen</button>
    {fees && <p role="status">Angebot A: {money(fees[0])} · Angebot B: {money(fees[1])} · Differenz: {money(Math.abs(fees[0]-fees[1]))}</p>}
    <p>Die Rechnung berücksichtigt den höheren Betrag aus Mindest- und Erfolgshonorar plus Festhonorar. Tragen Sie die Werte aus Ihren Angeboten ein.</p>
  </form>;
}

export function Funding() {
  const [result,setResult] = useState<{need:number;base:number|null;stress:number|null}|null>(null);
  function calculate(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const n = (name:string) => Number(fields.get(name) || "0");
    const need = n("price")+n("expenses")+n("investment")+n("buffer")-n("cash")-n("confirmed");
    setResult({need,base:monthlyPayment(Math.max(0,need),n("rate"),n("months")),stress:monthlyPayment(Math.max(0,need),n("rate")+2,n("months"))});
  }
  return <form className="fd-card fd-form" id="finanzierungsbedarf" onSubmit={calculate}><h2 className="fd-small-title">Finanzierungsbedarf berechnen</h2>
    <div className="fd-field-row">{Object.entries({price:"Kaufpreis",expenses:"Nebenkosten",investment:"Nötige Investitionen",buffer:"Betriebliche Reserve",cash:"Eigenmittel",confirmed:"Bereits zugesagte Finanzierung"}).map(([name,label]) => <label key={name}>{label} (€)<input name={name} type="number" min={0} required={name === "price"}/></label>)}</div>
    <div className="fd-field-row"><label>Jahreszins (%)<input name="rate" type="number" min={0} step={.01} max={100} required/></label><label>Laufzeit in Monaten<input name="months" type="number" min={1} max={480} required/></label></div>
    <button className="fd-button">Finanzierungsszenario berechnen</button>
    {result && <p role="status">Offener Bedarf: {money(Math.max(0,result.need))}. Monatliche Rate: {money(result.base ?? 0)}. Bei zwei Prozentpunkten mehr Zins: {money(result.stress ?? 0)}.</p>}
  </form>;
}
