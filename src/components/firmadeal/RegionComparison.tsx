"use client";

import { useEffect,useMemo,useRef,useState } from "react";
import type { AtlasRegion } from "@/lib/firmadeal-atlas";

const axes = [
  {key:"units",label:"Unternehmen",x:155,y:21,anchor:"middle"},
  {key:"transfers",label:"Übergaben",x:252,y:125,anchor:"middle"},
  {key:"rate",label:"Je 1.000",x:155,y:240,anchor:"middle"},
  {key:"microShare",label:"Kleinstbetriebe",x:56,y:125,anchor:"middle"},
] as const;
const centerX = 155;
const centerY = 130;
const radius = 89;
const germanNumber = new Intl.NumberFormat("de-DE",{maximumFractionDigits:1});

function position(axis:number, ratio:number) {
  const angle = axis*Math.PI/2 - Math.PI/2;
  return [centerX+Math.cos(angle)*radius*ratio,centerY+Math.sin(angle)*radius*ratio] as const;
}

function polygon(values:number[]) {
  return values.map((value,i)=>position(i,value).map(part=>part.toFixed(2)).join(",")).join(" ");
}

function useAnimatedValues(target:number[]) {
  const [values,setValues] = useState(target);
  const current = useRef(target);
  useEffect(()=>{
    const from = current.current;
    if (from.every((value,index)=>value===target[index])) return;
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      current.current=target;
      setValues(target);
      return;
    }
    const start=performance.now();
    let frame=0;
    function tick(now:number) {
      const elapsed=Math.min(1,(now-start)/330);
      const mix=1-(1-elapsed)**3;
      const next=target.map((value,index)=>from[index]+(value-from[index])*mix);
      current.current=next;
      setValues(next);
      if(elapsed<1)frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[target]);
  return values;
}

function normalized(region:AtlasRegion, maxima:number[]) {
  return axes.map(({key},index)=>(region[key] ?? 0)/maxima[index]);
}

export default function RegionComparison({rows,primary,comparison}: {rows:AtlasRegion[];primary:AtlasRegion;comparison:AtlasRegion|null}) {
  const maxima = useMemo(()=>axes.map(({key})=>key==="microShare"?100:Math.max(1,...rows.map(row=>row[key] ?? 0))),[rows]);
  const first = useMemo(()=>normalized(primary,maxima),[primary,maxima]);
  const second = useMemo(()=>normalized(comparison ?? primary,maxima),[comparison,primary,maxima]);
  const values = useAnimatedValues(first);
  const other = useAnimatedValues(second);
  return <section className="fd-region-compare" aria-label="Kennzahlen im Vergleich">
    <div className="fd-region-legend"><span><i/>{primary.name}</span>
      {comparison&&<span className="fd-region-legend-secondary"><i/>{comparison.name}</span>}</div>
    <svg className="fd-region-chart" viewBox="0 0 310 255" aria-hidden="true">
      {[.25,.5,.75,1].map(level=><polygon key={level} points={polygon(Array(4).fill(level))} className="fd-region-grid"/>)}
      {axes.map((axis,i)=>{
        const [endX,endY]=position(i,1);
        return <g key={axis.key}>
          <line x1={centerX} y1={centerY} x2={endX} y2={endY} className="fd-region-grid"/>
          <text x={axis.x} y={axis.y} textAnchor={axis.anchor}>{axis.label}</text>
        </g>;
      })}
      {comparison&&<polygon className="fd-region-area-secondary" points={polygon(other)}/>}
      <polygon className="fd-region-area-primary" points={polygon(values)}/>
      {values.map((value,i)=><circle key={i} cx={position(i,value)[0]} cy={position(i,value)[1]} r={3.5} className="fd-region-point"/>)}
    </svg>
    <table className="fd-region-values"><caption className="sr-only">Kennzahlen für {primary.name}{comparison ? ` und ${comparison.name}` : ""}</caption>
      <thead className="sr-only"><tr><th scope="col">Kennzahl</th><th scope="col">{primary.name}</th>{comparison&&<th scope="col">{comparison.name}</th>}</tr></thead>
      <tbody>{axes.map(({key,label})=>{
        const format=(row:AtlasRegion)=>row[key]===null ? "–" : germanNumber.format(row[key])+(key==="microShare"?" %":"");
        return <tr key={key}><th scope="row">{label}</th><td>{format(primary)}</td>{comparison&&<td>{format(comparison)}</td>}</tr>;
      })}</tbody>
    </table>
    <p className="fd-map-credit">Achsen relativ zum höchsten Länderwert. Anteil Kleinstbetriebe auf einer Skala bis 100 %.</p>
  </section>;
}
