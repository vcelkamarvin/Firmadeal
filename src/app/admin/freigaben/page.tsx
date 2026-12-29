import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { previewListingAnalysis } from "@/lib/firmadeal-analysis-preview";
import { listingPhotos } from "@/lib/firmadeal-photos";
import { BusinessPhoto } from "@/components/firmadeal/BusinessPhoto";
import { AccountAction } from "@/components/firmadeal/Contact";
import { requireAdmin } from "@/lib/adminAuth";
import { budget, roles, successorBudgetLabel, successorCutoff, type Successor } from "@/lib/firmadeal-catalog";
import { privateDatabase } from "@/lib/firmadeal-db";

export const metadata:Metadata = {title:"Freigaben prüfen",robots:{index:false,follow:false}};

export default async function Page() {
  const admin = await requireAdmin();
  if (!admin.ok) notFound();
  const db = privateDatabase();
  if (!db) notFound();
  const [buyers,{data,error}] = await Promise.all([
    db.from("firmadeal_successors")
      .select("id,review_revision,role,sector,region,profession,years,months,budget_min,budget_max,currency,confirmed_at")
      .eq("visibility","pending").gt("confirmed_at",successorCutoff())
      .order("confirmed_at",{ascending:true}).limit(50),
    db.from("listings").select("id,title,description,region,country,category,employees_range,revenue_range,asking_price,asking_price_note,operating_summary,price_confidential,images,seller_revision,updated_at,analysis_sections")
    .eq("visibility","public").in("status",["draft","active"]).eq("seller_photos_pending",false).not("paid_at","is",null).not("is_example","is",true).is("approved_at",null)
    .gt("plan_expires_at",new Date().toISOString()).order("updated_at",{ascending:true}).limit(50),
  ]);
  return <section className="fd-page"><header className="fd-page-head"><h1>Freigaben prüfen</h1></header>
    <section className="fd-form" aria-labelledby="buyer-reviews">
      <h2 id="buyer-reviews" className="fd-small-title">Kaufgesuche</h2>
      {buyers.error ? <p role="alert">Kaufgesuche konnten nicht geladen werden.</p>
        : !buyers.data?.length ? <p>Keine offenen Kaufgesuche.</p>
        : buyers.data.map((item:Successor & {review_revision:string}) => {
          const review = {id:item.id,revision:item.review_revision};
          return <article className="fd-card fd-form" key={review.revision}>
            <h3>{item.sector} · {item.region}</h3>
            <p>{roles[item.role]} · {item.profession}{item.years === null ? "" : ` · ${item.years} Jahre Erfahrung`}</p>
            <p>{successorBudgetLabel(item.role)}: {budget(item)} · {item.months ? `Bis ${item.months} Monate` : "Zeithorizont offen"}</p>
            <div className="fd-actions">
              <AccountAction endpoint="/api/admin/kaufgesuche" payload={{...review,decision:"approve"}} label="Kaufgesuch freigeben" completion="Kaufgesuch freigegeben."/>
              <AccountAction endpoint="/api/admin/kaufgesuche" payload={{...review,decision:"reject"}} label="Ablehnen" completion="Gesuch abgelehnt."/>
            </div>
          </article>;
        })}
    </section>
    <header className="fd-page-head"><h2 className="fd-small-title">Verkaufsinserate</h2>
    <p>Prüfen Sie Text und Fotos auf identifizierende Angaben. Die Freigabe veröffentlicht die gezeigten Felder.</p></header>
    <div className="fd-form">{error ? <p>Die Warteschlange konnte nicht geladen werden.</p> : !data?.length ? <p>Keine ausstehenden Freigaben.</p>
      : data.map(item => {
        const sections = item.analysis_sections ?? [];
        const analysis = sections.length ? previewListingAnalysis(item.category,item.description ?? "") : null;
        return <article key={item.id} className="fd-card fd-prose"><h2>{item.title}</h2><p>{item.description}</p>
        <p>{item.category} · {item.region || item.country} · Team {item.employees_range ?? "k. A."} · Jahresumsatz {item.revenue_range ?? "k. A."} · Preis {item.price_confidential ? "Auf Anfrage" : item.asking_price ?? "k. A."}</p>
        {item.operating_summary && <><h3>Geschäftsmodell laut Anbieter</h3><p>{item.operating_summary}</p></>}
        {item.asking_price_note && item.asking_price != null && !item.price_confidential && <><h3>Erläuterung zum Kaufpreis</h3><p>{item.asking_price_note}</p></>}
        <div className="fd-photo-grid">{listingPhotos(item.images).map((src,index) =>
          <BusinessPhoto key={src} src={src} alt={`Inseratsfoto ${index+1} zur Freigabe`}/>)}</div>
        {analysis&&<details><summary>Branchenanalyse</summary>
          {sections.includes("summary")&&<p>{analysis.summary}</p>}
          {sections.includes("transferPoints")&&analysis.transferPoints.map(point => <p key={point}>{point}</p>)}
          {sections.includes("questions")&&analysis.questions.map(question => <p key={question}>{question}</p>)}
        </details>}
        <AccountAction endpoint="/api/admin/freigaben" payload={{id:item.id,revision:item.seller_revision,updatedAt:item.updated_at}} label="Inserat öffentlich freigeben" completion="Inserat freigegeben."/>
      </article>;})}</div>
  </section>;
}
