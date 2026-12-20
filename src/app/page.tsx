import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness } from "lucide-react";
import { BusinessCard, SearchFields, SuccessorCard } from "@/components/firmadeal/Market";
import MarketMap from "@/components/firmadeal/MarketMap";
import { BusinessPhoto } from "@/components/firmadeal/BusinessPhoto";
import { sectorOverview } from "@/lib/firmadeal-sectors";
import earlierPhotos from "@/data/firmadeal/fruehere-branchenfotos.json";
import { getAtlasRegions } from "@/lib/firmadeal-atlas";
import { filters,listBusinesses,listSuccessors,searchHref,type Query } from "@/lib/firmadeal-catalog";

export const dynamic = "force-dynamic";
export async function generateMetadata({searchParams}: {searchParams:Promise<Query>}):Promise<Metadata> {
  const f = filters(await searchParams);
  return {
    title:"Marktplatz für Unternehmenskauf und Betriebsübernahme",
    description:"Aktuelle Unternehmensangebote und Kaufgesuche nach Region und Branche. Interaktive Deutschlandkarte zur Unternehmensnachfolge.",
    alternates:{canonical:"/"},
    robots:{index:!f.q&&!f.sector&&!f.region,follow:true},
  };
}

export default async function HomePage({searchParams}: {searchParams:Promise<Query>}) {
  const f = {...filters(await searchParams),page:1};
  const [companies,successors,regions] = await Promise.all([listBusinesses(f,6),listSuccessors(filters({}),3),getAtlasRegions()]);
  const activeFilters = Boolean(f.q || f.sector || f.region);
  const initial = regions.find(row=>row.name===f.region)?.id ?? "05";
  return <div className="fd-page fd-market-home">
    <header className="fd-wrap fd-market-head">
      <h1>Unternehmen zur Übernahme</h1>
      <SearchFields f={f} mode="businesses" action="/#angebote" compact/>
    </header>
    <div className="fd-wrap fd-market-board">
      <section id="angebote" aria-labelledby="market-offers">
        <div className="fd-market-section-head">
          <div><h2 id="market-offers">Aktuelle Angebote</h2>
            {!companies.error && <p>{companies.count.toLocaleString("de-DE")} {companies.count===1 ? "öffentliches Angebot" : "öffentliche Angebote"}{activeFilters ? " für Ihre Suche" : ""}</p>}</div>
          <Link className="fd-text-link" href={searchHref("/listings",f)}>Alle Angebote <ArrowRight size={16}/></Link>
        </div>
        {companies.rows.length ? <div className="fd-results">{companies.rows.map(item=><BusinessCard key={item.id} item={item}/>)}</div>
          : <div className="fd-card fd-market-empty">
            <div className="fd-card-icon"><BriefcaseBusiness size={22}/></div>
            <h3>{companies.error ? "Angebote werden gerade nicht geladen." : activeFilters ? "Keine Angebote für diese Suche" : "Noch keine öffentlichen Angebote"}</h3>
            {!companies.error && <div className="fd-actions">
              {activeFilters && <Link className="fd-button fd-button-outline" href="/#angebote">Filter zurücksetzen</Link>}
              <Link className="fd-button fd-button-outline" href={searchHref("/kaeufer",{region:f.region})}>Kaufgesuch anlegen</Link>
            </div>}
          </div>}
        {!companies.error && !companies.count && !activeFilters && <section className="fd-market-demand" aria-labelledby="market-sectors">
          <div className="fd-market-section-head"><div><h2 id="market-sectors">Einblicke in die Branchen</h2><p>Fotos aus früheren Beispielinseraten</p></div></div>
          <div className="fd-market-sectors">{earlierPhotos.map(({category,url})=>{
            const overview = sectorOverview(category);
            return <details className="fd-sector-tile" key={category}>
              <summary><BusinessPhoto src={url} alt=""/><span>{category === "Dienstleistungen" ? "Service" : category}</span></summary>
              <p>{overview.text}</p>
            </details>;
          })}</div>
        </section>}
        {!!successors.rows.length && <section className="fd-market-demand" aria-labelledby="market-seekers">
          <div className="fd-market-section-head"><div><h2 id="market-seekers">Kaufgesuche</h2>
            <p>{successors.count.toLocaleString("de-DE")} öffentlich</p></div>
            <Link className="fd-text-link" href="/kaufgesuche">Alle Kaufgesuche <ArrowRight size={16}/></Link></div>
          <div className="fd-results">{successors.rows.map(item=><SuccessorCard key={item.id} item={item}/>)}</div>
        </section>}
      </section>
      <MarketMap rows={regions} initial={initial}/>
    </div>
    <div className="fd-wrap fd-market-owner">
      <h2>Eigenen Betrieb anbieten</h2>
      <Link className="fd-button" href="/unternehmen-verkaufen">Zum Ablauf <ArrowRight size={17}/></Link>
    </div>
  </div>;
}
