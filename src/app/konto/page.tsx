import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SearchAlert } from "@/components/firmadeal/MarketActions";
import SignOut from "@/components/firmadeal/SignOut";
import { AccountAction } from "@/components/firmadeal/Contact";
import { BusinessCard } from "@/components/firmadeal/Market";
import { confirmedUser,privateDatabase } from "@/lib/firmadeal-db";
import { filters, getBusiness, listSuccessors, searchHref, successorTitle, type Business, type Filters } from "@/lib/firmadeal-catalog";

import { rankSuccessors } from "@/lib/firmadeal-match";

export const metadata: Metadata = {title:"Mein Konto",robots:{index:false,follow:false}};
export const dynamic = "force-dynamic";

export default async function Page({searchParams}: {searchParams:Promise<{payment?:string}>}) {
  const user = await confirmedUser();
  if (!user) redirect("/login?redirect=%2Fkonto");
  const db = privateDatabase();
  if (!db) return <div className="fd-page"><div className="fd-wrap fd-page-head"><h1>Mein Konto</h1><p>Das Konto ist vorübergehend nicht verfügbar.</p></div></div>;
  const [profile,threads,searches,stars,owned] = await Promise.all([
    db.from("firmadeal_successors").select("id,visibility,confirmed_at").eq("user_id",user.id).maybeSingle(),
    db.from("firmadeal_threads").select("id,shared_title,state,created_at").or(`owner_id.eq.${user.id},buyer_id.eq.${user.id}`).order("created_at",{ascending:false}).limit(40),
    db.from("firmadeal_searches").select("filters,alert_frequency").eq("user_id",user.id).order("created_at",{ascending:false}).limit(40),
    db.from("firmadeal_favourites").select("listing_id").eq("user_id",user.id).order("created_at",{ascending:false}).limit(24),
    db.from("listings").select("id,title,status,visibility,paid_at,approved_at,successor_id,category,country,region,type_of_operation,asking_price").eq("user_id",user.id).order("updated_at",{ascending:false}).limit(40),
  ]);
  const favorites = (await Promise.all((stars.data ?? []).map((item) => getBusiness(item.listing_id)))).filter((item):item is Business => Boolean(item));
  const suggestions = new Map(await Promise.all((owned.data ?? []).slice(0,8).map(async (item) => {
    const {rows} = await listSuccessors(filters({sector:item.category}),100);
    return [item.id,rankSuccessors(item,rows).slice(0,3)] as const;
  })));
  const {payment} = await searchParams;

  return <div className="fd-page"><header className="fd-wrap fd-page-head"><h1>Mein Konto</h1><p>Verwalten Sie Betriebe, Kaufgesuche, gespeicherte Suchen und Nachrichten.</p></header>
    <div className="fd-wrap fd-form">
      {payment === "return" && <p className="fd-status">Maßgeblich ist der Zahlungsstatus unten. Die Bestätigung durch den Zahlungsdienst kann einen Moment dauern.</p>}
      <div className="fd-two"><section className="fd-card fd-form"><h2 className="fd-small-title">Meine Betriebe</h2>
        {owned.error ? <p>Die Betriebe konnten nicht geladen werden.</p> : !owned.data?.length ? <p>Sie haben noch keinen Betrieb gespeichert.</p> : owned.data.map((item) =>
          <article key={item.id} className="fd-card fd-form"><h3>{item.title}</h3>
            <p>{item.paid_at ? "Zahlung bestätigt" : "Entwurf · Zahlung offen"} · {item.visibility === "private" ? "Privat" : item.approved_at ? "Freigegeben" : "Prüfung offen"}</p>
            {!item.paid_at && <Link className="fd-text-link" href={`/einreichen/${item.id}`}>Entwurf und Vorschau öffnen</Link>}
            {item.paid_at && item.successor_id && <Link className="fd-text-link" href={`/kaufgesuche/${item.successor_id}`}>Ausgewählten Nachfolger ansehen</Link>}
            {suggestions.get(item.id)?.map(({person,reasons}) => <div key={person.id}>
              <Link className="fd-text-link" href={`/kaufgesuche/${person.id}`}>{successorTitle(person)}</Link><p>{reasons.join(" ")}</p>
            </div>)}
            {item.visibility === "public" && <AccountAction endpoint="/api/nachfolge/betrieb" payload={{id:item.id}} label="Öffentlichkeit widerrufen" completion="Der Betrieb ist privat."/>}
          </article>)}
        <Link className="fd-button fd-button-outline" href="/sell">Betrieb vorbereiten</Link>
      </section><section className="fd-card fd-form"><h2 className="fd-small-title">Mein Kaufgesuch</h2>
        {profile.data ? <>{Date.now()-new Date(profile.data.confirmed_at).getTime() >= 60*86400000 &&
          <p>Bestätigen Sie Ihre Suche, wenn Ihre Kriterien weiterhin gelten.</p>}<p>{profile.data.visibility === "public" && Date.now() - new Date(profile.data.confirmed_at).getTime() < 90*86400000 ? "Öffentlich sichtbar" : "Privat oder abgelaufen"}</p>
          <Link className="fd-button fd-button-outline" href="/kaeufer">Bearbeiten und Aktivität bestätigen</Link>
          {profile.data.visibility === "public" && <AccountAction endpoint="/api/nachfolge/profil" method="DELETE" label="Gesuch privat stellen" completion="Ihr Gesuch ist nicht mehr öffentlich."/>}</>
          : <Link className="fd-button fd-button-outline" href="/kaeufer">Kaufgesuch anlegen</Link>}
        <h2 className="fd-small-title">Gespeicherte Suchen</h2>
        {searches.data?.length ? searches.data.map(({filters,alert_frequency}) => {
          const href = searchHref("/listings",filters as Filters);
          return <div key={href} className="fd-form"><Link className="fd-text-link" href={href}>
            {[filters.q,filters.sector,filters.region].filter(Boolean).join(" · ") || "Alle Unternehmen"}</Link>
            <SearchAlert href={href} frequency={alert_frequency}/></div>;
        }) : <p>Sie können Ihre Kriterien im Unternehmenskatalog speichern.</p>}
      </section></div>
      <section className="fd-card fd-form"><h2 className="fd-small-title">Nachrichten</h2>
        {threads.error ? <p>Die Nachrichten konnten nicht geladen werden.</p> : !threads.data?.length ? <p>Sie haben noch keine Nachrichten.</p> : threads.data.map((item) =>
          <Link key={item.id} className="fd-text-link" href={`/konto/nachrichten/${item.id}`}>{item.shared_title} · {new Date(item.created_at).toLocaleDateString("de-DE")}</Link>)}
      </section>
      <div><SignOut/></div>
      {!!favorites.length && <section className="fd-form"><h2 className="fd-small-title">Merkliste</h2>
        {favorites.map((item) => <div key={item.id}><BusinessCard item={item}/>
          <AccountAction endpoint="/api/nachfolge/merken" payload={{id:item.id,remove:true}} label="Entfernen" completion="Aus der Merkliste entfernt."/></div>)}</section>}
    </div>
  </div>;
}
