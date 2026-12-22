import Link from "next/link";
import { ArrowDownRight, MapPin } from "lucide-react";
import { buyerExamplesPath, type BuyerExample } from "@/data/firmadeal/buyer-examples";
import { budget, roles, successorBudgetLabel } from "@/lib/firmadeal-catalog";

export function BuyerExampleCard({ item }: {item: BuyerExample}) {
  return <Link className="fd-card fd-buyer-example-card" href={`${buyerExamplesPath}/${item.id}`}>
    <p className="fd-meta"><MapPin size={14} aria-hidden="true"/>{item.region} · {roles[item.role]}</p>
    <h3>{item.title}</h3>
    <span className="fd-example-tag">Beispielprofil</span>
    <dl className="fd-facts">
      <div><dt>{successorBudgetLabel(item.role)}</dt><dd>{budget(item)}</dd></div>
      <div><dt>Zeithorizont</dt><dd>Bis {item.months} Monate</dd></div>
    </dl>
    <ArrowDownRight className="fd-buyer-example-arrow" size={18} aria-hidden="true"/>
  </Link>;
}
