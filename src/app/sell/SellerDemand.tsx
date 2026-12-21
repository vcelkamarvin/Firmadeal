import Link from "next/link";
import { ArrowDownRight, UsersRound } from "lucide-react";
import { useId } from "react";

export type SellerBuyer = { id: string; title: string; sector: string; region: string; budget: string };

export default function SellerDemand({ buyers, sector, region }: { buyers: SellerBuyer[]; sector: string; region: string }) {
  const heading = useId();
  const inSector = sector ? buyers.filter(buyer => buyer.sector === sector) : buyers;
  const regional = region ? inSector.filter(buyer => buyer.region === region) : [];
  const matches = (regional.length ? regional : inSector).slice(0, 2);
  const query = sector ? `?sector=${encodeURIComponent(sector)}` : "";

  return <section className="fd-seller-demand" aria-labelledby={heading}>
    <div className="fd-seller-demand-title"><UsersRound size={18} aria-hidden="true"/>
      <h2 id={heading}>{matches.length && sector ? `Kaufgesuche · ${sector}` : "Wer sucht einen Betrieb?"}</h2></div>
    {matches.length > 0 && <ul>{matches.map(buyer => <li key={buyer.id}>
      <Link href={`/kaufgesuche/${buyer.id}`} target="_blank" rel="noopener noreferrer">
        <span><strong>{buyer.title}</strong><small>{buyer.region} · {buyer.budget}</small></span><ArrowDownRight size={17} aria-hidden="true"/>
      </Link>
    </li>)}</ul>}
    <Link className="fd-text-link" href={`/kaufgesuche${matches.length ? query : ""}`} target="_blank" rel="noopener noreferrer">
      {matches.length && sector ? "Alle Gesuche dieser Branche" : "Kaufgesuche ansehen"} <ArrowDownRight size={15} aria-hidden="true"/>
    </Link>
  </section>;
}
