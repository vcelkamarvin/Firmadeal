import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBusiness, money } from "@/lib/firmadeal-catalog";
import { confirmedUser } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";
import { listingPhotos } from "@/lib/firmadeal-photos";
import { sectorOverview } from "@/lib/firmadeal-sectors";
import { BusinessPhoto } from "@/components/firmadeal/BusinessPhoto";
import { PreviewProposal } from "@/components/firmadeal/PreviewProposal";
import { findPreviewOffer } from "@/lib/firmadeal-preview-offers";
import { AccountAction, Contact } from "@/components/firmadeal/Contact";

export const dynamic = "force-dynamic";
const lookup = cache((id:string) => uuid.test(id) ? getBusiness(id,true) : null);

export async function generateMetadata({params}: {params:Promise<{id:string}>}): Promise<Metadata> {
  const {id} = await params;
  const item = await lookup(id);
  if (!item) return {title:"Inserat nicht gefunden",robots:{index:false}};
  const place = item.region || ({DE:"Deutschland",AT:"Österreich",CH:"Schweiz"}[item.country] ?? item.country);
  const title = place && !item.title.toLocaleLowerCase("de").includes(place.toLocaleLowerCase("de")) ? `${item.title} · ${place}` : item.title;
  const excerpt = (item.description ?? "").replace(/\s+/g," ").trim();
  const description = excerpt
    ? excerpt.length > 158 ? excerpt.slice(0,157).replace(/\s+\S*$/,"") + "…" : excerpt
    : `Unternehmensangebot zur Übernahme in ${place}. Branche: ${item.category}. Details und Kontakt auf Firmadeal.`;
  const url = `/listings/${id}`;
  const [cover] = listingPhotos(item.images,item.archived);
  return {title,description,alternates:{canonical:url},
    robots:{index:!item.archived && process.env.VERCEL_ENV!=="preview",follow:true},
    openGraph:{title,description,url,type:"website",images:cover ? [{url:cover,alt:"Foto zum Unternehmensangebot"}] : ["/opengraph-image"]},
  };
}

export default async function Page({params,searchParams}: {
  params:Promise<{id:string}>;searchParams:Promise<{kontakt?:string}>;
}) {
  const {id} = await params;
  const [item,user,query] = await Promise.all([lookup(id),confirmedUser(),searchParams]);
  if (!item) notFound();
  const currency = item.country === "CH" ? "CHF" : "EUR";
  const [cover,...gallery] = listingPhotos(item.images,item.archived);
  const overview = sectorOverview(item.category);
  return <div className="fd-page">
    <header className="fd-wrap fd-page-head">
      <Link className="fd-crumb" href={item.archived ? "/listings/archiv" : "/listings"}>{item.archived ? "← Frühere Inserate" : "← Unternehmen"}</Link>
      <p className="fd-meta">{item.archived&&<span className="fd-tag">Archiv</span>}{item.category} · {item.region || item.country}</p>
      <h1>{item.title}</h1>
      <dl className="fd-facts">
        <div><dt>{item.archived?"Früherer Angebotspreis":"Kaufpreis"}</dt><dd>{item.asking_price === null ? (item.archived?"Keine Angabe":"Auf Anfrage") : money(item.asking_price,currency)}</dd></div>
        <div><dt>Jahresumsatz</dt><dd>{item.revenue_range ? item.revenue_range + ` ${currency}` : "Keine Angabe"}</dd></div>
        <div><dt>Beschäftigte</dt><dd>{item.employees_range ?? "Keine Angabe"}</dd></div>
      </dl>
      <div className="fd-actions">
      {item.archived ? <Link className="fd-button fd-detail-jump" href={`/kaeufer?sector=${encodeURIComponent(item.category)}${item.region ? "&region="+encodeURIComponent(item.region):""}`}>Ähnlichen Betrieb suchen</Link>
        : <a className="fd-button fd-detail-jump" href="#kontakt">Nachricht schreiben</a>}
      {!item.archived && currency==="EUR" && item.asking_price && <Link className="fd-button fd-button-outline fd-detail-jump"
        href={`/?kaufpreis=${item.asking_price}#finanzierung`}>Finanzierung berechnen</Link>}
      </div>
    </header>
    <div className="fd-wrap fd-detail fd-company-detail">
      {cover && <div className="fd-detail-photos">
        <BusinessPhoto src={cover} alt="Hauptfoto des Inserats" wide priority/>
        {!!gallery.length && <div className="fd-photo-grid">
          {gallery.map((src,index) => <a key={src} href={src} target="_blank" rel="noreferrer">
            <BusinessPhoto src={src} alt={`Foto ${index+2} des Inserats öffnen`}/>
          </a>)}
        </div>}
      </div>}
      {item.archived ? <aside className="fd-card fd-form fd-company-contact">
        <h2 className="fd-small-title">Früheres Inserat</h2>
        <p>Dieses Inserat stammt aus dem Archiv. Der Betrieb ist hier derzeit nicht als verfügbar bestätigt.</p>
        <Link className="fd-text-link" href={`/listings?aktuell=1&sector=${encodeURIComponent(item.category)}`}>Aktuelle Angebote der Branche ansehen</Link>
        <Link className="fd-text-link" href={`/listings/archiv?sector=${encodeURIComponent(item.category)}`}>Weitere frühere Inserate der Branche ansehen</Link>
      </aside> : <aside className="fd-card fd-form fd-company-contact" id="kontakt">
        <h2 className="fd-small-title">Kontakt aufnehmen</h2>
        {findPreviewOffer(id) ? <PreviewProposal id={id} question/> : <>
          <Contact listing={id} signedIn={Boolean(user)} resume={query.kontakt==="1"}/>
          <AccountAction endpoint="/api/nachfolge/merken" payload={{id}} label="Betrieb merken" completion="Betrieb vorgemerkt." forward={`/listings/${id}`}/>
        </>}
      </aside>}
      <div className="fd-form fd-company-description">
        {item.description&&<article className="fd-card fd-prose"><h2>Über den Betrieb</h2><p>{item.description}</p></article>}
        <section className="fd-card fd-prose"><h2>Branchenüberblick</h2>
          <p>{overview.text}</p><p>{overview.check}</p>
        </section>
      </div>
    </div>
  </div>;
}
