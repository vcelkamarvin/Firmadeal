import type { Metadata } from "next";
import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { confirmedUser,publicDatabase } from "@/lib/firmadeal-db";
import { getSellerDraft,sellerSession } from "@/lib/firmadeal-seller";
import { sellerPhotoEntries } from "@/lib/seller-media";
import { uuid } from "@/lib/firmadeal-input";
import { filters,listSuccessors,successorTitle } from "@/lib/firmadeal-catalog";
import { rankSuccessors } from "@/lib/firmadeal-match";
import { PrivateSellerFields,SellerPreview } from "@/app/sell/SellerPreview";
import { SellerExpectations,SellerPackage } from "@/components/firmadeal/SellerOffer";
import CheckoutButton from "./CheckoutButton";
import "@/app/sell/seller.css";

export const metadata:Metadata = {title:"Vorschau und Zahlung",robots:{index:false,follow:false}};

type Query = {abgebrochen?:string;zahlung?:string};

export default async function Page({params,searchParams}: {params:Promise<{id:string}>;searchParams:Promise<Query>}) {
  const {id} = await params;
  if (!uuid.test(id)) notFound();
  const {abgebrochen,zahlung} = await searchParams;
  const user = await confirmedUser();
  if (!user) redirect(`/login?redirect=${encodeURIComponent(`/einreichen/${id}${zahlung === "zurueck" ? "?zahlung=zurueck" : ""}`)}`);
  const draft = await getSellerDraft(id,user.id);
  if (!draft) notFound();
  const session = sellerSession(draft);
  const paid = Boolean(draft.paid_at || draft.status==="active");
  const isPublic = draft.visibility==="public";
  const published = paid && isPublic ? await publicDatabase()?.from("firmadeal_public_listings").select("id").eq("id",id).maybeSingle() : null;
  const {rows,error:matchesUnavailable} = paid ? {rows:[],error:false} : await listSuccessors(filters({sector:draft.category}),100);
  const matches = rankSuccessors(draft,rows).slice(0,3);
  return <div className="fd-page fd-seller-page fd-interview"><div className="fd-wrap fd-seller-shell">
    <header className="fd-seller-head"><div><Link className="fd-crumb" href="/konto">← Mein Konto</Link><h1>{paid ? "Ihre Einreichung" : "Vorschau und Zahlung"}</h1></div></header>

    <div className="fd-seller-order">
      <div className="fd-form fd-seller-order-preview">
        <div className="fd-seller-draft-note"><span>{isPublic ? "Öffentlich nach Prüfung" : "Nur gezielt vorstellen"}</span>
          {!paid && <Link className="fd-text-link" href={`/sell?entwurf=${id}&schritt=3`}>Entwurf bearbeiten</Link>}</div>
        <SellerPreview data={session.data} photos={sellerPhotoEntries(session.photos)} analysisSections={session.analysisSections} full/>
        <PrivateSellerFields data={session.data}/>
        {!paid && Boolean(matches.length || matchesUnavailable || draft.successor_id) && <section className="fd-card fd-form">
          <h2 className="fd-small-title">Passende Kaufgesuche</h2>
          {matchesUnavailable ? <p>Kaufgesuche können gerade nicht geladen werden.</p>
            : matches.length ? matches.map(({person}) => <Link className="fd-text-link" key={person.id} href={`/kaufgesuche/${person.id}`}>{successorTitle(person)}</Link>)
            : null}
          {draft.successor_id && <Link className="fd-text-link" href={`/kaufgesuche/${draft.successor_id}`}>Ausgewähltes Kaufgesuch ansehen</Link>}
        </section>}
      </div>
      <aside className="fd-card fd-form fd-seller-payment">
        {!paid && <Link className="fd-text-link fd-seller-mobile-edit" href={`/sell?entwurf=${id}&schritt=3`}>Entwurf bearbeiten</Link>}
        {paid ? <><h2 className="fd-small-title">Einreichung bestätigt</h2>
          <p>{published?.data ? "Ihr Inserat ist im Marktplatz sichtbar." : isPublic ? "Firmadeal prüft Ihr Inserat." : "Sie wählen im Konto, wem Sie den Betrieb vorstellen."}</p>
          {published?.data ? <Link className="fd-button" href={`/listings/${id}`}>Zum Inserat</Link> : <Link className="fd-button" href="/konto">Zum Inserat im Konto</Link>}
          {draft.paid_at && <Link className="fd-text-link" href={`/einreichen/${id}/beleg`}>Zahlungsbeleg</Link>}
        </> : <>
          <SellerPackage/>
          <p>{isPublic ? "Firmadeal prüft Ihr Inserat vor der Veröffentlichung." : "Sie wählen im Konto, wem Sie den Betrieb vorstellen."}</p>
          {abgebrochen && <p role="status">Zahlung abgebrochen. Ihr Entwurf ist gespeichert.</p>}
          {draft.seller_photos_pending ? <p role="status">Bitte speichern Sie zuerst Ihre Fotos im Entwurf.</p>
            : <CheckoutButton id={id} revision={session.revision} returning={zahlung==="zurueck"} hasCheckout={Boolean(draft.checkout_session_id)}/>}
          <Link className="fd-text-link" href="/agb#widerruf">AGB und Widerruf</Link>
        </>}
      </aside>
    </div>
    {!paid && <SellerExpectations privateOnly={!isPublic}/>}
  </div></div>;
}
