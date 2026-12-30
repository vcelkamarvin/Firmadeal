import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buyerIntroductions } from "@/data/firmadeal/track-record";

const steps = [
  { title:"Wert einschätzen", text:"Branche und Jahresergebnis eingeben. Sie sehen sofort eine Preisspanne.",
    href:"/unternehmenswert", label:"Unternehmenswert berechnen" },
  { title:"Angebot vorbereiten", text:"Beschreiben Sie Ihren Betrieb und laden Sie bis zu 12 Fotos hoch.",
    href:"/sell", label:"Entwurf starten" },
  { title:"Mit Interessenten sprechen", text:"Vergleichen Sie Budget und Region, bevor Sie Ihren Betrieb vorstellen.",
    href:"/kaufgesuche", label:"Kaufgesuche ansehen" },
];

export function SaleGuide() {
  return <section className="fd-wrap fd-start-section fd-sale-guide" id="ablauf" aria-labelledby="ablauf-titel">
    <header className="fd-start-section-head">
      <h2 id="ablauf-titel">In drei Schritten zum ersten Gespräch</h2>
      <Link className="fd-text-link" href="/unternehmen-verkaufen">Ablauf im Detail <ArrowRight size={17}/></Link>
    </header>
    <ol className="fd-sale-guide-steps">{steps.map((step)=><li className="fd-card fd-form" key={step.href}>
      <h3>{step.title}</h3><p>{step.text}</p>
      <Link className="fd-text-link" href={step.href}>{step.label} <ArrowRight size={15}/></Link>
    </li>)}</ol>
    <p className="fd-sale-guide-note">{buyerIntroductions.year} hat Firmadeal {buyerIntroductions.buyers} Kaufinteressenten mit Anbietern in Kontakt gebracht.</p>
  </section>;
}
