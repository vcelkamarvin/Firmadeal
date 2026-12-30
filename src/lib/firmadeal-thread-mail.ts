import { brandedMail } from "@/lib/firmadeal-mail";
import { after } from "next/server";
import { Resend } from "resend";
import type { privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";

type Database = NonNullable<ReturnType<typeof privateDatabase>>;
type Notice = { id:string; dedupe_key:string; account_id:string|null };

export async function deliverThreadNotice(db: Database, key:string, notice:Notice) {
  const [kind,thread] = notice.dedupe_key.split(":");
  if (!notice.account_id || !["reply","thread"].includes(kind) || !uuid.test(thread)) return false;
  try {
    const {data:row,error} = await db.from("firmadeal_threads")
      .select("state,owner_id,buyer_id").eq("id",thread).maybeSingle();
    if (error) return false;
    if (!row || !["accepted","pending"].includes(row.state) ||
        ![row.owner_id,row.buyer_id].includes(notice.account_id)) {
      // Discard stale mail after a conversation closes.
      const removed = await db.from("firmadeal_mail_outbox").delete().eq("id",notice.id).is("sent_at",null);
      return !removed.error;
    }
    const {data:account} = await db.auth.admin.getUserById(notice.account_id);
    if (!account.user?.email_confirmed_at || account.user.is_anonymous || !account.user.email) return false;
    const result = await new Resend(key).emails.send({
      from:"Firmadeal <noreply@firmadeal.de>",to:account.user.email,
      subject:kind==="reply" ? "Neue Antwort bei Firmadeal" : "Neue Nachricht bei Firmadeal",
      html:brandedMail({
        heading:kind==="reply" ? "Sie haben eine Antwort" : "Neue Nachricht",
        detail:"Lesen und beantworten Sie die Nachricht in Ihrer privaten Unterhaltung.",
        href:"https://www.firmadeal.de/konto/nachrichten/"+thread,action:"Unterhaltung öffnen",
      }),
      text:"Sie haben eine neue Nachricht. Öffnen Sie Ihre Unterhaltung bei Firmadeal:\nhttps://www.firmadeal.de/konto/nachrichten/"+thread,
    },{idempotencyKey:notice.dedupe_key});
    if (result.error) return false;
    const marked = await db.from("firmadeal_mail_outbox").update({sent_at:new Date().toISOString()}).eq("id",notice.id);
    return !marked.error;
  } catch {return false;}
}

export function notifyThread(db:Database, thread:string, actor:string, reply=false) {
  const key=process.env.RESEND_API_KEY;
  if (!key || process.env.VERCEL_ENV!=="production" || !uuid.test(thread)) return;
  after(async()=>{
    const query=db.from("firmadeal_mail_outbox").select("id,dedupe_key,account_id")
      .eq("template","thread_notice").is("sent_at",null).neq("account_id",actor);
    const {data,error}=await (reply ? query.like("dedupe_key","reply:"+thread+":%") : query.eq("dedupe_key","thread:"+thread))
      .order("created_at",{ascending:false}).limit(1);
    if (error || (data?.[0] && !await deliverThreadNotice(db,key,data[0]))) console.error("[thread] notification pending");
  });
}
