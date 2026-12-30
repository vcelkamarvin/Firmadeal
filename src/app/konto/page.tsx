import { money } from "@/lib/firmadeal-format";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight,Building2,ChevronDown } from "lucide-react";
import { SearchAlert } from "@/components/firmadeal/MarketActions";
import SignOut from "@/components/firmadeal/SignOut";
import { AccountAction } from "@/components/firmadeal/Contact";
import { BusinessCard } from "@/components/firmadeal/Market";
import { BusinessPhoto } from "@/components/firmadeal/BusinessPhoto";
import { confirmedUser,privateDatabase } from "@/lib/firmadeal-db";
import { filters,getBusiness,listSuccessors,searchHref,successorCutoff,successorTitle,type Business,type Filters } from "@/lib/firmadeal-catalog";
import { dateLabel } from "@/lib/firmadeal-blog";
import { listingPhotos } from "@/lib/firmadeal-photos";
import { canEditPaidListing } from "@/lib/firmadeal-seller";
import { rankSuccessors } from "@/lib/firmadeal-match";

export const metadata: Metadata = {title:"Mein Konto",robots:{index:false,follow:false}};
export const dynamic = "force-dynamic";

const main={
  uebersicht:"Übersicht",nachrichten:"Nachrichten",inserate:"Inserate",suchprofil:"Suchprofil",
};
const more={
  merkliste:"Merkliste",suchauftraege:"Suchaufträge",rechnungen:"Rechnungen",einstellungen:"Einstellungen",
};
const sections={...main,...more};
type Section=keyof typeof sections;
type Query={payment?:string;bereich?:string;listing?:string;gespeichert?:string};
const sectionUrl=(section:string)=>section==="uebersicht"?"/konto":`/konto?bereich=${section}`;

function AccountNavigation({section}:{section:Section}) {
  const links=(group:Record<string,string>)=>Object.entries(group).map(([key,label])=><Link aria-current={section===key?"page":undefined} key={key} href={sectionUrl(key)}>{label}</Link>);
  return <nav className="fd-account-nav" aria-label="Kontobereiche">
    <div>{links(main)}</div>
    <div className="fd-account-extra">{links(more)}</div>
    <details className="fd-account-more">
      <summary aria-current={Object.hasOwn(more,section)?"true":undefined}>Mehr <ChevronDown size={14}/></summary><div>{links(more)}</div>
    </details>
  </nav>;
}

export default async function Page({searchParams}: {searchParams:Promise<Query>}) {
  const {payment,bereich,listing,gespeichert}=await searchParams;
  const section=bereich&&Object.hasOwn(sections,bereich)?bereich as Section:payment==="return"?"inserate":"uebersicht";
  const user=await confirmedUser();
  if (!user) redirect(`/login?redirect=${encodeURIComponent(sectionUrl(section))}`);
  const db=privateDatabase();
  if (!db) return <div className="fd-page"><div className="fd-wrap fd-page-head"><h1>Mein Konto</h1><p>Das Konto ist vorübergehend nicht verfügbar.</p></div></div>;
  const [profile,threads,searches,stars,owned,payments,offers,incomingListings]=await Promise.all([
    section==="suchprofil" ? db.from("firmadeal_successors").select("id,visibility,confirmed_at").eq("user_id",user.id).maybeSingle():null,
    section==="uebersicht"||section==="nachrichten" ? db.from("firmadeal_threads").select("id,shared_title,state,created_at,initiator_id").or(`owner_id.eq.${user.id},buyer_id.eq.${user.id}`).order("created_at",{ascending:false}).limit(40):null,
    section==="suchauftraege" ? db.from("firmadeal_searches").select("filters,alert_frequency").eq("user_id",user.id).order("created_at",{ascending:false}).limit(40):null,
    section==="merkliste" ? db.from("firmadeal_favourites").select("listing_id").eq("user_id",user.id).order("created_at",{ascending:false}).limit(24):null,
    section==="uebersicht"||section==="inserate"||section==="rechnungen" ? db.from("listings").select("id,title,status,visibility,paid_at,approved_at,successor_id,category,country,region,type_of_operation,asking_price,images,is_example,plan_expires_at,updated_at,checkout_session_id").eq("user_id",user.id).order("updated_at",{ascending:false}).limit(40):null,
    section==="rechnungen" ? db.from("payments").select("id,amount,created_at,status,listing_id").eq("user_id",user.id).order("created_at",{ascending:false}).limit(40):null,
    section==="nachrichten" ? db.from("firmadeal_successor_inquiries")
      .select("id,sender_email,sender_phone,offer_amount,currency,message,created_at")
      .eq("recipient_id",user.id).order("created_at",{ascending:false}).limit(40):null,
    // Bind private replies to both the original recipient and the current listing owner.
    section==="nachrichten" ? db.from("inquiries")
      .select("id,sender_email,sender_phone,offer_amount,currency:offer_currency,message,created_at,listings!inner(user_id,title),firmadeal_mail_outbox!inner(account_id)")
      .eq("inquiry_type","listing_contact").eq("listings.user_id",user.id)
      .eq("firmadeal_mail_outbox.account_id",user.id).order("created_at",{ascending:false}).limit(40):null,
  ]);
  const directMessages = [
    ...(offers?.data ?? []).map(offer=>({...offer,subject:"Anfrage zu Ihrem Kaufgesuch"})),
    ...(incomingListings?.data ?? []).map(offer=>{
      const listing = Array.isArray(offer.listings) ? offer.listings[0] : offer.listings;
      return {...offer,subject:listing?.title || "Anfrage zu Ihrem Inserat"};
    }),
  ].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
  const favorites=(await Promise.all((stars?.data??[]).map(item=>getBusiness(item.listing_id)))).filter((item):item is Business=>Boolean(item));
  const favouritesSection=section==="merkliste";
  const listings=owned?.data??[];
  const messages=threads?.data??[];
  const incoming=messages.find(item=>item.state==="pending"&&item.initiator_id!==user.id);
  const draft=listings.find(item=>!item.paid_at&&item.status==="draft"&&!item.is_example);
  const archiveCandidates=listings.filter(item=>item.is_example).map(item=>item.id);
  const {data:archiveRows} = archiveCandidates.length ? await db.from("firmadeal_public_listing_archive").select("id").in("id",archiveCandidates):{data:null};
  const archiveIds=new Set(archiveRows?.map(item=>item.id));
  const archived=listings.find(item=>archiveIds.has(item.id));
  const submitted=listings.find(item=>item.paid_at&&!item.is_example);
  const titleFor=(listingId:string)=>listings.find(item=>item.id===listingId)?.title??"Inserat";
  const firstAction=incoming?{href:`/konto/nachrichten/${incoming.id}`,label:"Neue Anfrage beantworten",title:incoming.shared_title}
    :draft?{href:`/sell?entwurf=${draft.id}`,label:"Entwurf fortsetzen",title:draft.title}
    :archived?{href:`/konto/archiv/${archived.id}`,label:"Verfügbarkeit bestätigen",title:archived.title}
    :submitted?{href:sectionUrl("inserate"),label:"Inserat und Status ansehen",title:submitted.title}
    :{href:"/sell",label:"Betrieb anbieten",title:"Ein Inserat vorbereiten"};
  const suggestions=new Map(await Promise.all((section==="inserate"?listings.filter(item=>item.paid_at&&!item.is_example).slice(0,8):[]).map(async item=>{
    const {rows}=await listSuccessors(filters({sector:item.category}),100);
    return [item.id,rankSuccessors(item,rows).slice(0,3)] as const;
  })));
  const paidListing=listings.find(item=>item.id===listing);
  const paidMessage=owned?.error ? "Der Zahlungsstatus ist vorübergehend nicht verfügbar."
    :paidListing?.paid_at ? "Zahlung und Einreichung bestätigt."
    :paidListing?.checkout_session_id ? "Die Zahlungsbestätigung steht noch aus. Bitte aktualisieren Sie diese Seite in Kürze."
    :"Den bestätigten Zahlungsstatus finden Sie beim jeweiligen Inserat.";

  return <div className="fd-page fd-account">
    <header className="fd-wrap fd-page-head"><h1>Mein Konto</h1></header>
    <div className="fd-wrap fd-account-layout">
      <AccountNavigation section={section}/>
      <div className="fd-form fd-account-content">
        {payment==="return"&&<p className="fd-status" role="status">{paidMessage}</p>}
        {section==="uebersicht"&&<section className="fd-card fd-form">
          <h2 className="fd-small-title">{firstAction.title}</h2>
          <div><Link className="fd-button" href={firstAction.href}>{firstAction.label} <ArrowRight size={16}/></Link></div>
        </section>}

        {section==="inserate"&&<section className="fd-form">
          <div className="fd-result-head"><h2 className="fd-small-title">Meine Inserate</h2><Link className="fd-text-link" href="/sell">Inserat erstellen <ArrowRight size={16}/></Link></div>
          {owned?.error ? <p className="fd-status">Die Inserate konnten nicht geladen werden.</p> : !listings.length ? <p>Hier erscheinen Ihre Entwürfe und eingereichten Inserate.</p> : listings.map(item=>{
            const [image]=listingPhotos(item.images,Boolean(item.is_example));
            const expires=dateLabel(item.plan_expires_at);
            const draft=!item.paid_at&&!item.is_example&&item.status==="draft";
            const editPaid=canEditPaidListing(item);
            const expired=item.status==="expired"||Boolean(item.plan_expires_at&&Date.parse(item.plan_expires_at)<=Date.now());
            const listed=item.approved_at&&item.visibility==="public"&&item.status==="active"&&!item.is_example&&!expired;
            const state=item.is_example?"Archiv":expired?"Abgelaufen":listed?"Öffentlich":draft?"Entwurf":item.status==="paused"?"Pausiert":item.visibility==="private"?"Privat":"Prüfung offen";
            return <article key={item.id} className="fd-card fd-account-listing">
              <div className="fd-account-thumb">{image?<BusinessPhoto src={image} alt=""/>:<Building2 aria-hidden="true" size={20}/>}</div>
              <div className="fd-form">
                <div><h3>{item.title}</h3>
                  <p className="fd-meta"><span className="fd-tag">{state}</span>
                    {item.paid_at&&<span>Zahlung bestätigt</span>}
                    {draft&&<span>{item.checkout_session_id?"Zahlung in Klärung":"Zahlung offen"}</span>}
                    {expires&&<span>Laufzeit bis {expires}</span>}</p>
                </div>
                {gespeichert===item.id&&editPaid&&<p role="status">Änderungen gespeichert.</p>}
                <div className="fd-actions">
                  {(draft||editPaid)&&<Link className="fd-text-link" href={`/sell?entwurf=${item.id}`}>Bearbeiten</Link>}
                  {(draft||editPaid)&&<Link className="fd-text-link" href={`/sell?entwurf=${item.id}&schritt=2#fotos`}>Fotos</Link>}
                  {(draft||editPaid)&&<Link className="fd-text-link" href={`/sell?entwurf=${item.id}&schritt=2#analyse`}>Analyse</Link>}
                  {item.paid_at&&<Link className="fd-text-link" href={`/einreichen/${item.id}/beleg`}>Zahlungsbeleg</Link>}
                  {archiveIds.has(item.id)&&<Link className="fd-text-link" href={`/konto/archiv/${item.id}`}>Verfügbarkeit bestätigen</Link>}
                  {!item.is_example&&<Link className="fd-text-link" href={listed?`/listings/${item.id}`:`/einreichen/${item.id}`}>{listed?"Inserat ansehen":"Vorschau"}</Link>}
                  {archiveIds.has(item.id)&&<Link className="fd-text-link" href={`/listings/${item.id}`}>Archivansicht</Link>}
                  {item.paid_at&&item.successor_id&&<Link className="fd-text-link" href={`/kaufgesuche/${item.successor_id}`}>Ausgewählten Nachfolger ansehen</Link>}
                </div>
                {!!suggestions.get(item.id)?.length&&<details className="fd-account-suggestions">
                  <summary>Passende Kaufgesuche</summary>
                  {suggestions.get(item.id)?.map(({person,reasons})=><div key={person.id}>
                    <Link className="fd-text-link" href={`/kaufgesuche/${person.id}`}>{successorTitle(person)}</Link><p>{reasons.join(" ")}</p>
                  </div>)}
                </details>}
                {listed&&<AccountAction endpoint="/api/nachfolge/betrieb" payload={{id:item.id}} label="Sichtbarkeit pausieren" completion="Der Betrieb ist privat."/>}
              </div>
            </article>;
          })}
        </section>}

        {section==="suchprofil"&&<section className="fd-card fd-form"><h2 className="fd-small-title">Mein Suchprofil</h2>
          {profile?.error ? <p>Das Suchprofil konnte nicht geladen werden.</p> : profile?.data ? <>
            <p>{profile.data.visibility==="rejected" ? "Abgelehnt. Sie können Ihr Gesuch bearbeiten und erneut einreichen."
              : profile.data.visibility==="private" ? "Privat gespeichert"
              : Date.parse(profile.data.confirmed_at)<=Date.parse(successorCutoff()) ? "Abgelaufen"
              : profile.data.visibility==="pending" ? "In Prüfung. Ihr Gesuch ist noch nicht öffentlich."
              : "Öffentlich sichtbar"}</p>
            <div className="fd-actions"><Link className="fd-button" href="/kaeufer">Gesuch bearbeiten</Link>
              {["public","pending"].includes(profile.data.visibility)&&<AccountAction endpoint="/api/nachfolge/profil" method="DELETE" label={profile.data.visibility==="pending" ? "Gesuch zurückziehen" : "Gesuch privat stellen"} completion="Privat gespeichert."/>}
            </div>
          </> : <div><Link className="fd-button" href="/kaeufer">Suchprofil anlegen</Link></div>}
        </section>}

        {section==="suchauftraege"&&<section className="fd-form"><h2 className="fd-small-title">Gespeicherte Suchen</h2>
          {searches?.error ? <p>Die Suchaufträge konnten nicht geladen werden.</p> : searches?.data?.length ? searches.data.map(({filters,alert_frequency})=>{
            const href=searchHref("/listings",filters as Filters);
            return <div key={href} className="fd-card fd-form"><Link className="fd-text-link" href={href}>
              {[filters.q,filters.sector,filters.region].filter(Boolean).join(" · ") || "Alle Unternehmen"}</Link>
              <SearchAlert href={href} frequency={alert_frequency}/></div>;
          }) : <Link className="fd-text-link" href="/listings?aktuell=1">Angebote durchsuchen und Suche speichern <ArrowRight size={16}/></Link>}
        </section>}

        {section==="nachrichten"&&<section className="fd-form"><h2 className="fd-small-title">Nachrichten</h2>
          {offers?.error && <p role="status">Die Anfragen zu Ihrem Kaufgesuch konnten nicht geladen werden.</p>}
          {incomingListings?.error && <p role="status">Die Anfragen zu Ihren Inseraten konnten nicht geladen werden.</p>}
          {directMessages.map(offer=><article key={offer.id} className="fd-card fd-form" data-clarity-mask="true" style={{overflowWrap:"anywhere"}}>
            <h3>{offer.subject} · {dateLabel(offer.created_at)}</h3>
            {offer.offer_amount && <strong>Vorschlag · {money(offer.offer_amount,offer.currency ?? "EUR")}</strong>}
            {offer.message && <p style={{whiteSpace:"pre-wrap"}}>{offer.message}</p>}
            {offer.sender_email && <a className="fd-text-link" href={"mailto:"+encodeURIComponent(offer.sender_email).replace("%40","@")}>Antwort an {offer.sender_email}</a>}
            {offer.sender_phone && <a className="fd-text-link" href={"tel:"+offer.sender_phone.replace(/[^+0-9]/g,"")}>{offer.sender_phone}</a>}
          </article>)}
          {threads?.error ? <p>Die Nachrichten konnten nicht geladen werden.</p> : !messages.length
            ? !directMessages.length && <Link className="fd-text-link" href="/listings?aktuell=1">Unternehmen zur Übernahme ansehen <ArrowRight size={16}/></Link>
            : messages.map(item=><Link key={item.id} className="fd-card fd-tool fd-account-message" href={`/konto/nachrichten/${item.id}`}>
              <strong>{item.shared_title}</strong>
              <span>{item.state==="pending"&&item.initiator_id!==user.id?"Antwort offen · ":""}{dateLabel(item.created_at)}</span>
              <ArrowRight size={16} aria-hidden="true"/>
            </Link>)}
        </section>}

        {favouritesSection&&<section className="fd-form"><h2 className="fd-small-title">Merkliste</h2>
          {stars?.error ? <p>Die Merkliste konnte nicht geladen werden.</p> : favorites.length ? favorites.map(item=><div key={item.id}><BusinessCard item={item}/>
            <AccountAction endpoint="/api/nachfolge/merken" payload={{id:item.id,remove:true}} label="Entfernen" completion="Aus der Merkliste entfernt."/></div>)
            : <Link className="fd-text-link" href="/listings?aktuell=1">Unternehmen ansehen und merken <ArrowRight size={16}/></Link>}
        </section>}

        {section==="rechnungen"&&<section className="fd-form"><h2 className="fd-small-title">Zahlungen und Rechnungen</h2>
          {payments?.error ? <p>Die Zahlungen konnten nicht geladen werden.</p> : payments?.data?.length ? <>
            <div className="fd-card fd-table-wrap"><table className="fd-table"><thead><tr><th>Inserat</th><th>Datum</th><th>Betrag</th><th>Status</th></tr></thead>
              <tbody>{payments.data.map(item=><tr key={item.id}><td>{titleFor(item.listing_id)}</td><td>{dateLabel(item.created_at)}</td>
                <td>{(item.amount/100).toLocaleString("de-DE",{style:"currency",currency:"EUR"})}</td><td>{item.status==="completed"?"Bestätigt":item.status==="refunded"?"Erstattet":item.status==="failed"?"Fehlgeschlagen":"Offen"}</td></tr>)}</tbody>
            </table></div>
            <a className="fd-text-link" href="mailto:info@firmadeal.de?subject=Rechnung%20Firmadeal">Rechnung anfordern</a>
          </> : <p>Hier erscheinen Ihre bestätigten Zahlungen.</p>}
        </section>}

        {section==="einstellungen"&&<section className="fd-card fd-form"><h2 className="fd-small-title">Einstellungen</h2>
          {user.email&&<p>{user.email}</p>}<SignOut/>
        </section>}
      </div>
    </div>
  </div>;
}
