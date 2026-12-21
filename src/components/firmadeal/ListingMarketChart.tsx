"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";

type MarketChart = {
  id:string;
  label:string;
  geography:string;
  unit:string;
  format:"count"|"percent";
  points:{label:string;value:number}[];
  source:string;
  sourceUrl:string;
  context:string;
  notes?:string;
};

export function ListingMarketChart({chart}: {chart:MarketChart}) {
  const [picked,setPicked] = useState(chart.points.length-1);
  const number = new Intl.NumberFormat("de-DE",{maximumFractionDigits:2});
  const format = (value:number) => number.format(value)+(chart.format==="percent"?" %":"");
  const values = chart.points.filter(({value})=>Number.isFinite(value)&&value>=0);
  if (!values.length) return null;
  const max = Math.max(...values.map(({value})=>value),1);
  const selected = Math.min(picked,values.length-1);
  return <figure className="fd-listing-chart">
    <figcaption>
      <h3>{chart.label}</h3>
      <p>{chart.geography} · {chart.unit}</p>
    </figcaption>
    <div className="fd-listing-chart-bars" style={{gridTemplateColumns:`repeat(${values.length}, minmax(0,1fr))`}}>
      {values.map(({label,value},index)=><button key={label} type="button" aria-pressed={index===selected}
        aria-label={`${label}: ${format(value)}`} onFocus={()=>setPicked(index)} onClick={()=>setPicked(index)}>
        <span className="fd-listing-chart-value">{format(value)}</span>
        <span className="fd-listing-chart-track" aria-hidden="true"><span style={{height:`${(value/max)*100}%`}}/></span>
        <span className="fd-listing-chart-year">{label}</span>
      </button>)}
    </div>
    <p>{chart.context}</p>
    {chart.notes&&<p className="fd-listing-muted">{chart.notes}</p>}
    <details>
      <summary>Werte und Quelle</summary>
      <table>
        <thead><tr><th scope="col">Zeitraum oder Gebiet</th><th scope="col">{chart.unit}</th></tr></thead>
        <tbody>{values.map(({label,value})=><tr key={label}><th scope="row">{label}</th><td>{format(value)}</td></tr>)}</tbody>
      </table>
    </details>
    <a className="fd-listing-source" href={chart.sourceUrl} target="_blank" rel="noreferrer">{chart.source} <ArrowUpRight size={14}/></a>
  </figure>;
}
