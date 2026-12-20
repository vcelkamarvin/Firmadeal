import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowDown, ArrowRight } from "lucide-react";
import { BusinessCard, SearchFields, SuccessorCard } from "@/components/firmadeal/Market";
import MarketMap from "@/components/firmadeal/MarketMap";
import { BusinessPhoto } from "@/components/firmadeal/BusinessPhoto";
import FundingInstitutions from "@/components/firmadeal/FundingInstitutions";
import { SaleGuide } from "@/components/firmadeal/SaleGuide";
import Rechner from "@/app/unternehmenswert/Rechner";
import { getAtlasRegions } from "@/lib/firmadeal-atlas";
import { filters,first,listBusinesses,listSuccessors,searchHref,type Query } from "@/lib/firmadeal-catalog";
import { listingPhotos } from "@/lib/firmadeal-photos";
import { optionalInt } from "@/lib/firmadeal-input";

export const dynamic = "force-dynamic";
export async function generateMetadata({searchParams}: {searchParams:Promise<Query>}):Promise<Metadata> {
  const query = await searchParams;
  const f = filters(query);
  const hasFilters = Boolean(f.q || f.sector || f.region || f.max || f.sort || f.page>1 || query.kaufpreis);
  return {
    title:"Unternehmen kaufen, verkaufen und bewerten",
    description:"Unternehmensangebote mit Fotos ansehen, den Firmenwert schätzen und die Finanzierung einer Betriebsübernahme planen.",
    alternates:{canonical:"/"},
    robots:{index:!hasFilters && process.env.VERCEL_ENV!=="preview",follow:true},
  };
}

export default async function HomePage({searchParams}: {searchParams:Promise<Query>}) {
  const query=await searchParams;
  const criteria=filters(query);
  if (criteria.q || criteria.sector || criteria.region || criteria.max || criteria.sort || criteria.page>1) {
    redirect(searchHref("/listings",criteria));
  }
  const f=filters({});
  const [companies,archives,successors,regions]=await Promise.all([
    listBusinesses(f,6),listBusinesses(f,6,true),listSuccessors(f,3),getAtlasRegions(),
  ]);
  const hasCurrent=Boolean(companies.rows.length);
  const catalogue=hasCurrent?"/listings?aktuell=1":"/listings/archiv";
  const displayed=hasCurrent?companies:archives;
  const covers=displayed.rows.flatMap(item=>listingPhotos(item.images,item.archived).slice(0,1)).slice(0,3);
  const initialPrice=optionalInt(first(query.kaufpreis),1_000_000_000)??undefined;

  return <div className="fd-page fd-start fd-market-home">
    <section className="fd-wrap fd-start-hero" id="bewertung" aria-labelledby="start-titel">
      <header>
        <h1 id="start-titel">Unternehmen kaufen.<br/>Nachfolge finden.</h1>
        <p>Inserate mit Fotos, Unternehmensbewertung und Finanzierung an einem Ort.</p>
        <div className="fd-actions">
          <Link className="fd-button" href={catalogue}>Unternehmen ansehen <ArrowRight size={17}/></Link>
          <a className="fd-text-link" href="#finanzierung">Kauf finanzieren <ArrowDown size={16}/></a>
        </div>
        {!!covers.length && <Link className="fd-home-catalogue-proof" href={catalogue}>
          <div>{covers.map(src=><BusinessPhoto key={src} src={src} alt=""/>)}</div>
          <span>{displayed.count.toLocaleString("de-DE")} {hasCurrent?"aktuelle Angebote":"frühere Inserate"}</span>
          <ArrowRight size={16}/>
        </Link>}
      </header>
      <Rechner home/>
    </section>

    <FundingInstitutions initialPrice={initialPrice}/>

    <section className="fd-wrap fd-start-section" id="angebote" aria-labelledby="market-offers">
      <header className="fd-start-section-head">
        <div><h2 id="market-offers">Unternehmen entdecken</h2>
          {!hasCurrent&&!!archives.count&&<p>{archives.count.toLocaleString("de-DE")} frühere Inserate aus dem Firmadeal-Archiv</p>}</div>
        <Link className="fd-text-link" href={catalogue}>{hasCurrent?"Alle Unternehmen":"Alle früheren Inserate"} <ArrowRight size={17}/></Link>
      </header>
      <SearchFields f={f} mode="businesses" action={hasCurrent?"/listings":"/listings/archiv"} compact/>
      {displayed.rows.length ? <div className="fd-start-cards">{displayed.rows.map(item=><BusinessCard key={item.id} item={item} tile/>)}</div>
        : <div className="fd-card fd-start-empty">
          <p>{displayed.error ? "Inserate können gerade nicht geladen werden." : "Derzeit sind keine Inserate sichtbar."}</p>
          <Link className="fd-text-link" href="/kaeufer">Kaufgesuch anlegen <ArrowRight size={15}/></Link>
        </div>}
      <nav className="fd-market-choices" aria-label="Unternehmensangebote">
        <Link className="fd-text-link" href="/listings?aktuell=1">Aktuelle Angebote{companies.error ? "" : ` (${companies.count})`} <ArrowRight size={15}/></Link>
        <Link className="fd-text-link" href="/listings/archiv">Frühere Inserate{archives.error ? "" : ` (${archives.count})`} <ArrowRight size={15}/></Link>
        <Link className="fd-text-link" href="/sell?neu=1">Betrieb anbieten <ArrowRight size={15}/></Link>
      </nav>
    </section>

    <section className="fd-wrap fd-start-section" id="deutschlandkarte" aria-labelledby="regionen-titel">
      <header className="fd-start-section-head">
        <div><h2 id="regionen-titel">Nachfolge in Deutschland</h2>
          <p>16 Bundesländer. Prognosen, frühere Inserate und aktuelle Angebote im Vergleich.</p></div>
        <Link className="fd-text-link" href="/nachfolge-atlas">Zum Nachfolge-Atlas <ArrowRight size={17}/></Link>
      </header>
      <MarketMap rows={regions}/>
    </section>

    <section className="fd-wrap fd-start-section" id="kaufgesuche" aria-labelledby="market-seekers">
      <header className="fd-start-section-head"><div><h2 id="market-seekers">Wer sucht einen Betrieb?</h2></div>
        <Link className="fd-text-link" href="/kaufgesuche">Alle Kaufgesuche <ArrowRight size={17}/></Link>
      </header>
      {successors.rows.length ? <div className="fd-start-cards">{successors.rows.map(item=><SuccessorCard key={item.id} item={item}/>)}</div>
        : <div className="fd-card fd-start-empty">
          <p>{successors.error?"Kaufgesuche können gerade nicht geladen werden.":"Aktuell gibt es noch keine öffentlichen Kaufgesuche."}</p>
          <Link className="fd-text-link" href="/kaeufer">Kaufgesuch anlegen <ArrowRight size={15}/></Link>
        </div>}
    </section>
    <SaleGuide/>
  </div>;
}
