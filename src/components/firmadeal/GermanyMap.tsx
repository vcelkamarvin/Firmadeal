"use client";

import type { AtlasRegion } from "@/lib/firmadeal-atlas";

export const mapColors = ["#e7e7e7","#c8c8c8","#919191","#555555","#161616"];
export const mapNumber = (value:number|null|undefined) => value == null ? "–" : value.toLocaleString("de-DE");
const cities = [{id:"02",x:224,y:110,code:"HH"},{id:"04",x:170,y:137,code:"HB"},{id:"11",x:381,y:170,code:"BE"}];

export function MapAttribution() {
  return <p className="fd-map-credit">© <a href="https://www.bkg.bund.de">BKG</a> (2026) · <a href="https://www.govdata.de/dl-de/by-2-0">dl-de/by-2-0</a><span> · </span>
    <a href="https://sgx.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_vg_nuts.pdf">Datenquellen</a></p>;
}

export default function GermanyMap({rows,selected,onSelect,metric,comparison,onInspect}: {
  rows:AtlasRegion[]; selected:string; comparison?:string; onSelect:(id:string)=>void; onInspect?:(id:string|null)=>void; metric:keyof Pick<AtlasRegion,"transfers"|"rate"|"units"|"businesses"|"archive"|"successors">;
}) {
  const maximum = Math.max(1,...rows.map(row=>row[metric] ?? 0));
  return <svg className="fd-germany-shapes" viewBox="0 0 450 530" aria-label="Interaktive Karte der 16 Bundesländer">
    {rows.map(row=>{
      const active = row.id === selected;
      const compared = row.id === comparison;
      const value = row[metric] ?? null;
      const color = value === null ? "#dddddd" : value === 0 ? "#f6f6f6" : mapColors[Math.min(4,Math.floor(value/maximum*5))];
      return <path key={row.id} className={active ? "fd-map-current" : undefined} d={row.path} fill={color} fillRule="evenodd" stroke={active ? "#171717" : compared ? "#575757" : "#a7a7a7"}
        strokeWidth={active ? 2.8 : compared ? 2.6 : 1.05} strokeDasharray={compared ? "5 3" : undefined} opacity={active || compared ? 1 : .86} role="button" tabIndex={0} aria-pressed={active}
        aria-label={`${row.name}: ${mapNumber(value)}`} onPointerEnter={()=>onInspect?.(row.id)} onPointerLeave={()=>onInspect?.(null)}
        onFocus={()=>onInspect?.(row.id)} onBlur={()=>onInspect?.(null)} onClick={()=>onSelect(row.id)} onKeyDown={(event)=>{
          if(event.key==="Enter" || event.key===" "){event.preventDefault();onSelect(row.id);}
        }}>
        <title>{`${row.name}: ${mapNumber(value)}`}</title>
      </path>;
    })}
    {cities.map(({id,x,y,code})=><g key={id} aria-hidden="true" onPointerEnter={()=>onInspect?.(id)} onPointerLeave={()=>onInspect?.(null)} onClick={()=>onSelect(id)}>
      <circle cx={x} cy={y} r={13} fill={id===selected ? "#171717" : "#525252"} stroke="#fff"/>
      <text x={x} y={y+4} textAnchor="middle" fill="#fff" fontSize="10">{code}</text>
    </g>)}
  </svg>;
}
