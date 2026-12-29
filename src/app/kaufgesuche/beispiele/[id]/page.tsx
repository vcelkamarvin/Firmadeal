import type { Metadata } from "next";
import Link from "next/link";
import { localSellerReview } from "@/lib/firmadeal-local-review";
import { notFound,redirect } from "next/navigation";
import { ExampleProposal } from "@/components/firmadeal/ExampleProposal";
import { buyerExamples } from "@/data/firmadeal/buyer-examples";
import { budget, roles, successorBudgetLabel } from "@/lib/firmadeal-catalog";

export const metadata: Metadata = {title:"Kaufgesuche",robots:{index:false,follow:true}};

export function generateStaticParams() {
  if (!localSellerReview()) return [];
  return buyerExamples.map(item=>({ id:item.id }));
}

export default async function Page({params}: {params: Promise<{id:string}>}) {
  if (!localSellerReview()) redirect("/kaufgesuche");
  const {id} = await params;
  const item = buyerExamples.find(example=>example.id===id);
  if (!item) notFound();

  return <div className="fd-page">
    <header className="fd-wrap fd-page-head">
      <Link className="fd-crumb" href="/kaufgesuche#beispiele">← Alle {buyerExamples.length} Beispiele</Link>
      <p className="fd-kicker">Beispielprofil · {roles[item.role]}</p>
      <h1>{item.title}</h1>
      <p>{item.sector} · {item.region}</p>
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
      <ExampleProposal id={item.id}/>
    </div>
  </div>;
}
