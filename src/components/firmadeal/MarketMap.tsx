"use client";

import Link from "next/link";
import { useEffect,useState } from "react";
import { ArrowRight } from "lucide-react";
import GermanyMap,{ MapAttribution,mapNumber } from "./GermanyMap";
import RegionComparison from "./RegionComparison";
import type { AtlasRegion } from "@/lib/firmadeal-atlas";

export default function MarketMap({rows,initial}: {rows:AtlasRegion[];initial:string}) {
  const [selected,setSelected] = useState(initial);
  const [compared,setCompared] = useState(initial==="09" ? "05" : "09");
  const [metric,setMetric] = useState<"transfers"|"businesses">("transfers");
  const region = rows.find(row=>row.id===selected) ?? rows[4];
  const comparison = rows.find(row=>row.id===compared && row.id!==region.id) ?? null;
  useEffect(()=>setSelected(initial),[initial]);
  function select(id:string) {
    if(id===compared)setCompared(selected);
    setSelected(id);
  }

  return <aside id="deutschlandkarte" className="fd-card fd-market-map">
    <div className="fd-market-map-title"><h2>Deutschland im Vergleich</h2><Link href="/nachfolge-atlas">Atlas öffnen <ArrowRight size={14}/></Link></div>
    <div className="fd-region-controls">
      <label>Bundesland<select aria-label="Bundesland" value={region.id} onChange={(event)=>select(event.target.value)}>{rows.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
      <label>Vergleichen mit<select aria-label="Vergleichen mit" value={comparison?.id ?? ""} onChange={(event)=>setCompared(event.target.value)}>
        <option value="">Kein Vergleich</option>
        {rows.filter(row=>row.id!==region.id).map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
    </div>
    <div className="fd-market-graphic">
      <div className="fd-map-panel">
        <div className="fd-map-switch" aria-label="Kartenebene">
          <button type="button" aria-pressed={metric==="transfers"} onClick={()=>setMetric("transfers")}>Übergaben</button>
          <button type="button" aria-pressed={metric==="businesses"} onClick={()=>setMetric("businesses")}>Angebote</button>
        </div>
        <GermanyMap rows={rows} selected={region.id} comparison={comparison?.id} onSelect={select} metric={metric}/>
        <div className="fd-map-results" aria-live="polite">
          <p><strong>{mapNumber(region.businesses)}</strong> aktuelle Angebote in {region.name}</p>
          <Link className="fd-text-link" href={`/listings?region=${encodeURIComponent(region.name)}`}>Angebote ansehen <ArrowRight size={15}/></Link>
        </div>
      </div>
      <RegionComparison rows={rows} primary={region} comparison={comparison}/>
    </div>
    <div className="fd-map-sources"><MapAttribution/>
      <p className="fd-map-credit"><a href="https://dserver.bundestag.de/btd/21/075/2107502.pdf">Unternehmensregister 2024</a> ·
        {" "}<a href="https://www.ifm-bonn.org/fileadmin/data/redaktion/publikationen/daten_und_fakten/dokumente/Daten-und-Fakten-37_2025.pdf">IfM-Schätzung 2026–2030</a></p>
    </div>
  </aside>;
}
