import type { Metadata } from "next";
import "../sell/seller.css";
import KaeuferForm from "./KaeuferForm";
import { regions,sectors } from "@/lib/firmadeal-taxonomy";

export const metadata: Metadata = {
  title:"Welchen Betrieb möchten Sie übernehmen?",
  description:"Kostenlos ein Kaufgesuch für die Betriebsübernahme anlegen. Speichern Sie Ihre Kriterien privat oder veröffentlichen Sie eine anonymisierte Suchkarte.",
  alternates:{canonical:"/kaeufer"},
};

export default async function Page({searchParams}: {searchParams:Promise<{region?:string;sector?:string}>}) {
  const {region,sector} = await searchParams;
  return <div className="fd-page fd-buyer-flow fd-interview">
    <div className="fd-wrap fd-buyer-shell">
      <KaeuferForm initialRegion={region && regions.includes(region) ? region : ""} initialSector={sector&&sectors.includes(sector) ? sector : ""}/>
    </div>
  </div>;
}
