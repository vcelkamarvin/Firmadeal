import type { Metadata } from "next";
import Atlas from "@/components/firmadeal/Atlas";
import { getAtlasRegions } from "@/lib/firmadeal-atlas";

export const dynamic = "force-dynamic";
export const metadata:Metadata = {
  title:"Nachfolge-Atlas Deutschland · Alle 16 Bundesländer",
  description:"Nachfolge in Deutschland nach Bundesland. IfM-Schätzung für 2026 bis 2030, Kartenvergleich und öffentliche Kaufgesuche.",
  alternates:{canonical:"/nachfolge-atlas"},
};

export default async function Page({searchParams}: {searchParams:Promise<{land?:string}>}) {
  const {land} = await searchParams;
  const list = await getAtlasRegions();
  return <div className="fd-page">
    <header className="fd-wrap fd-page-head"><p className="fd-kicker">Nachfolge-Atlas Deutschland</p>
      <h1>Wo stehen die meisten Betriebe vor der Übergabe?</h1>
      <p>Vergleichen Sie alle 16 Bundesländer nach IfM-Schätzung und den öffentlichen Angeboten und Kaufgesuchen auf Firmadeal.</p></header>
    <div className="fd-wrap"><Atlas rows={list} initial={typeof land === "string" ? land : "05"}/>
      <section className="fd-card fd-prose"><h2>Absolute Zahl und relative Häufigkeit</h2>
        <p>In Nordrhein-Westfalen stehen laut IfM schätzungsweise 38.300 Übergaben an, in Niedersachsen 19.000. Bezogen auf 1.000 Unternehmen liegt Niedersachsen mit 61 vor Nordrhein-Westfalen mit 53. Die Kennzahlen beantworten unterschiedliche Fragen zur regionalen Nachfolge.</p>
        <a className="fd-text-link" href="https://www.ifm-bonn.org/fileadmin/data/redaktion/publikationen/daten_und_fakten/dokumente/Daten-und-Fakten-37_2025.pdf">IfM Bonn, Daten und Fakten 37, Abb. 6 und 7</a>
      </section></div>
  </div>;
}
