import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { budget, getSuccessor, roles, successorTitle } from "@/lib/firmadeal-catalog";
import { confirmedUser, privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";
import { ListingInquiry } from "@/components/firmadeal/ListingInquiry";
import { Contact } from "@/components/firmadeal/Contact";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {title:"Kaufgesuch ansehen",robots:{index:false,follow:true}};
export default async function Page({params}: {params:Promise<{id:string}>}) {
  const {id} = await params;
  if (!uuid.test(id)) notFound();
  const item = await getSuccessor(id);
  if (!item) notFound();
  const viewer = await confirmedUser();
  const db = privateDatabase();
  const ownProfile = viewer && db ? await db.from("firmadeal_successors").select("id").eq("user_id",viewer.id).maybeSingle() : null;
  const mine = ownProfile?.data?.id === id;
  const {data: choices} = viewer && db && !mine ? await db.from("listings").select("id,title").eq("user_id",viewer.id)
    .not("paid_at","is",null).gt("plan_expires_at",new Date().toISOString()).order("updated_at",{ascending:false}) : {data:[]};

  return <div className="fd-page fm-request">
    <header className="fd-wrap fd-page-head"><Link className="fd-crumb" href="/kaufgesuche">← Kaufgesuche</Link>
      <p className="fd-kicker">{roles[item.role]}</p><h1>{successorTitle(item)}</h1><p>{item.sector} · {item.region}</p>
      {!mine&&<a className="fd-button fd-buyer-jump" href="#betrieb-vorschlagen">Nachricht schreiben</a>}
    </header>
    <div className="fd-wrap fd-detail"><article className="fd-card fd-prose">
      <h2>Beruflicher Hintergrund</h2><p>{item.profession}{item.years === null ? "" : ` · ${item.years} Jahre Erfahrung`}</p>
      <h2>Was gesucht wird</h2><dl className="fd-facts">
        <div><dt>Branche</dt><dd>{item.sector}</dd></div><div><dt>Region</dt><dd>{item.region}</dd></div>
        <div><dt>{item.role === "lease" ? "Pacht pro Monat" : "Budget"}</dt><dd>{budget(item)}</dd></div>
        <div><dt>Zeithorizont</dt><dd>{item.months ? `Bis ${item.months} Monate` : "Noch offen"}</dd></div>
      </dl><p>Die Suchkriterien stammen von der betreffenden Person. Die E-Mail-Adresse wurde bestätigt.</p>
    </article><aside className="fd-card fd-form" id="betrieb-vorschlagen">
      <h2 className="fd-small-title">{mine?"Ihr Kaufgesuch":"Nachricht schreiben"}</h2>
      {mine ? <Link className="fd-button fd-button-outline" href="/kaeufer">Gesuch bearbeiten</Link> : <>
        <ListingInquiry target="buyer" id={id} email={viewer?.email} currency={item.currency} isLease={item.role==="lease"}/>
        {choices?.length ? <details className="fd-propose-option">
          <summary>Vorhandenes Inserat vorschlagen</summary>
          <Contact successor={id} choices={choices}/>
        </details> : <div className="fd-propose-option fd-form">
          <Link className="fd-button fd-button-outline" href={`/sell?nachfolger=${id}`}>Betrieb vorschlagen</Link>
          {!viewer && <Link className="fd-text-link" href={`/login?redirect=${encodeURIComponent(`/kaufgesuche/${id}`)}`}>Anmelden und Betrieb auswählen</Link>}
        </div>}
      </>}
    </aside></div>
  </div>;
}
