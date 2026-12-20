"use client";

import { useId,useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { monthlyPayment } from "@/lib/firmadeal-model";
import { money } from "@/lib/firmadeal-format";

const fields = [
  {name:"price",label:"Kaufpreis (€)",step:"1",max:1_000_000_000,min:0},
  {name:"expenses",label:"Nebenkosten & Investitionen (€)",step:"1",max:1_000_000_000,min:0},
  {name:"equity",label:"Eigenkapital (€)",step:"1",max:1_000_000_000,min:0},
  {name:"rate",label:"Beispielzins (% p. a.)",step:".1",max:100,min:0},
  {name:"term",label:"Laufzeit (Jahre)",step:"1",max:40,min:1},
] as const;
type Field = typeof fields[number]["name"];
const fmt = new Intl.NumberFormat("de-DE",{maximumFractionDigits:1});

export default function AcquisitionCalculator({initialPrice}: {initialPrice?:number}) {
  const id = useId();
  const [values,setValues] = useState<Record<Field,string>>({price:initialPrice ? String(initialPrice) : "300000",expenses:initialPrice ? "0" : "20000",equity:initialPrice ? "0" : "70000",rate:"6",term:"8"});
  const [edited,setEdited] = useState(Boolean(initialPrice));
  const total = Number(values.price)+Number(values.expenses);
  const equity = Math.max(0,Number(values.equity));
  const gap = Math.max(0,total-equity);
  const share = total ? (Math.min(equity,total)/total)*100 : 0;
  const valid = fields.every(({name,max,min})=>{
    const value = Number(values[name]);
    return values[name]!=="" && Number.isFinite(value) && value>=min && value<=max && (name!=="term" || Number.isInteger(value));
  });
  const monthly = valid ? monthlyPayment(gap,Number(values.rate),Number(values.term)*12) : null;

  return <div className="fd-acquisition" data-clarity-mask="true">
    <div className="fd-acquisition-inputs">
      <h3>Übernahme finanzieren</h3>
      <div className="fd-acquisition-fields">
        {fields.map(({name,label,step,max,min})=><label key={name} htmlFor={id+name}>{label}
          <input id={id+name} type="number" min={min} max={max} step={step} value={values[name]}
            onChange={(event)=>{setEdited(true);setValues(current=>({...current,[name]:event.target.value}));}}/>
        </label>)}
      </div>
      <Link href="/berater#finanzierungsbedarf" className="fd-text-link">Ausführliche Finanzierung berechnen <ArrowRight size={15}/></Link>
    </div>
    <div className="fd-acquisition-output">
      <p className="fd-acquisition-label">{edited?"Ihre Kalkulation":"Beispielrechnung"}</p>
      <div role="status" aria-atomic="true">
        {valid && monthly!==null ? <>
          <dl><div><dt>Offener Finanzierungsbedarf</dt><dd>{money(gap)}</dd></div>
            <div><dt>Geschätzte Monatsrate</dt><dd>{money(monthly)}</dd></div></dl>
          <div className="fd-acquisition-bar" aria-hidden="true"><span style={{width:`${share}%`}}/></div>
          <div className="fd-acquisition-key"><span>Eigenkapital · {fmt.format(share)} %</span><span>Kreditbedarf · {fmt.format(total?100-share:0)} %</span></div>
        </> : <p>Beträge prüfen und einen Zinssatz sowie eine Laufzeit angeben.</p>}
      </div>
      <p>Rechenbeispiel. Die Bank prüft Betrag, Zinssatz und Laufzeit.</p>
      <a className="fd-button" href="mailto:info@firmadeal.de?subject=Finanzierungsanfrage%20%C3%BCber%20Firmadeal">Finanzierung anfragen <ArrowRight size={16}/></a>
    </div>
  </div>;
}
