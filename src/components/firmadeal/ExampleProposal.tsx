import { ListingInquiry } from "./ListingInquiry";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function ExampleProposal({ id,isLease }: {id:string;isLease:boolean}) {
  return <aside className="fd-card fd-form" id="betrieb-vorschlagen" aria-labelledby="example-proposal-title">
    <h2 className="fd-small-title" id="example-proposal-title">Ähnliche Käufer finden</h2>
    <ListingInquiry target="team" id={id} currency="EUR" isLease={isLease}/>
    <p className="fd-propose-option">Oder ein Inserat mit Branche und Region vorbereiten.</p>
    <Link className="fd-button fd-button-outline" href={`/sell?beispiel=${encodeURIComponent(id)}`}>
      Betrieb vorschlagen <ArrowRight size={16} aria-hidden="true"/>
    </Link>
  </aside>;
}
