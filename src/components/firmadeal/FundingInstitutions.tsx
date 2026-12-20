import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

const institutions = [
  {name:"Deutsche Bank",slug:"deutsche-bank",offer:"Nachfolgefinanzierung",
    url:"https://www.deutsche-bank.de/ub/results/video/praxiswissen.html"},
  {name:"DZ BANK",slug:"dz-bank",offer:"Akquisitionsfinanzierung",
    url:"https://firmenkunden.dzbank.de/content/firmenkunden/de/homepage/leistungen/finanzierung/akquisitionsfinanzierung.html"},
  {name:"Commerzbank",slug:"commerzbank",offer:"Investitionsfinanzierung",
    url:"https://www.commerzbank.de/unternehmerkunden/finanzierungen/investitionsfinanzierung/"},
  {name:"KfW",slug:"kfw",offer:"Förderung für die Nachfolge",
    url:"https://www.kfw.de/inlandsfoerderung/Unternehmen/Gr%C3%BCndung-und-Nachfolge/Gr%C3%BCndung/Finanzen/"},
];

export default function FundingInstitutions() {
  return <section className="fd-wrap fd-start-section" id="finanzierung" aria-labelledby="finanzierung-titel">
    <header className="fd-start-section-head">
      <div>
        <h2 id="finanzierung-titel">Finanzierung für die Übernahme</h2>
        <p>Ermitteln Sie, wie viel Kapital Ihnen für den Kauf fehlt. Hier finden Sie Informationen direkt bei deutschen Banken und Förderinstituten.</p>
      </div>
      <Link className="fd-text-link" href="/berater#finanzierungsbedarf">Finanzierungsbedarf berechnen <ArrowRight size={17}/></Link>
    </header>
    <ul className="fd-funding-banks">
      {institutions.map(({name,slug,offer,url})=><li key={slug}>
        <a className="fd-card fd-bank-card" href={url}>
          <div className="fd-bank-mark">
            <Image unoptimized src={`/firmadeal/banken/${slug}.png`} width={128} height={48} alt=""/>
          </div>
          <div><h3>{name}</h3><span>{offer}</span></div>
          <ArrowUpRight size={17} aria-hidden="true"/>
        </a>
      </li>)}
    </ul>
  </section>;
}
