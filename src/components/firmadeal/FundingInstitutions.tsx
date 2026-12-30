import Image from "next/image";

import AcquisitionCalculator from "./AcquisitionCalculator";

const institutions = [
  {
    name: "Commerzbank",
    slug: "commerzbank",
    offer: "Investitionsfinanzierung",
    url: "https://www.commerzbank.de/unternehmerkunden/finanzierungen/investitionsfinanzierung/",
  },
  {
    name: "UniCredit Bank",
    slug: "unicredit",
    offer: "Akquisitionsfinanzierung",
    url: "https://www.hypovereinsbank.de/hvb/unternehmen/finanzierung/akquisitionsfinanzierung",
  },
  {
    name: "Deutsche Bank",
    slug: "deutsche-bank",
    offer: "Nachfolgefinanzierung",
    url: "https://www.deutsche-bank.de/ub/results/video/praxiswissen.html",
  },
  {
    name: "BayernLB",
    slug: "bayernlb",
    offer: "Investitionsfinanzierung",
    url: "https://www.bayernlb.de/internet/de/blb/resp/corporates_1/produkte_und_services/unternehmensfinanzierung_gestalten/investitionsfinanzierung_1/investitionsfinanzierung_1.jsp",
  },
  {
    name: "DZ BANK",
    slug: "dz-bank",
    offer: "Akquisitionsfinanzierung",
    url: "https://firmenkunden.dzbank.de/content/firmenkunden/de/homepage/leistungen/finanzierung/akquisitionsfinanzierung.html",
  },
];

export function BankStrip() {
  return (
    <nav className="fm-banks" aria-label="Banken und Finanzierung">
      <div className="fd-wrap">
        <a className="fm-bank-start" href="#finanzierung">
          Finanzierung <span>berechnen ↓</span>
        </a>
        <div className="fm-logos">
          {institutions.map(({ name, slug, offer, url }) => (
            <a href={url} key={slug} title={offer}>
              <Image
                unoptimized
                src={`/firmadeal/banken/${slug}.png`}
                width={128}
                height={48}
                alt={name}
              />
            </a>
          ))}
        </div>
      </div>
    </nav>
  );
}

export default function FundingInstitutions({
  initialPrice,
}: {
  initialPrice?: number;
}) {
  return (
    <section
      className="fd-wrap fd-start-section"
      id="finanzierung"
      aria-labelledby="finanzierung-titel"
    >
      <header className="fd-start-section-head">
        <h2 id="finanzierung-titel">Kauf finanzieren</h2>
      </header>
      <AcquisitionCalculator
        key={initialPrice ?? 0}
        initialPrice={initialPrice}
      />
      <p className="fd-funding-disclosure">
        Firmadeal kann bei erfolgreicher Vermittlung eine Vergütung erhalten.
      </p>
    </section>
  );
}
