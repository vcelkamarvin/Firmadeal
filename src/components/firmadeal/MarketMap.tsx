"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import GermanyMap,{ MapAttribution,mapNumber } from "./GermanyMap";
import RegionComparison from "./RegionComparison";
import { SaveSearch } from "./MarketActions";
import type { AtlasRegion } from "@/lib/firmadeal-atlas";

const layers = {
  transfers:{label:"Erwartete Übergaben",unit:"erwartete Übergaben"},
  archive:{label:"Frühere Inserate",unit:"frühere Inserate"},
  businesses:{label:"Aktuelle Angebote",unit:"aktive Angebote"},
} as const;

type MapState = {metric:keyof typeof layers;selected:string;compared:string};
type RawState = Record<keyof MapState,string>;
type RegionalListing = {id:string;title:string;region:string|null;archived?:boolean};

function mapState(value:RawState,rows:AtlasRegion[]):MapState {
  const match=(id:string)=>rows.some(row=>row.id===id);
  const selected=match(value.selected)?value.selected:"05";
  return {
    metric:Object.hasOwn(layers,value.metric)?value.metric as MapState["metric"]:"transfers",
    selected,
    compared:match(value.compared) && value.compared!==selected ? value.compared : "",
  };
}

export default function MarketMap({rows,initialState,listings}: {rows:AtlasRegion[];initialState:RawState;listings:RegionalListing[]}) {
  const [state,setState]=useState(()=>mapState(initialState,rows));
  const [inspected,setInspected]=useState<string|null>(null);
  useEffect(()=>{
    function restore() {
      const params=new URLSearchParams(location.search);
      setState(mapState({metric:params.get("karte")??"",selected:params.get("land")??"",compared:params.get("vergleich")??""},rows));
      setInspected(null);
    }
    window.addEventListener("popstate",restore);
    return ()=>window.removeEventListener("popstate",restore);
  },[rows]);

  const {metric,selected,compared}=state;
  const region=rows.find(row=>row.id===selected)??rows[0];
  const comparison=rows.find(row=>row.id===compared && row.id!==region.id);
  const preview=rows.find(row=>row.id===inspected)??region;
  const max=Math.max(1,...rows.map(row=>row[metric]??0));
  const layer=layers[metric];
  const related=listings.filter(item=>item.region===region.name && Boolean(item.archived)===(metric==="archive")).slice(0,3);

  function update(patch:Partial<MapState>) {
    const next={...state,...patch};
    if (next.metric===metric && next.selected===selected && next.compared===compared) return;
    setState(next);
    setInspected(null);
    const url=new URL(location.href);
    url.searchParams.set("karte",next.metric);
    url.searchParams.set("land",next.selected);
    if(next.compared) url.searchParams.set("vergleich",next.compared);
    else url.searchParams.delete("vergleich");
    url.hash="deutschlandkarte";
    window.history.pushState(null,"",url);
  }

  function select(id:string) {
    update({selected:id,compared:id===compared?selected:compared});
  }

  return <div className="fd-card fd-market-map fd-start-map">
    <div className="fd-map-controls">
      <div className="fd-map-layers" role="group" aria-label="Kartenebene">{Object.entries(layers).map(([key,{label}])=>
        <button key={key} type="button" aria-pressed={metric===key} onClick={()=>update({metric:key as MapState["metric"]})}>{label}</button>)}</div>
      <div className="fd-region-controls">
        <label>Bundesland<select value={region.id} onChange={(event)=>select(event.target.value)}>{rows.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
        <label>Vergleichen mit<select value={comparison?.id??""} onChange={(event)=>update({compared:event.target.value})}>
          <option value="">Kein Vergleich</option>
          {rows.filter(row=>row.id!==region.id).map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
      </div>
    </div>
    <div className="fd-start-map-grid">
      <div className="fd-start-map-image">
        <p className="fd-map-preview"><strong>{preview.name}</strong> · {preview[metric]==null?"Keine Daten":`${mapNumber(preview[metric])} ${layer.unit}`}</p>
        <GermanyMap rows={rows} selected={region.id} comparison={comparison?.id} onSelect={select} onInspect={setInspected} metric={metric}/>
        <div className="fd-market-map-legend"><span>Weniger</span><i/><i/><i/><i/><span>Mehr {layer.unit}</span></div>
        <MapAttribution/>
      </div>
      <div className="fd-start-map-data">
        <div className="fd-start-map-counts">
          {[region,...(comparison?[comparison]:[])].map((row,index)=>{
            const filters=new URLSearchParams({aktuell:"1",region:row.name});
            const href=`/listings?${filters}`;
            return <div className="fd-start-map-count" key={metric+row.id} data-selected={index===0}>
              <div><h3>{row.name}</h3><span>{row[metric]==null?"Keine Daten":`${mapNumber(row[metric])} ${layer.unit}`}</span></div>
              <div className="fd-count-track" aria-hidden="true"><div className={index?"fd-count-other":undefined}
                style={{width:`${(row[metric]??0)/max*100}%`}}/></div>
              {metric==="archive" ? <Link href={`/listings?region=${encodeURIComponent(row.name)}#fruehere-inserate`} className="fd-text-link">Frühere Inserate in {row.name} <ArrowRight size={15}/></Link>
                : row.businesses===0 ? <SaveSearch href={href} label={`Suche für ${row.name} speichern`}/>
                : <Link href={href} className="fd-text-link">Angebote in {row.name} <ArrowRight size={15}/></Link>}
            </div>;
          })}
        </div>
        {related.length>0&&<div className="fd-form fd-map-related">{related.map(item=><Link className="fd-text-link" href={`/listings/${item.id}`} key={item.id}>{item.title} <ArrowRight size={15}/></Link>)}</div>}
        <div className="fd-start-map-analysis">
          <h3>Unternehmensbestand und Nachfolge</h3>
          <RegionComparison rows={rows} primary={region} comparison={comparison??null}/>
          <p className="fd-map-credit"><a href="https://dserver.bundestag.de/btd/21/075/2107502.pdf">Unternehmensregister 2024</a> ·
            {" "}<a href="https://www.ifm-bonn.org/fileadmin/data/redaktion/publikationen/daten_und_fakten/dokumente/Daten-und-Fakten-37_2025.pdf">IfM-Schätzung 2026–2030</a></p>
        </div>
      </div>
    </div>
  </div>;
}
