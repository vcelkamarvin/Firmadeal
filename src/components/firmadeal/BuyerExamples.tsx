import Link from "next/link";
import { ArrowDownRight, ArrowRight, MapPin } from "lucide-react";
import { buyerExamples, buyerExamplesPath, featuredBuyerExamples, type BuyerExample } from "@/data/firmadeal/buyer-examples";
import { budget, roles, successorBudgetLabel } from "@/lib/firmadeal-catalog";

export function BuyerExampleCard({ item }: {item: BuyerExample}) {
  return <Link className="fd-card fd-buyer-example-card" href={`${buyerExamplesPath}/${item.id}`}>
    <p className="fd-meta"><MapPin size={14} aria-hidden="true"/>{item.region} · {roles[item.role]}</p>
    <h3>{item.title}</h3>
    <dl className="fd-facts">
      <div><dt>{successorBudgetLabel(item.role)}</dt><dd>{budget(item)}</dd></div>
      <div><dt>Zeithorizont</dt><dd>Bis {item.months} Monate</dd></div>
    </dl>
    <ArrowDownRight className="fd-buyer-example-arrow" size={18} aria-hidden="true"/>
  </Link>;
}

export function BuyerExamplesSection() {
  return <section className="fd-wrap fd-start-section fd-buyer-examples" id="kaufgesuche" aria-labelledby="buyer-examples-heading">
    <header className="fd-start-section-head">
      <div><h2 id="buyer-examples-heading">Beispiel-Kaufgesuche</h2>
        <p>Fiktive Profile zum Ausprobieren.</p></div>
      <Link className="fd-text-link" href={buyerExamplesPath}>
        Alle {buyerExamples.length} Beispiele ansehen <ArrowRight size={17} aria-hidden="true"/>
      </Link>
    </header>
    <div className="fd-start-cards">{featuredBuyerExamples.map(item=><BuyerExampleCard key={item.id} item={item}/>)}</div>
  </section>;
}
