import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { BusinessCard, SearchFields, SuccessorCard } from "@/components/firmadeal/Market";
import MarketMap from "@/components/firmadeal/MarketMap";
import { SaveSearch } from "@/components/firmadeal/MarketActions";
import { BusinessPhoto } from "@/components/firmadeal/BusinessPhoto";
import FundingInstitutions from "@/components/firmadeal/FundingInstitutions";
import { SaleGuide } from "@/components/firmadeal/SaleGuide";
import Rechner from "@/app/unternehmenswert/Rechner";
import { getAtlasRegions } from "@/lib/firmadeal-atlas";
import { filters,first,listBusinesses,listSuccessors,money,pageSize,searchHref,type Query } from "@/lib/firmadeal-catalog";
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
    listBusinesses(f,pageSize),listBusinesses(f,pageSize,true),listSuccessors(f,3),getAtlasRegions(),
  ]);
  const archiveSearch=!companies.error&&!companies.count&&Boolean(archives.count);
  const liveIds=new Set(companies.rows.map(item=>item.id));
  const historical=archives.rows.filter(item=>!liveIds.has(item.id)).slice(0,pageSize-companies.rows.length);
  const proof=companies.rows.some(item=>listingPhotos(item.images,item.archived).length) ? companies : archives;
  const covers=proof.rows.flatMap(item=>{
    const [src]=listingPhotos(item.images,item.archived);
    return src ? [{item,src}] : [];
  }).slice(0,4);
  const initialPrice=optionalInt(first(query.kaufpreis),1_000_000_000)??undefined;

  return <div className="fd-page fd-start fd-market-home">
    <section className="fd-wrap fd-start-hero" id="bewertung" aria-labelledby="start-titel">
      <header>
        <h1 id="start-titel">Unternehmen kaufen.<br/>Nachfolger finden.</h1>
        <p>Entdecken Sie Betriebe zur Übernahme oder bieten Sie Ihren eigenen Betrieb an.</p>
        <div className="fd-actions">
          <a className="fd-button" href="#angebote">Unternehmen entdecken <ArrowRight size={17}/></a>
          <Link className="fd-text-link" href="/sell">Betrieb anbieten <ArrowRight size={16}/></Link>
        </div>
        {!!covers.length && <div className="fd-home-catalogue-proof">
          <ul>{covers.map(({item,src})=><li key={item.id}>
            <Link href={`/listings/${item.id}`} aria-label={item.title}>
              <BusinessPhoto src={src} alt="" priority/>
              <span className="fd-proof-tooltip"><strong>{item.title}</strong>
                <span>{item.region || item.country} · {item.asking_price === null ? (item.archived ? "Preis nicht angegeben" : "Auf Anfrage") : money(item.asking_price,item.country==="CH"?"CHF":"EUR")}</span>
              </span>
            </Link>
          </li>)}</ul>
          <p>{proof.count.toLocaleString("de-DE")} {proof===companies ? "aktuelle Angebote" : "frühere Inserate"}</p>
        </div>}
      </header>
      <Rechner home/>
    </section>

    <section className="fd-wrap fd-start-section" id="angebote" aria-labelledby="market-offers">
      <header className="fd-start-section-head">
        <h2 id="market-offers">Unternehmen entdecken</h2>
        <Link className="fd-text-link" href="/listings?aktuell=1">Aktuelle Angebote <ArrowRight size={17}/></Link>
      </header>
      <SearchFields f={archiveSearch?f:{...f,aktuell:"1"}} mode="businesses" action={archiveSearch?"/listings/archiv":"/listings"} compact/>
      {companies.rows.length > 0 && <div className="fd-home-listing-grid">{companies.rows.map(item=><BusinessCard key={item.id} item={item} tile/>)}</div>}
      {!companies.rows.length && <div className="fd-card fd-start-empty">
        <p>{companies.error ? "Aktuelle Angebote können gerade nicht geladen werden." : "Derzeit gibt es keine aktiven Angebote."}</p>
        <SaveSearch href="/listings?aktuell=1"/>
      </div>}
      {historical.length > 0 && <section className="fd-home-archive" aria-labelledby="home-archive">
        <header className="fd-start-section-head"><div><h3 id="home-archive">Frühere Inserate</h3>
          <p>Historische Angebote aus dem Firmadeal-Archiv.</p></div>
          <Link className="fd-text-link" href="/listings/archiv">Alle früheren Inserate <ArrowRight size={17}/></Link>
        </header>
        <div className="fd-home-listing-grid">{historical.map(item=><BusinessCard key={item.id} item={item} tile/>)}</div>
      </section>}
    </section>

    {successors.rows.length ? <section className="fd-wrap fd-start-section" id="kaufgesuche" aria-labelledby="market-seekers">
      <header className="fd-start-section-head"><h2 id="market-seekers">Wer sucht einen Betrieb?</h2>
        <Link className="fd-text-link" href="/kaufgesuche">Alle Kaufgesuche <ArrowRight size={17}/></Link>
      </header>
      <div className="fd-start-cards">{successors.rows.map(item=><SuccessorCard key={item.id} item={item}/>)}</div>
    </section> : <section className="fd-wrap fd-start-section" id="kaufgesuche">
      <div className="fd-card fd-start-empty">
        <p>{successors.error?"Kaufgesuche können gerade nicht geladen werden.":"Noch nicht das Richtige gefunden?"}</p>
        <Link className="fd-text-link" href="/kaeufer">Suchprofil anlegen <ArrowRight size={15}/></Link>
      </div>
    </section>}

    <section className="fd-wrap fd-start-section" id="deutschlandkarte" aria-labelledby="regionen-titel">
      <header className="fd-start-section-head">
        <h2 id="regionen-titel">Nachfolge in Deutschland</h2>
        <Link className="fd-text-link" href="/nachfolge-atlas">Zum Nachfolge-Atlas <ArrowRight size={17}/></Link>
      </header>
      <MarketMap rows={regions} listings={[...companies.rows,...historical].map(({id,title,region,archived})=>({id,title,region,archived}))} initialState={{metric:first(query.karte),selected:first(query.land),compared:first(query.vergleich)}}/>
    </section>

    <FundingInstitutions initialPrice={initialPrice}/>
    <SaleGuide/>
    <section className="fd-wrap fd-start-section" aria-labelledby="home-guides">
      <header className="fd-start-section-head"><h2 id="home-guides">Ratgeber zur Betriebsübergabe</h2>
        <Link className="fd-text-link" href="/nachfolge-ratgeber">Alle Ratgeber <ArrowRight size={17}/></Link>
      </header>
      <div className="fd-start-cards">
        <Link className="fd-card fd-tool fd-form" href="/nachfolge-ratgeber"><h3>Verkauf vorbereiten</h3><span>Entscheidungen und Unterlagen für das erste Gespräch.</span></Link>
        <Link className="fd-card fd-tool fd-form" href="/nachfolge-ratgeber/maschinenbau"><h3>Einen Produktionsbetrieb übernehmen</h3><span>Auftragsbestand, Maschinen und Investitionen prüfen.</span></Link>
        <Link className="fd-card fd-tool fd-form" href="/nachfolge-ratgeber/kfz-werkstatt"><h3>Eine Werkstatt bewerten</h3><span>Was Geräte, Miete und Stammkunden zum Wert beitragen.</span></Link>
      </div>
    </section>
  </div>;
}
