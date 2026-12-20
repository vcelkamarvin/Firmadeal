"use client";

import { useState } from "react";
import { money } from "@/lib/firmadeal-format";

const scenarios = [{price:87,orders:230},{price:149,orders:0},{price:299,orders:0}];

export default function RevenueModel() {
  const [lines,setLines] = useState(scenarios);
  const [vat,setVat] = useState("");
  const [refunds,setRefunds] = useState("");
  const [unitCost,setUnitCost] = useState("");
  const [fixed,setFixed] = useState("");
  const [conversion,setConversion] = useState("2");
  const orderCount = lines.reduce((acc,row)=>acc+row.orders,0);
  const cash = lines.reduce((acc,row)=>acc+row.orders*row.price,0);
  const net = vat !== "" && refunds !== "" ? Math.max(0,cash-Number(refunds))/(1+Number(vat)/100) : null;
  const contribution = net !== null && unitCost !== "" ? net-Number(unitCost)*orderCount : null;
  const profit = contribution !== null && fixed !== "" ? contribution-Number(fixed) : null;
  const unitContribution = orderCount && contribution !== null ? contribution/orderCount : null;
  function show(value:number|null) {return value===null?"Angaben fehlen":money(value);}
  return <section className="fd-card fd-form" aria-label="Umsatzmodell">
    <h2 className="fd-small-title">Monatliches Szenario</h2>
    <div className="fd-three">{lines.map((row,i)=><fieldset key={row.price}>
      <legend>{money(row.price)} je Bestellung</legend><label>Bestellungen<input type="number" min={0} value={row.orders}
        onChange={(e)=>setLines(lines.map((item,k)=>k===i?{...item,orders:Math.max(0,Number(e.target.value))}:item))}/></label>
    </fieldset>)}</div>
    <div className="fd-field-row">
      <label>Enthaltener Steuersatz im Modell (%)<input type="number" min={0} max={100} value={vat} onChange={(e)=>setVat(e.target.value)}/></label>
      <label>Rabatte und Erstattungen im Modell (€)<input type="number" min={0} value={refunds} onChange={(e)=>setRefunds(e.target.value)}/></label>
      <label>Direkte Kosten je Bestellung (€)<input type="number" min={0} value={unitCost} onChange={(e)=>setUnitCost(e.target.value)}/></label>
      <label>Monatliche Fixkosten (€)<input type="number" min={0} value={fixed} onChange={(e)=>setFixed(e.target.value)}/></label>
      <label>Anteil der Besucher mit bezahlter Bestellung (%)<input type="number" min={0} max={100} step={.1} value={conversion} onChange={(e)=>setConversion(e.target.value)}/></label>
    </div>
    <dl className="fd-facts" aria-live="polite">
      <div><dt>Bestellungen</dt><dd>{orderCount.toLocaleString("de-DE")}</dd></div>
      <div><dt>Bruttowert der Bestellungen</dt><dd>{show(cash)}</dd></div>
      <div><dt>Nettoumsatz im Modell</dt><dd>{show(net)}</dd></div>
      <div><dt>Deckungsbeitrag</dt><dd>{show(contribution)}</dd></div>
      <div><dt>Betriebsergebnis</dt><dd>{show(profit)}</dd></div>
    </dl>
    <p>Benötigte Besuche von Inhabern: {Number(conversion)>0 ? Math.ceil(orderCount/(Number(conversion)/100)).toLocaleString("de-DE") : "Keine positive Konversion angegeben"}</p>
    <p>Bestellungen für 20.000 € Betriebsergebnis: {fixed !== "" && unitContribution !== null && unitContribution>0
      ? Math.ceil((20000+Number(fixed))/unitContribution).toLocaleString("de-DE") : "Positive Marge und Fixkosten erforderlich"}</p>
  </section>;
}
