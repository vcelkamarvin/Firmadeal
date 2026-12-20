import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

const institutions = [
  {name:"Commerzbank",slug:"commerzbank",offer:"Investitionsfinanzierung",
    url:"https://www.commerzbank.de/unternehmerkunden/finanzierungen/investitionsfinanzierung/"},
  {name:"UniCredit Bank",slug:"unicredit",offer:"Akquisitionsfinanzierung",
    url:"https://www.hypovereinsbank.de/hvb/unternehmen/finanzierung/akquisitionsfinanzierung"},
  {name:"Deutsche Bank",slug:"deutsche-bank",offer:"Nachfolgefinanzierung",
    url:"https://www.deutsche-bank.de/ub/results/video/praxiswissen.html"},
  {name:"BayernLB",slug:"bayernlb",offer:"Investitionsfinanzierung",
    url:"https://www.bayernlb.de/internet/de/blb/resp/corporates_1/produkte_und_services/unternehmensfinanzierung_gestalten/investitionsfinanzierung_1/investitionsfinanzierung_1.jsp"},
  {name:"DZ BANK",slug:"dz-bank",offer:"Akquisitionsfinanzierung",
    url:"https://firmenkunden.dzbank.de/content/firmenkunden/de/homepage/leistungen/finanzierung/akquisitionsfinanzierung.html"},
];

export default function FundingInstitutions() {
  return <section className="fd-wrap fd-start-section" id="finanzierung" aria-labelledby="finanzierung-titel">
    <header className="fd-start-section-head">
      <div>
        <h2 id="finanzierung-titel">Finanzierungspartner für die Übernahme</h2>
        <p>Berechnen Sie den Kapitalbedarf für Ihren Kauf und fragen Sie über Firmadeal eine Finanzierung an. Informationen zu den Angeboten finden Sie bei unseren Partnerbanken.</p>
      </div>
      <div className="fd-actions">
        <Link className="fd-text-link" href="/berater#finanzierungsbedarf">Bedarf berechnen <ArrowRight size={17}/></Link>
        <a className="fd-button" href="mailto:info@firmadeal.de?subject=Finanzierungsanfrage%20%C3%BCber%20Firmadeal">Finanzierung anfragen <ArrowRight size={17}/></a>
      </div>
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
    <p className="fd-funding-disclosure">Bei erfolgreicher Vermittlung kann Firmadeal eine Vergütung von Finanzierungspartnern erhalten.</p>
  </section>;
}
