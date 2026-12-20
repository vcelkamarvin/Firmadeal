import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import AcquisitionCalculator from "./AcquisitionCalculator";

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

export default function FundingInstitutions({initialPrice}: {initialPrice?:number}) {
  return <section className="fd-wrap fd-start-section" id="finanzierung" aria-labelledby="finanzierung-titel">
    <header className="fd-start-section-head"><h2 id="finanzierung-titel">Finanzierungspartner</h2></header>
    <ul className="fd-funding-banks">
      {institutions.map(({name,slug,offer,url})=><li key={slug}>
        <a className="fd-card fd-bank-card" href={url}>
          <div className="fd-bank-mark">
            <Image unoptimized src={`/firmadeal/banken/${slug}.png`} width={128} height={48} alt=""/>
          </div>
          <span className="fd-bank-name">{name}<span className="sr-only"> · {offer}</span></span>
          <ArrowUpRight size={17} aria-hidden="true"/>
        </a>
      </li>)}
    </ul>
    <AcquisitionCalculator key={initialPrice ?? 0} initialPrice={initialPrice}/>
    <p className="fd-funding-disclosure">Bei erfolgreicher Vermittlung kann Firmadeal eine Vergütung von Finanzierungspartnern erhalten.</p>
  </section>;
}
