import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExampleProposal } from "@/components/firmadeal/ExampleProposal";
import { buyerExamples } from "@/data/firmadeal/buyer-examples";
import { budget, roles, successorBudgetLabel } from "@/lib/firmadeal-catalog";

export const metadata: Metadata = {title:"Kaufgesuche",robots:{index:false,follow:true}};

export function generateStaticParams() {
  return buyerExamples.map(item=>({ id:item.id }));
}

export default async function Page({params}: {params: Promise<{id:string}>}) {
  const {id} = await params;
  const item = buyerExamples.find(example=>example.id===id);
  if (!item) notFound();

  return <div className="fd-page fm-request">
    <header className="fd-wrap fd-page-head">
      <Link className="fd-crumb" href="/kaufgesuche#beispiele">← Alle {buyerExamples.length} Suchprofile</Link>
      <p className="fd-kicker">{roles[item.role]}</p>
      <h1>{item.title}</h1>
      <p>{item.sector} · {item.region}</p>
      <a className="fd-button fd-buyer-jump" href="#betrieb-vorschlagen">Ähnliche Käufer finden</a>
    </header>
    <div className="fd-wrap fd-detail">
      <article className="fd-card fd-prose">
        <h2>Was gesucht wird</h2>
        <p>{item.motivation}</p>
        <dl className="fd-facts">
          <div><dt>Region</dt><dd>{item.region}</dd></div>
          <div><dt>{successorBudgetLabel(item.role)}</dt><dd>{budget(item)}</dd></div>
          <div><dt>Zeithorizont</dt><dd>Bis {item.months} Monate</dd></div>
        </dl>
        <h2>Beruflicher Hintergrund</h2><p>{item.profession} · {item.years} Jahre Erfahrung</p>
      </article>
      <ExampleProposal id={item.id} isLease={item.role==="lease"}/>
    </div>
  </div>;
}
