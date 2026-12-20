"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import GermanyMap, { MapAttribution, mapColors } from "./GermanyMap";
import type { AtlasRegion } from "@/lib/firmadeal-atlas";

type Metric = "transfers" | "rate" | "units" | "businesses" | "successors";
const metrics: Record<Metric,string> = {transfers:"Erwartete Übergaben",rate:"Übergaben je 1.000 Unternehmen",units:"Unternehmensbestand",businesses:"Angebote auf Firmadeal",successors:"Aktive Kaufgesuche"};
const fmt = new Intl.NumberFormat("de-DE");
const display = (value: number | null | undefined) => value === undefined || value === null ? "Keine Daten" : fmt.format(value);

export default function Atlas({rows,initial}: {rows:AtlasRegion[];initial:string}) {
  const [selected, setSelected] = useState(initial);
  const [metric,setMetric] = useState<Metric>("transfers");
  const [sorting,setSorting] = useState(false);
  const [compare,setCompare] = useState<string[]>([]);
  const region = rows.find((row) => row.id === selected) ?? rows[4];
  const ordered = sorting ? [...rows].sort((a,b) => (b[metric] ?? -1) - (a[metric] ?? -1)) : rows;
  const sourceIfm = metric === "transfers" || metric === "rate";
  useEffect(() => {
    const back = () => setSelected(new URL(window.location.href).searchParams.get("land") ?? "05");
    window.addEventListener("popstate",back);
    return () => window.removeEventListener("popstate",back);
  },[]);
  const setRegion = (id:string) => {
    setSelected(id);
    const url = new URL(location.href);
    url.searchParams.set("land", id);
    window.history.pushState(null,"",url);
  };
  return <>
    <div className="fd-atlas-tabs" aria-label="Kartenebenen">
      {(Object.keys(metrics) as Metric[]).map((key) => <button key={key} className={`fd-button ${metric === key ? "" : "fd-button-outline"}`}
        aria-pressed={metric === key} onClick={() => setMetric(key)}>{metrics[key]}</button>)}
    </div>
    <div className="fd-atlas-layout">
      <section className="fd-card fd-map">
        <h2 className="fd-small-title">{metrics[metric]}</h2>
        <GermanyMap rows={rows} selected={selected} onSelect={setRegion} metric={metric}/>
        <div className="fd-map-legend"><span>Weniger</span>{mapColors.map((fill) => <i key={fill} style={{background:fill}}/>)}<span>Mehr</span><span className="fd-map-null">Keine Daten</span></div>
        <MapAttribution/>
      </section>
      <aside className="fd-card fd-form">
        <label>Bundesland<select value={region.id} onChange={(e) => setRegion(e.target.value)}>{rows.map((row) => <option value={row.id} key={row.id}>{row.name}</option>)}</select></label>
        <div aria-live="polite"><p className="fd-kicker">{region.name}</p><h2>{display(region[metric])}</h2><p>{metrics[metric]}{sourceIfm ? " · 2026–2030" : metric === "units" ? " · 2024" : ""}</p></div>
        {sourceIfm && <p>Schätzung des IfM Bonn für die Übergabe von Familienunternehmen über fünf Jahre. Deutschlandweit rund 186.000 Übergaben.</p>}
        {metric === "units" && <p>Rechtliche Einheiten mit Umsatzsteuervoranmeldung oder Beschäftigten und Sitz in Deutschland. Berichtsjahr 2024. <a className="fd-text-link" href="https://dserver.bundestag.de/btd/21/075/2107502.pdf">Unternehmensregister, Bundestagsdrucksache 21/7502</a></p>}
        {metric === "businesses" && <p>{region.median ? `Median der Angebotspreise: ${fmt.format(region.median)} € (${region.priced} Preise).` : "Für einen Median sind mindestens zehn vergleichbare öffentlich bepreiste Angebote nötig."}</p>}
        {metric === "successors" && <p>Bestätigte öffentliche Kaufgesuche für dieses Land. Deutschlandweite Suchen sind in diesem Wert nicht enthalten.</p>}
        <div className="fd-article-links">
          <Link href={`/listings?region=${encodeURIComponent(region.name)}`}>Betriebe ansehen</Link>
          <Link href={`/kaufgesuche?region=${encodeURIComponent(region.name)}`}>Nachfolger finden</Link>
          <Link href={`/berater?region=${encodeURIComponent(region.name)}`}>Beratung vor Ort</Link>
        </div>
      </aside>
    </div>
    <section className="fd-card fd-table-wrap"><div className="fd-result-head"><h2 className="fd-small-title">Bundesländer vergleichen</h2>
      <button className="fd-button fd-button-outline" aria-pressed={sorting} onClick={() => setSorting(!sorting)}>{sorting ? "Amtliche Reihenfolge" : "Nach Wert sortieren"}</button></div>
      {!!compare.length && <p role="status">{rows.filter(row => compare.includes(row.id)).map(row => `${row.name}: ${display(row[metric])}`).join(" · ")}</p>}
      <table className="fd-table"><thead><tr><th>Bundesland</th><th>{metrics[metric]}</th><th>Vergleichen</th></tr></thead><tbody>
        {ordered.map((row) => <tr key={row.id}><th><button className="fd-text-link" onClick={() => setRegion(row.id)} aria-pressed={row.id === region.id}>{row.name}</button></th>
          <td>{display(row[metric])}</td><td><input aria-label={`${row.name} vergleichen`} type="checkbox" checked={compare.includes(row.id)}
          disabled={compare.length >= 3 && !compare.includes(row.id)} onChange={(e) => setCompare(e.target.checked ? [...compare,row.id] : compare.filter(id => id !== row.id))}/></td></tr>)}
      </tbody></table>
    </section>
  </>;
}
