import type { Metadata } from "next";
import KaeuferForm from "./KaeuferForm";
import { regions,sectors } from "@/lib/firmadeal-taxonomy";

export const metadata: Metadata = {
  title:"Welchen Betrieb möchten Sie übernehmen?",
  description:"Kostenlos ein Kaufgesuch für die Betriebsübernahme anlegen. Speichern Sie Ihre Kriterien privat oder veröffentlichen Sie eine anonymisierte Suchkarte.",
  alternates:{canonical:"/kaeufer"},
};

export default async function Page({searchParams}: {searchParams:Promise<{region?:string;sector?:string}>}) {
  const {region,sector} = await searchParams;
  return <div className="fd-page">
    <header className="fd-wrap fd-page-head"><p className="fd-kicker">Kostenlos für Nachfolger</p>
      <h1>Welchen Betrieb möchten Sie übernehmen?</h1>
      <p>Halten Sie Ihre Suche fest. Sie entscheiden, ob Inhaberinnen und Inhaber Ihr Gesuch sehen dürfen.</p>
    </header>
    <div className="fd-wrap fd-two">
      <KaeuferForm initialRegion={region && regions.includes(region) ? region : ""} initialSector={sector&&sectors.includes(sector) ? sector : ""}/>
      <aside className="fd-card">
        <h2 className="fd-small-title">Ihre Suche bleibt unter Ihrer Kontrolle.</h2>
        <p>Die öffentliche Karte zeigt Ihre Suchkriterien und Ihren beruflichen Hintergrund. Kontaktdaten und private Notizen bleiben geschützt.</p>
      </aside>
    </div>
  </div>;
}
