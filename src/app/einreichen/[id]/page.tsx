import type { Metadata } from "next";
import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { confirmedUser } from "@/lib/firmadeal-db";
import { getSellerDraft } from "@/lib/firmadeal-seller";
import { uuid } from "@/lib/firmadeal-input";
import { filters,listSuccessors,successorTitle } from "@/lib/firmadeal-catalog";
import { rankSuccessors } from "@/lib/firmadeal-match";
import { listingPrice } from "@/lib/firmadeal-payment";
import { money } from "@/lib/firmadeal-format";
import { listingPhotos } from "@/lib/firmadeal-photos";
import { BusinessPhoto } from "@/components/firmadeal/BusinessPhoto";
import CheckoutButton from "./CheckoutButton";

export const metadata:Metadata = {title:"Inserat und Leistung prüfen",robots:{index:false,follow:false}};

export default async function Page({params,searchParams}: {params:Promise<{id:string}>;searchParams:Promise<{abgebrochen?:string}>}) {
  const {id} = await params;
  if(!uuid.test(id))notFound();
  const user=await confirmedUser();
  if(!user)redirect(`/login?redirect=${encodeURIComponent(`/einreichen/${id}`)}`);
  const draft=await getSellerDraft(id,user.id);
  if(!draft)notFound();
  const {abgebrochen}=await searchParams;
  const paid=Boolean(draft.paid_at || draft.status==="active");
  const isPublic=draft.visibility==="public";
  const {rows,error:matchesUnavailable} = await listSuccessors(filters({sector:draft.category}),100);
  const matches = rankSuccessors(draft,rows).slice(0,3);
  return <div className="fd-page">
    <header className="fd-wrap fd-page-head"><Link className="fd-crumb" href="/konto">← Meine Unternehmen</Link>
      <h1>Inserat und Leistung prüfen</h1>{abgebrochen&&<p role="status">Die Zahlung wurde abgebrochen. Ihr Entwurf ist gespeichert.</p>}
    </header>
    <div className="fd-wrap fd-detail fd-order">
      <div className="fd-form">
        <article className="fd-card fd-form">
          <div className="fd-result-head"><h2 className="fd-small-title">Inseratsvorschau</h2>
            {!paid&&<Link className="fd-text-link" href={`/sell?entwurf=${id}`}>Entwurf bearbeiten</Link>}</div>
          <span className="fd-tag fd-order-tag">{isPublic ? "Öffentlich nach Prüfung" : "Nur gezielte Vorstellung"}</span>
          <h3>{draft.title}</h3>
          {!!listingPhotos(draft.images).length && <div className="fd-photo-grid">
            {listingPhotos(draft.images).map((src,index)=><BusinessPhoto key={src} src={src} alt={`Inseratsfoto ${index+1}`}/>)}
          </div>}
          <p>{draft.category} · {draft.region||draft.country}</p>
          {!!draft.description&&<p className="fd-order-description">{draft.description}</p>}
          <dl className="fd-facts">
            <div><dt>Kaufpreis</dt><dd>{draft.asking_price!==null&&!draft.price_confidential ? money(draft.asking_price,draft.country==="CH"?"CHF":"EUR") : "Auf Anfrage"}</dd></div>
            <div><dt>Beschäftigte</dt><dd>{draft.employees_range||"Keine Angabe"}</dd></div>
            <div><dt>Umsatzspanne</dt><dd>{draft.revenue_range||"Keine Angabe"}</dd></div>
          </dl>
          <p>Firmenname, Stadt, EBITDA und Kontaktdaten stehen nicht in der öffentlichen Vorschau.</p>
        </article>
        <section className="fd-card fd-form">
          <h2 className="fd-small-title">So geht es nach der Zahlung weiter</h2>
          <ol className="fd-order-steps">
            <li>{isPublic ? "Firmadeal prüft Ihr Inserat vor der Veröffentlichung." : "Der Eintrag bleibt privat. Sie wählen, wem Sie den Betrieb vorstellen."}</li>
            <li>Sie senden oder erhalten Anfragen in Ihrem Firmadeal-Konto.</li>
            <li>Sie wählen aus, mit wem Sie die Übergabe besprechen.</li>
          </ol>
          {draft.successor_id && <Link className="fd-text-link" href={`/kaufgesuche/${draft.successor_id}`}>Ausgewähltes Kaufgesuch ansehen</Link>}
        </section>
        <section className="fd-card fd-form">
          <h2 className="fd-small-title">Passende Kaufgesuche</h2>
          {matchesUnavailable ? <p>Kaufgesuche können gerade nicht geladen werden.</p>
            : matches.length ? matches.map(({person})=><Link className="fd-text-link" key={person.id} href={`/kaufgesuche/${person.id}`}>{successorTitle(person)}</Link>)
            : <p>Derzeit gibt es kein passendes öffentliches Kaufgesuch. Sie können Ihren Entwurf im Konto lassen und später einreichen.</p>}
        </section>
      </div>
      <aside className="fd-card fd-form">
        <h2 className="fd-small-title">Einreichung</h2>
        <p>Ein Betrieb · Laufzeit ab Zahlung: 365 Tage</p>
        <dl className="fd-facts"><div><dt>Einmaliger Gesamtpreis</dt><dd className="fd-order-price">{money(listingPrice/100)}</dd></div></dl>
        <p>Kein Abo. Keine Verkaufsprovision.</p>
        {paid ? <Link className="fd-button" href="/konto">Zum Konto</Link> : <CheckoutButton id={id}/>}
        <Link className="fd-text-link" href="/agb">AGB und Widerruf</Link>
      </aside>
    </div>
  </div>;
}
