"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import GermanyMap,{ MapAttribution,mapNumber } from "./GermanyMap";
import RegionComparison from "./RegionComparison";
import type { AtlasRegion } from "@/lib/firmadeal-atlas";

export default function MarketMap({rows}: {rows:AtlasRegion[]}) {
  const maxOffers = Math.max(0,...rows.map(({businesses})=>businesses ?? 0));
  const leading = maxOffers ? rows.find(({businesses})=>businesses===maxOffers) : undefined;
  const [selected,setSelected] = useState(leading?.id ?? "05");
  const [compared,setCompared] = useState(selected==="09" ? "05" : "09");
  const [showAnalysis,setShowAnalysis] = useState(false);
  const region = rows.find(row=>row.id===selected) ?? rows[4];
  const comparison = rows.find(row=>row.id===compared && row.id!==region.id) ?? null;

  function select(id:string) {
    if(id===compared)setCompared(selected);
    setSelected(id);
  }

  return <div className="fd-card fd-market-map fd-start-map">
    <div className="fd-start-map-grid">
      <div className="fd-start-map-image">
        <GermanyMap rows={rows} selected={region.id} comparison={comparison?.id} onSelect={select} metric="businesses"/>
        <div className="fd-market-map-legend"><span>0 Angebote</span><i/><i/><i/><i/><span>Mehr Angebote</span></div>
        <MapAttribution/>
      </div>
      <div className="fd-start-map-data">
        <div className="fd-region-controls">
          <label>Bundesland<select aria-label="Bundesland" value={region.id} onChange={(event)=>select(event.target.value)}>{rows.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
          <label>Vergleichen mit<select aria-label="Vergleichen mit" value={comparison?.id ?? ""} onChange={(event)=>setCompared(event.target.value)}>
            <option value="">Kein Vergleich</option>
            {rows.filter(row=>row.id!==region.id).map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
        </div>
        <div className="fd-start-map-counts" aria-live="polite">
          {[region,...(comparison ? [comparison] : [])].map((row,index)=><div className="fd-start-map-count" key={row.id}>
            <div><h3>{row.name}</h3><span>{row.businesses===null ? "Keine Daten" : `${mapNumber(row.businesses)} ${row.businesses===1 ? "Angebot" : "Angebote"}`}</span></div>
            <div className="fd-count-track" aria-hidden="true"><div className={index?"fd-count-other":undefined}
              style={{width:`${(row.businesses ?? 0)/Math.max(maxOffers,1)*100}%`}}/></div>
            <Link href={`/listings?region=${encodeURIComponent(row.name)}`} className="fd-text-link">Angebote in {row.name} <ArrowRight size={15}/></Link>
          </div>)}
        </div>
        <Link className="fd-text-link" href="/nachfolge-atlas">Alle 16 Bundesländer vergleichen <ArrowRight size={15}/></Link>
      </div>
    </div>
    <details className="fd-start-map-analysis" onToggle={(event)=>setShowAnalysis(event.currentTarget.open)}>
      <summary>Unternehmensbestand und erwartete Übergaben</summary>
      {showAnalysis && <>
        <RegionComparison rows={rows} primary={region} comparison={comparison}/>
        <p className="fd-map-credit"><a href="https://dserver.bundestag.de/btd/21/075/2107502.pdf">Unternehmensregister 2024</a> ·
          {" "}<a href="https://www.ifm-bonn.org/fileadmin/data/redaktion/publikationen/daten_und_fakten/dokumente/Daten-und-Fakten-37_2025.pdf">IfM-Schätzung 2026–2030</a></p>
      </>}
    </details>
  </div>;
}
