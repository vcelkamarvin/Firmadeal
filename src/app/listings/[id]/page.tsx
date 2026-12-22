import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, MapPin } from "lucide-react";
import { filters, getBusiness, listBusinesses, money, regions, searchHref, type Business } from "@/lib/firmadeal-catalog";
import { confirmedUser, privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";
import { listingPhotos } from "@/lib/firmadeal-photos";
import { getListingAnalysis } from "@/lib/firmadeal-analysis";
import { BusinessCard } from "@/components/firmadeal/Market";
import { ListingGallery } from "@/components/firmadeal/ListingGallery";
import { ListingInteraction, ListingQuestion, ListingToolbar } from "@/components/firmadeal/ListingDetailActions";
import { ListingMarketChart } from "@/components/firmadeal/ListingMarketChart";
import "./listing-detail.css";

export const dynamic = "force-dynamic";
const lookup = cache((id:string) => uuid.test(id) ? getBusiness(id,true) : null);

const transferLabels:Record<string,string> = {
  vollstaendige_uebertragung:"Gesamtbetrieb",
  unternehmensuebertragung:"Betrieb ohne Immobilie",
  anteilsuebertragung:"Unternehmensanteile",
  unternehmensverpachtung:"Betriebspacht",
  gewerbeimmobilie:"Gewerbeimmobilie",
  immobilienvermietung:"Gewerbemiete",
};

function publicPlace(item:Business) {
  return item.region || ({DE:"Deutschland",AT:"Österreich",CH:"Schweiz"}[item.country] ?? item.country);
}

function listingGuide(item: Business) {
  if (item.country === "DE" && item.category === "Produktion") {
    return {href: "/nachfolge-ratgeber/maschinenbau", label: "Auftragsbestand und Maschinen prüfen"};
  }
  if (item.category === "Einzelhandel") {
    return {href: "/blog/due-diligence-vorbereitung", label: "Warenbestand und Verträge bei der Übernahme prüfen"};
  }
  return {href: "/blog/due-diligence-vorbereitung", label: "Unterlagen für die Betriebsprüfung"};
}

function previewText(text:string, max=250) {
  const line = text.replace(/\s+/g," ").trim();
  if (line.length<=max) return line;
  const before = line.slice(0,max);
  return (before.replace(/\s+\S*$/,"") || before)+"…";
}

export async function generateMetadata({params}: {params:Promise<{id:string}>}): Promise<Metadata> {
  const {id} = await params;
  const item = await lookup(id);
  if (!item) return {title:"Inserat nicht gefunden",robots:{index:false}};
  const place = publicPlace(item);
  const short = getListingAnalysis(item)?.shortTitle || item.title;
  const title = place && !short.toLocaleLowerCase("de").includes(place.toLocaleLowerCase("de")) ? `${short} · ${place}` : short;
  const description = previewText(item.description ?? "",158)
    || `Unternehmensangebot zur Übernahme in ${place}. Branche: ${item.category}.`;
  const url = `/listings/${id}`;
  const [cover] = listingPhotos(item.images,item.archived);
  const imageLabel = cover?.startsWith("https://images.unsplash.com/") ? "Symbolfoto" : "Foto zum Unternehmensangebot";
  return {title,description,alternates:{canonical:url},
    robots:{index:!item.archived && process.env.VERCEL_ENV!=="preview",follow:true},
    openGraph:{title,description,url,type:"website",images:cover ? [{url:cover,alt:imageLabel}] : ["/opengraph-image"]},
  };
}

async function contactState(item:Business,userId?:string) {
  const missing = {owner:false,available:false,thread:undefined};
  if (item.archived) return missing;
  const db = privateDatabase();
  if (!db) return missing;
  const [listing,thread] = await Promise.all([
    db.from("listings").select("user_id").eq("id",item.id).maybeSingle(),
    userId ? db.from("firmadeal_threads").select("id").eq("listing_id",item.id).eq("buyer_id",userId).maybeSingle() : null,
  ]);
  const ownerId = listing.data?.user_id;
  if (listing.error || typeof ownerId!=="string" || !uuid.test(ownerId)) return missing;
  const owner = ownerId===userId;
  const existingThread = thread?.data?.id as string|undefined;
  if (owner || existingThread) return {owner,available:true,thread:existingThread};
  const {data} = await db.auth.admin.getUserById(ownerId);
  return {owner,available:Boolean(data.user?.email_confirmed_at && !data.user.is_anonymous),thread:undefined};
}

async function relatedListings(item:Business) {
  const base = filters({sector:item.category});
  const {rows} = await listBusinesses(base,16,Boolean(item.archived));
  return rows.filter(other=>other.id!==item.id)
    .map(other=>{
      const sameRegion = Boolean(item.region) && other.region===item.region && other.country===item.country;
      const priceDifference = item.asking_price && other.asking_price && item.country===other.country
        ? Math.abs(Math.log(other.asking_price/item.asking_price)) : Number.POSITIVE_INFINITY;
      return {other,sameRegion,priceDifference};
    })
    .sort((a,b)=>Number(b.sameRegion)-Number(a.sameRegion) || a.priceDifference-b.priceDifference)
    .slice(0,3).map(({other})=>other);
}

export default async function Page({params,searchParams}: {
  params:Promise<{id:string}>;
  searchParams:Promise<{kontakt?:string;suche?:string;entwurf?:string}>;
}) {
  const {id} = await params;
  const [item,user,query] = await Promise.all([lookup(id),confirmedUser(),searchParams]);
  if (!item) notFound();
  const [related,contact] = await Promise.all([relatedListings(item),contactState(item,user?.id)]);
  const archived = Boolean(item.archived);
  const place = publicPlace(item);
  const searchRegion = item.country==="AT" ? "Österreich" : item.country==="CH" ? "Schweiz"
    : item.region && regions.includes(item.region) ? item.region : item.country==="DE" ? "Ganz Deutschland" : "";
  const currency = item.country==="CH" ? "CHF" : "EUR";
  const price = item.asking_price===null ? (archived?"Nicht angegeben":"Auf Anfrage") : money(item.asking_price,currency);
  const isLease = item.type_of_operation==="unternehmensverpachtung" || item.type_of_operation==="immobilienvermietung";
  const priceLabel = archived?"Früherer Angebotspreis":isLease?"Angebotener Pachtpreis":"Kaufpreis";
  const photos = listingPhotos(item.images,item.archived);
  const analysis = getListingAnalysis(item);
  const title = analysis?.shortTitle || item.title;
  const summary = (analysis?.kind==="reviewed" && analysis.summary) || previewText(item.description ?? "");
  const showOriginal = Boolean(item.description && (analysis?.kind==="reviewed" || item.description!==summary)) || title!==item.title;
  const market = analysis?.charts ?? [];
  const risks = analysis?.risks ?? [];
  const transfer = (analysis?.kind==="reviewed" ? analysis.transferPoints : []).filter(point=>!risks.includes(point));
  const model = analysis?.kind==="reviewed" ? analysis.businessModel : [];
  const ownerAnalysis = analysis?.kind==="owner-approved" ? analysis : null;
  const canWrite = contact.available && !contact.owner && !contact.thread;
  const canAct = archived || canWrite;
  const ownFacts = [
    {label:"Jahresumsatz",value:item.revenue_range? `${item.revenue_range} ${currency}`:undefined},
    {label:"Beschäftigte",value:item.employees_range},
    {label:"Übernahme",value:item.type_of_operation?transferLabels[item.type_of_operation]:undefined},
  ].filter(fact=>Boolean(fact.value));
  const questions = [...new Set(analysis?.questions ?? [])].slice(0,3);
  const financeQuestion = "Wie hoch waren der letzte Jahresumsatz und die Teamgröße?";
  if (canAct && questions.length<3 && !item.revenue_range && !item.employees_range) {
    if (!questions.includes(financeQuestion)) questions.push(financeQuestion);
  }
  const offerSearch = searchHref("/listings",{aktuell:"1",sector:item.category,region:searchRegion});
  const finance = !archived && !isLease && currency==="EUR" && item.asking_price
    ? `/?kaufpreis=${item.asking_price}#finanzierung` : null;
  const locationHeading = Boolean(market.length);
  const transferHeading = Boolean(transfer.length || risks.length);
  const guide = listingGuide(item);
  const breadcrumbs = {
    "@context":"https://schema.org",
    "@type":"BreadcrumbList",
    itemListElement:[
      {"@type":"ListItem",position:1,name:archived?"Frühere Inserate":"Unternehmen",item:`https://www.firmadeal.de/listings${archived?"/archiv":""}`},
      {"@type":"ListItem",position:2,name:title,item:`https://www.firmadeal.de/listings/${id}`},
    ],
  };

  return <div className="fd-page fd-listing-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumbs).replace(/</g,"\\u003c")}}/>
    <div className="fd-wrap">
      <ListingToolbar id={id} title={title} archived={archived} canSave={!archived&&!contact.owner}/>
      <ListingGallery photos={photos} title={title} archived={archived}/>
      <header className="fd-listing-heading">
        <h1>{title}</h1>
        <p className="fd-listing-status">
          <span>{archived ? "Archiv" : "Aktuelles Angebot"}</span><span>{item.category}</span>
          {place&&<span className="fd-listing-location"><MapPin aria-hidden="true" size={15}/>{place}</span>}
        </p>
      </header>
      <div className="fd-listing-grid">
        <ListingInteraction id={id} title={title} price={price} signedIn={Boolean(user)} archived={archived}
          owner={contact.owner} thread={contact.thread} available={contact.available}
          resume={archived?query.suche==="1":query.kontakt==="1"}
          resumeToken={typeof query.entwurf==="string"&&uuid.test(query.entwurf)?query.entwurf:undefined}
          sector={item.category} region={searchRegion}>
          <div className="fd-listing-sidebar-header">
            <p className="fd-listing-price"><span>{priceLabel}</span><strong>{price}</strong></p>
            {!!ownFacts.length&&<dl className="fd-listing-quick-facts">
              {ownFacts.map(({label,value})=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>}
            {archived&&<p className="fd-listing-muted">Verfügbarkeit unbestätigt.</p>}
            {finance&&<Link className="fd-listing-text-link fd-listing-finance" href={finance}>Finanzierung berechnen <ArrowRight aria-hidden="true" size={15}/></Link>}
          </div>
        </ListingInteraction>
        <div className="fd-listing-body">
          {(summary || showOriginal || model.length>0)&&<section className="fd-listing-section" id="betrieb">
            <h2>Über den Betrieb</h2>
            {summary&&<p className="fd-listing-summary">{summary}</p>}
            {showOriginal?<details id="originalbeschreibung" className="fd-listing-disclosure">
              <summary>Originalbeschreibung</summary>
              {title!==item.title&&<p><strong>{item.title}</strong></p>}
              {item.description&&<p className="fd-listing-original">{item.description}</p>}
            </details>:<span id="originalbeschreibung"/>}
            {model.length>0&&<div className="fd-listing-model">
              <h3>So arbeitet der Betrieb</h3>
              <ul>{model.map(line=><li key={line}>{line}</li>)}</ul>
            </div>}
          </section>}
          {ownerAnalysis&&(ownerAnalysis.summary||ownerAnalysis.transferPoints.length>0)&&<section className="fd-listing-section">
            <h2>Branchenanalyse</h2>
            <p className="fd-listing-muted">KI-gestützte Einordnung, zur Anzeige vom Anbieter freigegeben.</p>
            {ownerAnalysis.summary&&<p>{ownerAnalysis.summary}</p>}
            {!!ownerAnalysis.transferPoints.length&&<ul className="fd-listing-points">
              {ownerAnalysis.transferPoints.map(point=><li key={point}>{point}</li>)}
            </ul>}
            <a className="fd-listing-text-link" href={`mailto:info@firmadeal.de?subject=${encodeURIComponent(`Korrektur zur Einordnung ${id}`)}`}>Fehler melden <ArrowRight aria-hidden="true" size={15}/></a>
          </section>}
          <nav className="fd-listing-anchors" aria-label="Zum Abschnitt springen">
            {(summary || showOriginal || model.length>0)&&<a href="#betrieb">Betrieb</a>}
            <a href="#zahlen">Zahlen</a>
            {locationHeading&&<a href="#standort">Standort</a>}
            {transferHeading&&<a href="#uebergabe">Übergabe</a>}
          </nav>
          <section className="fd-listing-section" id="zahlen">
            <h2>Zahlen und Kaufpreis</h2>
            <dl className="fd-listing-numbers">
              {[{label:priceLabel,value:price},...ownFacts].map(({label,value})=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
            {archived&&item.asking_price!==null&&<p className="fd-listing-muted">Preis aus dem ursprünglichen Inserat.</p>}
            {!item.revenue_range&&!item.employees_range&&canAct&&!questions.includes(financeQuestion)&&
              <ListingQuestion id={id} archived={archived} text={financeQuestion} label="Umsatz und Teamgröße erfragen"/>}
          </section>
          {locationHeading&&<section className="fd-listing-section" id="standort">
            <h2>Standort und Markt</h2>
            <div className="fd-listing-charts">{market.slice(0,2).map(chart=><ListingMarketChart key={chart.id} chart={chart}/>)}</div>
          </section>}
          {transferHeading&&<section className="fd-listing-section" id="uebergabe">
            <h2>{transfer.length?"Was wird übergeben?":"Vor der Übergabe prüfen"}</h2>
            {!!transfer.length&&<ul className="fd-listing-points">{transfer.map(point=><li key={point}>{point}</li>)}</ul>}
            {!!risks.length&&<div className="fd-listing-risks">
              {!!transfer.length&&<h3>Vor der Übergabe prüfen</h3>}
              <ul className="fd-listing-points">{risks.map(risk=><li key={risk}>{risk}</li>)}</ul>
            </div>}
          </section>}
          {!!questions.length&&<section className="fd-listing-section">
            <h2>Fragen vor der Übernahme</h2>
            <ol className="fd-listing-questions">{questions.map(question=><li key={question}>
              <p>{question}</p>{canAct&&<ListingQuestion id={id} text={question} archived={archived}/>}
            </li>)}</ol>
          </section>}
          {analysis?.kind==="reviewed"&&<details className="fd-listing-disclosure fd-listing-analysis">
            <summary>KI-gestützte Einordnung und Quellen</summary>
            <p>Stand {new Intl.DateTimeFormat("de-DE",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(analysis.asOf))}. Angaben des Anbieters stehen in der Originalbeschreibung.</p>
            {analysis.warnings.map(warning=><p key={warning}>{warning}</p>)}
            {!!analysis.sources.length&&<ul>{analysis.sources.map(source=><li key={source.url}>{source.url.startsWith("/")?
              <a href="#originalbeschreibung">{source.label}</a>:<a href={source.url} target="_blank" rel="noreferrer">{source.label}</a>}</li>)}</ul>}
            <a className="fd-listing-text-link" href={`mailto:info@firmadeal.de?subject=${encodeURIComponent(`Korrektur zur Einordnung ${id}`)}`}>Fehler melden <ArrowRight aria-hidden="true" size={15}/></a>
          </details>}
          <Link className="fd-listing-text-link" href={guide.href}>{guide.label} <ArrowRight aria-hidden="true" size={15}/></Link>
        </div>
      </div>
      {!!related.length&&<section className="fd-listing-related">
        <div><h2>{archived?"Ähnliche frühere Inserate":"Ähnliche Unternehmen"}</h2>
          <Link className="fd-listing-text-link" href={offerSearch}>Aktuelle Angebote ansehen <ArrowRight aria-hidden="true" size={16}/></Link></div>
        <div className="fd-listing-related-grid">{related.map(other=><BusinessCard key={other.id} item={other} tile/>)}</div>
      </section>}
    </div>
  </div>;
}
