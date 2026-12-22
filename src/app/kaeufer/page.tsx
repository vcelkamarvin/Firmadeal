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
  return <div className="fd-page fd-buyer-flow">
    <header className="fd-wrap fd-page-head"><p className="fd-kicker">Kostenlos für Nachfolger</p>
      <h1>Kaufgesuch erstellen</h1>
    </header>
    <div className="fd-wrap fd-two">
      <KaeuferForm initialRegion={region && regions.includes(region) ? region : ""} initialSector={sector&&sectors.includes(sector) ? sector : ""}/>
      <aside className="fd-card">
        <h2 className="fd-small-title">Wer sieht Ihre Angaben?</h2>
        <p>Sie entscheiden im letzten Schritt, ob Ihr Gesuch öffentlich wird. Kontaktdaten und Notizen bleiben privat.</p>
      </aside>
    </div>
  </div>;
}
