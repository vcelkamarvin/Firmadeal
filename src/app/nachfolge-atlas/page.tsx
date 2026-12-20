import type { Metadata } from "next";
import Atlas from "@/components/firmadeal/Atlas";
import units from "@/data/firmadeal/unternehmensregister-2024.json";
import rows from "@/data/firmadeal/atlas.json";
import { publicDatabase } from "@/lib/firmadeal-db";

export const dynamic = "force-dynamic";
export const metadata:Metadata = {
  title:"Nachfolge-Atlas Deutschland · Alle 16 Bundesländer",
  description:"Nachfolge in Deutschland nach Bundesland. IfM-Schätzung für 2026 bis 2030, Kartenvergleich und öffentliche Kaufgesuche.",
  alternates:{canonical:"/nachfolge-atlas"},
};

export default async function Page({searchParams}: {searchParams:Promise<{land?:string}>}) {
  const {land} = await searchParams;
  const db = publicDatabase();
  const {data} = db ? await db.rpc("firmadeal_atlas") : {data:null};
  type Stats = {region:string;businesses:number;successors:number;median:number|null;priced:number};
  const totals = new Map((data as Stats[] | null ?? []).map(row => [row.region,row]));
  const list = rows.map(row => ({...row,units:units[row.id as keyof typeof units],businesses:totals.get(row.name)?.businesses ?? null,
    successors:totals.get(row.name)?.successors ?? null,median:totals.get(row.name)?.median ?? null,priced:totals.get(row.name)?.priced ?? 0}));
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
