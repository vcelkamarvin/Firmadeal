"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import GermanyMap,{ MapAttribution,mapNumber } from "./GermanyMap";
import RegionComparison from "./RegionComparison";
import type { AtlasRegion } from "@/lib/firmadeal-atlas";

const layers = {
  transfers:{label:"Erwartete Übergaben",unit:"Übergaben",href:"/listings/archiv?region="},
  archive:{label:"Frühere Inserate",unit:"frühere Inserate",href:"/listings/archiv?region="},
  businesses:{label:"Aktuelle Angebote",unit:"aktive Angebote",href:"/listings?aktuell=1&region="},
} as const;

export default function MarketMap({rows}: {rows:AtlasRegion[]}) {
  const [metric,setMetric] = useState<keyof typeof layers>("transfers");
  const [selected,setSelected] = useState("05");
  const [compared,setCompared] = useState("09");
  const region = rows.find(row=>row.id===selected) ?? rows[4];
  const comparison = rows.find(row=>row.id===compared && row.id!==region.id) ?? null;
  const max = Math.max(1,...rows.map(row=>row[metric] ?? 0));
  const layer = layers[metric];

  function select(id:string) {
    if(id===compared)setCompared(selected);
    setSelected(id);
  }

  return <div className="fd-card fd-market-map fd-start-map">
    <div className="fd-map-controls">
      <div className="fd-map-layers" aria-label="Kartenebene">{Object.entries(layers).map(([key,{label}])=>
        <button key={key} type="button" aria-pressed={metric===key} onClick={()=>setMetric(key as keyof typeof layers)}>{label}</button>)}</div>
      <div className="fd-region-controls">
        <label>Bundesland<select aria-label="Bundesland" value={region.id} onChange={(event)=>select(event.target.value)}>{rows.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
        <label>Vergleichen mit<select aria-label="Vergleichen mit" value={comparison?.id ?? ""} onChange={(event)=>setCompared(event.target.value)}>
          <option value="">Kein Vergleich</option>
          {rows.filter(row=>row.id!==region.id).map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
      </div>
    </div>
    <div className="fd-start-map-grid">
      <div className="fd-start-map-image">
        <GermanyMap rows={rows} selected={region.id} comparison={comparison?.id} onSelect={select} metric={metric}/>
        <div className="fd-market-map-legend"><span>Weniger</span><i/><i/><i/><i/><span>Mehr</span></div>
        <MapAttribution/>
      </div>
      <div className="fd-start-map-data">
        <div className="fd-start-map-counts" aria-live="polite">
          {[region,...(comparison ? [comparison] : [])].map((row,index)=><div className="fd-start-map-count" key={metric+row.id}>
            <div><h3>{row.name}</h3><span>{row[metric]==null ? "Keine Daten" : `${mapNumber(row[metric])} ${layer.unit}`}</span></div>
            <div className="fd-count-track" aria-hidden="true"><div className={index?"fd-count-other":undefined}
              style={{width:`${(row[metric] ?? 0)/max*100}%`}}/></div>
            <Link href={`${layer.href}${encodeURIComponent(row.name)}`} className="fd-text-link">{metric==="businesses"?"Aktuelle Angebote": "Frühere Inserate"} <ArrowRight size={15}/></Link>
          </div>)}
        </div>
        <div className="fd-start-map-analysis">
          <h3>Unternehmensbestand und Nachfolge</h3>
          <RegionComparison rows={rows} primary={region} comparison={comparison}/>
          <p className="fd-map-credit"><a href="https://dserver.bundestag.de/btd/21/075/2107502.pdf">Unternehmensregister 2024</a> ·
            {" "}<a href="https://www.ifm-bonn.org/fileadmin/data/redaktion/publikationen/daten_und_fakten/dokumente/Daten-und-Fakten-37_2025.pdf">IfM-Schätzung 2026–2030</a></p>
        </div>
      </div>
    </div>
  </div>;
}
