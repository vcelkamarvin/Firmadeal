import Link from "next/link";
import { useId } from "react";
import { ArrowDownRight, MapPin } from "lucide-react";
import { buyerExamplesPath, type BuyerExample } from "@/data/firmadeal/buyer-examples";
import { budget, roles, successorBudgetLabel } from "@/lib/firmadeal-catalog";

export function BuyerProfileList({items, className, afterLive = false}: {
  items: BuyerExample[]; className: string; afterLive?: boolean;
}) {
  const noteId = useId();
  if (!items.length) return null;
  const subject = items.length === 1
    ? (afterLive ? "Das letzte Profil ist" : "Dieses Profil ist")
    : (afterLive ? `Die letzten ${items.length} Profile sind` : `Diese ${items.length} Profile sind`);
  return <>
    <div className={className}>
      {items.map(item => <BuyerExampleCard key={item.id} item={item} noteId={noteId}/>)}
    </div>
    <p id={noteId} className="fd-profile-note">{subject} fiktiv und {items.length === 1 ? "dient" : "dienen"} zur Orientierung.</p>
  </>;
}

function BuyerExampleCard({ item, noteId }: {item: BuyerExample; noteId: string}) {
  return <Link aria-describedby={noteId} className="fd-card fd-buyer-example-card" href={`${buyerExamplesPath}/${item.id}`}>
    <p className="fd-meta"><MapPin size={14} aria-hidden="true"/>{item.region} · {roles[item.role]}</p>
    <h3>{item.title}</h3>
    <dl className="fd-facts">
      <div><dt>{successorBudgetLabel(item.role)}</dt><dd>{budget(item)}</dd></div>
      <div><dt>Zeithorizont</dt><dd>Bis {item.months} Monate</dd></div>
    </dl>
    <ArrowDownRight className="fd-buyer-example-arrow" size={18} aria-hidden="true"/>
  </Link>;
}
