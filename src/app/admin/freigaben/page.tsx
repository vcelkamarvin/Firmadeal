import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccountAction } from "@/components/firmadeal/Contact";
import { requireAdmin } from "@/lib/adminAuth";
import { privateDatabase } from "@/lib/firmadeal-db";

export const metadata:Metadata = {title:"Freigaben prüfen",robots:{index:false,follow:false}};

export default async function Page() {
  const admin = await requireAdmin();
  if (!admin.ok) notFound();
  const db = privateDatabase();
  if (!db) notFound();
  const {data,error} = await db.from("listings").select("id,title,description,region,country,category,employees_range,revenue_range,asking_price,price_confidential")
    .eq("visibility","public").not("paid_at","is",null).not("is_example","is",true).is("approved_at",null)
    .gt("plan_expires_at",new Date().toISOString()).order("updated_at",{ascending:true}).limit(50);
  return <section className="fd-page"><header className="fd-page-head"><h1>Freigaben prüfen</h1>
    <p>Prüfen Sie Titel und Text auf identifizierende Angaben. Die Freigabe veröffentlicht die gezeigten Felder.</p></header>
    <div className="fd-form">{error ? <p>Die Warteschlange konnte nicht geladen werden.</p> : !data?.length ? <p>Keine ausstehenden Freigaben.</p>
      : data.map(item => <article key={item.id} className="fd-card fd-prose"><h2>{item.title}</h2><p>{item.description}</p>
        <p>{item.category} · {item.region || item.country} · Team {item.employees_range ?? "k. A."} · Jahresumsatz {item.revenue_range ?? "k. A."} · Preis {item.price_confidential ? "Auf Anfrage" : item.asking_price ?? "k. A."}</p>
        <AccountAction endpoint="/api/admin/freigaben" payload={{id:item.id}} label="Inserat öffentlich freigeben" completion="Inserat freigegeben."/>
      </article>)}</div>
  </section>;
}
