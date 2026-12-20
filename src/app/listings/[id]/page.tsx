import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBusiness, money } from "@/lib/firmadeal-catalog";
import { confirmedUser } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";
import { AccountAction, Contact } from "@/components/firmadeal/Contact";

export const dynamic = "force-dynamic";
const lookup = cache((id:string) => uuid.test(id) ? getBusiness(id) : null);

export async function generateMetadata({params}: {params:Promise<{id:string}>}): Promise<Metadata> {
  const {id} = await params;
  const item = await lookup(id);
  return item ? {title:item.title,description:`Betriebsübernahme in ${item.region || item.country} · ${item.category}`,
    alternates:{canonical:`/listings/${id}`}} : {title:"Inserat nicht gefunden",robots:{index:false}};
}

export default async function Page({params}: {params:Promise<{id:string}>}) {
  const {id} = await params;
  const [item,user] = await Promise.all([lookup(id),confirmedUser()]);
  if (!item) notFound();
  const currency = item.country === "CH" ? "CHF" : "EUR";
  return <div className="fd-page"><header className="fd-wrap fd-page-head">
    <Link className="fd-crumb" href="/listings">← Unternehmen</Link>
    <p className="fd-kicker">{item.category} · {item.region || item.country}</p><h1>{item.title}</h1>
    <dl className="fd-facts"><div><dt>Kaufpreis</dt><dd>{item.asking_price === null ? "Auf Anfrage" : money(item.asking_price,currency)}</dd></div>
      <div><dt>Jahresumsatz</dt><dd>{item.annual_revenue === null ? "Keine Angabe" : money(item.annual_revenue,currency)}</dd></div>
      <div><dt>Beschäftigte</dt><dd>{item.employees ?? "Keine Angabe"}</dd></div></dl></header>
    <div className="fd-wrap fd-detail"><article className="fd-card fd-prose"><h2>Über den Betrieb</h2><p>{item.description}</p></article>
      <aside className="fd-card fd-form"><h2 className="fd-small-title">Kontakt aufnehmen</h2>
        {user ? <Contact listing={id}/> : <Link className="fd-button" href={`/login?redirect=%2Flistings%2F${id}`}>Anmelden und Anfrage schreiben</Link>}
        <AccountAction endpoint="/api/nachfolge/merken" payload={{id}} label="Betrieb merken" completion="Betrieb vorgemerkt." forward={`/listings/${id}`}/></aside></div>
  </div>;
}
