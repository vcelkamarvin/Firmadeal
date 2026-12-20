import type { Metadata } from "next";
import Link from "next/link";
import { Commission,Funding } from "./Calculators";

export const metadata:Metadata = {title:"Beratung, Honorar und Finanzierung der Unternehmensnachfolge",description:"Anlaufstellen für die Betriebsübergabe finden, Beraterhonorare vergleichen und den Finanzierungsbedarf berechnen.",alternates:{canonical:"/berater"}};

export default async function Page({searchParams}: {searchParams:Promise<{region?:string}>}) {
  const {region} = await searchParams;
  return <div className="fd-page"><header className="fd-wrap fd-page-head"><p className="fd-kicker">Beratung zur Betriebsübergabe</p>
    <h1>Finden Sie die passende Anlaufstelle.</h1><p>{region ? `Für Ihre Suche in ${region.slice(0,80)} können Sie die zuständige Kammer auswählen.` : "Finden Sie Ihre Kammer und vergleichen Sie konkrete Beratungs- und Finanzierungsangebote."}</p></header>
    <div className="fd-wrap fd-form">
      <div className="fd-three">
        <a className="fd-card fd-tool" href="https://www.ihk.de/"><h3>Industrie- und Handelskammer</h3><p>Zuständige IHK und regionale Beratung finden.</p></a>
        <a className="fd-card fd-tool" href="https://www.handwerkskammer.de/"><h3>Handwerkskammer</h3><p>Beratung für Handwerksbetriebe und Betriebsnachfolge.</p></a>
        <a className="fd-card fd-tool" href="https://www.kfw.de/inlandsfoerderung/Unternehmen/Gr%C3%BCnden-Nachfolgen/"><h3>KfW-Förderung</h3><p>Förderangebote für Gründung und Übernahme beim Anbieter prüfen.</p></a>
      </div>
      <div className="fd-two"><Commission/><Funding/></div>
      <Link className="fd-text-link" href="/nachfolge-atlas">Zum Nachfolge-Atlas →</Link>
    </div></div>;
}
