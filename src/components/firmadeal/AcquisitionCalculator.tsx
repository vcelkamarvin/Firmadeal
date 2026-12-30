"use client";

import { useEffect,useId,useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { monthlyPayment } from "@/lib/firmadeal-model";
import { money } from "@/lib/firmadeal-format";

const fields = [
  {name:"price",label:"Kaufpreis (€)",step:"1",max:1_000_000_000,min:0},
  {name:"expenses",label:"Nebenkosten & Investitionen (€)",step:"1",max:1_000_000_000,min:0},
  {name:"equity",label:"Eigenkapital (€)",step:"1",max:1_000_000_000,min:0},
  {name:"rate",label:"Zinssatz (% p. a.)",step:".1",max:100,min:0},
  {name:"term",label:"Laufzeit (Jahre)",step:"1",max:40,min:1},
] as const;
type Field = typeof fields[number]["name"];
const fmt = new Intl.NumberFormat("de-DE",{maximumFractionDigits:1});

export default function AcquisitionCalculator({initialPrice,currency="EUR",listing=false,isLease=false}: {
  initialPrice?:number;currency?:"EUR"|"CHF";listing?:boolean;isLease?:boolean;
}) {
  const id = useId();
  const [ready,setReady] = useState(false);
  useEffect(()=>{setReady(true);},[]);
  const [values,setValues] = useState<Record<Field,string>>({
    price:initialPrice ? String(initialPrice) : listing ? "" : "300000",
    expenses:listing || initialPrice ? "0" : "20000",
    equity:listing || initialPrice ? "0" : "70000",rate:"6",term:"8",
  });
  const [edited,setEdited] = useState(Boolean(initialPrice));
  const total = Number(values.price)+Number(values.expenses);
  const unit = currency==="CHF" ? "CHF" : "€";
  const priceLabel = isLease ? "Startkapital & Kaution" : initialPrice ? "Kaufpreis" : "Ihr Preisvorschlag";
  const equity = Math.max(0,Number(values.equity));
  const gap = Math.max(0,total-equity);
  const share = total ? (Math.min(equity,total)/total)*100 : 0;
  const valid = fields.every(({name,max,min})=>{
    const value = Number(values[name]);
    return values[name]!=="" && Number.isFinite(value) && value>=min && value<=max && (name!=="term" || Number.isInteger(value));
  });
  const monthly = valid ? monthlyPayment(gap,Number(values.rate),Number(values.term)*12) : null;

  function prepareRequest(event:React.MouseEvent<HTMLAnchorElement>) {
    // Keep financial inputs out of the DOM link until the visitor opens their email app.
    if (!listing || !valid || monthly === null || !gap) return;
    const body = [
      "Guten Tag,",
      "ich möchte die Finanzierung für dieses Inserat besprechen.",
      location.origin + location.pathname,
      "",
      priceLabel + " · " + money(Number(values.price),currency),
      "Nebenkosten und Investitionen · " + money(Number(values.expenses),currency),
      "Eigenkapital · " + money(equity,currency),
      "Kreditbedarf · " + money(gap,currency),
      "Rechenbeispiel · " + fmt.format(Number(values.rate)) + " % p. a., " + Number(values.term)*12 + " Monate, " + money(monthly,currency) + " pro Monat",
    ].join("\r\n");
    event.preventDefault();
    window.location.href = event.currentTarget.href + "&body=" + encodeURIComponent(body);
  }

  return <div className="fd-acquisition" data-clarity-mask="true">
    <div className="fd-acquisition-inputs">
      {!listing && <h3>Übernahme finanzieren</h3>}
      <div className="fd-acquisition-fields">
        {fields.map(({name,label,step,max,min})=><label key={name} htmlFor={id+name}>
          {name==="price" && listing ? priceLabel+" ("+unit+")" : label.replace("€",unit)}
          <input id={id+name} disabled={!ready} type="number" min={min} max={max} step={step} value={values[name]}
            onChange={(event)=>{setEdited(true);setValues(current=>({...current,[name]:event.target.value}));}}/>
        </label>)}
      </div>
      {!listing && <Link href="/berater#finanzierungsbedarf" className="fd-text-link">Ausführliche Finanzierung berechnen <ArrowRight size={15}/></Link>}
    </div>
    <div className="fd-acquisition-output">
      <p className="fd-acquisition-label">{listing?"Finanzierungsbeispiel":edited?"Ihre Kalkulation":"Finanzierung im Überblick"}</p>
      <div role="status" aria-atomic="true">
        {valid && monthly!==null ? <>
          <dl><div><dt>Kreditbedarf</dt><dd>{money(gap,currency)}</dd></div>
            <div><dt>Geschätzte Monatsrate</dt><dd>{money(monthly,currency)}</dd></div></dl>
          <div className="fd-acquisition-bar" aria-hidden="true"><span style={{width:`${share}%`}}/></div>
          <div className="fd-acquisition-key"><span>Eigenkapital · {fmt.format(share)} %</span><span>Kreditbedarf · {fmt.format(total?100-share:0)} %</span></div>
        </> : <p>{listing && !values.price ? (isLease ? "Startkapital eingeben, um die Rate zu sehen." : "Preis eingeben, um die Rate zu sehen.") : "Beträge, Zinssatz und Laufzeit prüfen."}</p>}
      </div>
      <p>{listing ? "Zins und Laufzeit sind frei wählbare Annahmen." : "Die Bank prüft Betrag, Zinssatz und Laufzeit."}</p>
      <a className="fd-button" onClick={prepareRequest} href="mailto:info@firmadeal.de?subject=Finanzierungsanfrage%20%C3%BCber%20Firmadeal">
        {listing && valid && monthly !== null && gap>0 ? "Berechnung in E-Mail übernehmen" : "Finanzierung anfragen"} <ArrowRight size={16}/>
      </a>
    </div>
  </div>;
}
