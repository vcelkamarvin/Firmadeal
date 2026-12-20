import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { confirmedUser,privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";
import { AccountAction,Reply } from "@/components/firmadeal/Contact";

export const metadata: Metadata = {title:"Nachrichten",robots:{index:false,follow:false}};
export const dynamic = "force-dynamic";

export default async function Page({params}: {params:Promise<{id:string}>}) {
  const {id} = await params;
  if (!uuid.test(id)) notFound();
  const user = await confirmedUser();
  if (!user) redirect(`/login?redirect=%2Fkonto%2Fnachrichten%2F${id}`);
  const db = privateDatabase();
  if (!db) notFound();
  const {data:thread} = await db.from("firmadeal_threads").select("id,state,initiator_id,shared_title")
    .eq("id",id).or(`owner_id.eq.${user.id},buyer_id.eq.${user.id}`).maybeSingle();
  if (!thread) notFound();
  const {data:messages,error} = await db.from("firmadeal_messages").select("id,author_id,body,created_at")
    .eq("thread_id",id).order("created_at",{ascending:false}).order("id",{ascending:false}).limit(100);
  const canReply = thread.state === "accepted" || (thread.state === "pending" && thread.initiator_id !== user.id);
  return <div className="fd-page"><header className="fd-wrap fd-page-head"><Link className="fd-crumb" href="/konto">← Mein Konto</Link>
    <h1>{thread.shared_title}</h1></header>
    <div className="fd-wrap fd-form">{error && <p className="fd-error">Die Nachrichten konnten nicht geladen werden.</p>}
      {messages?.reverse().map((message) => <article className="fd-card fd-prose" key={message.id}>
        <strong>{message.author_id === user.id ? "Sie" : "Andere Seite"}</strong>
        <p>{message.body}</p><small>{new Date(message.created_at).toLocaleString("de-DE",{timeZone:"Europe/Berlin"})}</small>
      </article>)}
      <section className="fd-card">{canReply ? <Reply thread={id} pending={thread.state === "pending"}/>
        : thread.state === "pending" ? <><p>Die Anfrage wartet auf eine Antwort.</p><AccountAction endpoint="/api/nachfolge/antwort" payload={{thread:id,action:"block"}} label="Kontakt beenden" completion="Kontakt beendet."/></>
        : <p>Diese Unterhaltung wurde beendet.</p>}</section>
    </div>
  </div>;
}
