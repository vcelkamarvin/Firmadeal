import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BuyerExampleCard } from "@/components/firmadeal/BuyerExamples";
import { SearchFields } from "@/components/firmadeal/Market";
import { buyerExamples, buyerExamplesPath, filterBuyerExamples } from "@/data/firmadeal/buyer-examples";
import { filters, type Query } from "@/lib/firmadeal-catalog";

export const metadata: Metadata = {
  title:"Beispiel-Kaufgesuche",
  description:"Fiktive Suchprofile zur Vorschau der Firmadeal-Kaufgesuche.",
  robots:{index:false,follow:true},
};

export default async function Page({searchParams}: {searchParams: Promise<Query>}) {
  const f = filters(await searchParams);
  const results = filterBuyerExamples(f);
  return <div className="fd-page">
    <header className="fd-wrap fd-page-head">
      <Link className="fd-crumb" href="/#kaufgesuche">← Startseite</Link>
      <h1>Beispiel-Kaufgesuche</h1>
      <p>Diese fiktiven Profile zeigen, wie Kaufgesuche und Vorschläge auf Firmadeal aussehen.</p>
      <div className="fd-tabs">
        <Link href="/kaufgesuche">Aktuelle Kaufgesuche</Link>
        <Link href={buyerExamplesPath} aria-current="page">Alle {buyerExamples.length} Beispiele</Link>
      </div>
    </header>
    <div className="fd-wrap fd-catalogue">
      <div className="fd-catalogue-mobile-search"><SearchFields mode="successors" action={buyerExamplesPath} f={f} compact/></div>
      <aside className="fd-desktop-filter fd-card">
        <h2>Suchfilter</h2><SearchFields mode="successors" action={buyerExamplesPath} f={f}/>
        <Link href={buyerExamplesPath}>Filter zurücksetzen</Link>
      </aside>
      <section>
        <div className="fd-result-head"><h2>{results.length} {results.length === 1 ? "Beispiel" : "Beispiele"}</h2></div>
        {results.length ? <div className="fd-results">{results.map(item=><BuyerExampleCard key={item.id} item={item}/>)}</div>
          : <div className="fd-card fd-empty">
            <h3>Keine passenden Beispiele</h3>
            <Link className="fd-text-link" href={buyerExamplesPath}>Alle Beispiele ansehen <ArrowRight size={16} aria-hidden="true"/></Link>
          </div>}
      </section>
    </div>
  </div>;
}
