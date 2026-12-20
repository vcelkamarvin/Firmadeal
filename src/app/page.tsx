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
import { sectorOverview } from "@/lib/firmadeal-sectors";
import earlierPhotos from "@/data/firmadeal/fruehere-branchenfotos.json";
import { getAtlasRegions } from "@/lib/firmadeal-atlas";
import { filters,listBusinesses,listSuccessors,searchHref,type Query } from "@/lib/firmadeal-catalog";

export const dynamic = "force-dynamic";
export async function generateMetadata({searchParams}: {searchParams:Promise<Query>}):Promise<Metadata> {
  const f = filters(await searchParams);
  const hasFilters = Boolean(f.q || f.sector || f.region || f.max || f.sort || f.page>1);
  return {
    title:"Unternehmenswert berechnen und Firma verkaufen",
    description:"Unternehmenswert kostenlos einschätzen, aktive Angebote nach Bundesland vergleichen und passende Kaufgesuche für Ihre Unternehmensnachfolge finden.",
    alternates:{canonical:"/"},
    robots:{index:!hasFilters && process.env.VERCEL_ENV!=="preview",follow:true},
  };
}

export default async function HomePage({searchParams}: {searchParams:Promise<Query>}) {
  const criteria = filters(await searchParams);
  if (criteria.q || criteria.sector || criteria.region || criteria.max || criteria.sort || criteria.page>1) {
    redirect(searchHref("/listings",criteria));
  }
  const f = filters({});
  const [companies,successors,regions] = await Promise.all([listBusinesses(f,6),listSuccessors(f,3),getAtlasRegions()]);
  return <div className="fd-page fd-start">
    <section className="fd-wrap fd-start-hero" id="bewertung" aria-labelledby="start-titel">
      <header><h1 id="start-titel">Was ist Ihr Unternehmen wert?</h1>
        <p>Mit Branche und Betriebsergebnis erhalten Sie eine erste Wertspanne für den Verkauf. Die Berechnung ist kostenlos und ohne Anmeldung möglich.</p>
        <div className="fd-actions">
          <a className="fd-text-link" href="#ablauf">So läuft der Verkauf ab <ArrowDown size={16}/></a>
          <a className="fd-text-link" href="#angebote">Unternehmen ansehen <ArrowDown size={16}/></a>
        </div>
      </header>
      <Rechner home/>
    </section>

    <section className="fd-wrap fd-start-section" id="deutschlandkarte" aria-labelledby="regionen-titel">
      <header className="fd-start-section-head"><div><h2 id="regionen-titel">Angebote nach Bundesland</h2>
        <p>Vergleichen Sie die öffentlichen Angebote auf Firmadeal und öffnen Sie den Katalog für Ihre Region.</p></div>
        <Link className="fd-text-link" href="/nachfolge-atlas">Marktanalyse öffnen <ArrowRight size={17}/></Link>
      </header>
      <MarketMap rows={regions}/>
    </section>

    <section className="fd-wrap fd-start-section" id="angebote" aria-labelledby="market-offers">
      <header className="fd-start-section-head"><div>
        <h2 id="market-offers">Unternehmen zur Übernahme</h2>
        {!companies.error && <p>{companies.count.toLocaleString("de-DE")} {companies.count===1 ? "öffentliches Angebot" : "öffentliche Angebote"}</p>}
      </div><Link className="fd-text-link" href="/listings">Alle Angebote <ArrowRight size={17}/></Link></header>
      <SearchFields f={f} mode="businesses" compact/>
      {companies.rows.length ? <div className="fd-start-cards">{companies.rows.map(item=><BusinessCard key={item.id} item={item} tile/>)}</div>
        : <div className="fd-card fd-start-empty">
          <p>{companies.error ? "Angebote können gerade nicht geladen werden." : "Aktuell sind noch keine Unternehmensangebote freigegeben."}</p>
          <Link className="fd-text-link" href="/kaeufer">Kaufgesuch anlegen <ArrowRight size={15}/></Link>
        </div>}
      {!companies.error && !companies.count &&
        <div className="fd-start-photos">
          <h3>Fotos aus früheren Beispielinseraten</h3>
          <div className="fd-start-cards">{earlierPhotos.map(({category,url})=>{
            const overview = sectorOverview(category);
            return <Link className="fd-photo-example" href={searchHref("/listings",{sector:category})} key={category}>
              <BusinessPhoto src={url} alt={`Foto aus einem früheren Beispielinserat der Branche ${category}`}/>
              <div><h3>{category} <ArrowRight size={16}/></h3><p>{overview.text}</p></div>
            </Link>;
          })}</div>
        </div>}
    </section>

    <section className="fd-wrap fd-start-section" id="kaufgesuche" aria-labelledby="market-seekers">
      <header className="fd-start-section-head"><div><h2 id="market-seekers">Wer sucht einen Betrieb?</h2>
        <p>In Kaufgesuchen sehen Sie Branche, Region, Budget und Erfahrung der Interessenten.</p></div>
        <Link className="fd-text-link" href="/kaufgesuche">Alle Kaufgesuche <ArrowRight size={17}/></Link>
      </header>
      {successors.rows.length ? <div className="fd-start-cards">{successors.rows.map(item=><SuccessorCard key={item.id} item={item}/>)}</div>
        : <div className="fd-card fd-start-empty">
          <p>{successors.error ? "Kaufgesuche können gerade nicht geladen werden." : "Aktuell gibt es noch keine öffentlichen Kaufgesuche."}</p>
          <Link className="fd-text-link" href="/kaeufer">Eigenes Kaufgesuch anlegen <ArrowRight size={15}/></Link>
        </div>}
    </section>
    <SaleGuide/>
    <FundingInstitutions/>
  </div>;
}
