import { brandedMail, inboxUrl, replyAction } from "@/lib/firmadeal-mail";
import { Resend } from "resend";
import { buyerExamples, buyerExamplesPath } from "@/data/firmadeal/buyer-examples";
import type { privateDatabase } from "@/lib/firmadeal-db";
import { money } from "@/lib/firmadeal-format";

export async function notifySuccessorInquiry(db:NonNullable<ReturnType<typeof privateDatabase>>, key:string, id:string) {
  try {
    const {data:row,error} = await db.from("firmadeal_successor_inquiries")
      .select("recipient_id,example_id,sender_email,sender_phone,message,offer_amount,currency")
      .eq("id",id).is("sent_at",null).maybeSingle();
    if (error) return false;
    if (!row) return true;
    const resend = new Resend(key);
    const options = {idempotencyKey:"successor-inquiry:"+id};
    const from = "Firmadeal <noreply@firmadeal.de>";
    if (row.recipient_id) {
      // Only an authenticated buyer can read the message and the sender's details.
      const {data:account} = await db.auth.admin.getUserById(row.recipient_id);
      if (!account.user?.email_confirmed_at || account.user.is_anonymous || !account.user.email) return false;
      const result = await resend.emails.send({
        from,to:account.user.email,subject:"Neue Anfrage zu Ihrem Kaufgesuch",
        html:brandedMail({
          heading:"Neue Anfrage zu Ihrem Kaufgesuch",
          detail:"Die Nachricht und die Kontaktdaten finden Sie in Ihrem Firmadeal-Konto.",
          action:"Anfrage lesen",href:inboxUrl,
        }),
        text:"Sie haben eine Nachricht zu Ihrem Kaufgesuch erhalten. Lesen und beantworten Sie die Anfrage in Ihrem Konto unter https://www.firmadeal.de/konto?bereich=nachrichten",
      },options);
      if (result.error) return false;
    } else {
      const example = buyerExamples.find(item=>item.id===row.example_id);
      if (!example) return false;
      const result = await resend.emails.send({
        from,to:"info@firmadeal.de",replyTo:row.sender_email || undefined,
        subject:"Firmadeal · Anfrage zu ähnlichen Kaufgesuchen",
        html:brandedMail({
          heading:"Anfrage zu ähnlichen Kaufgesuchen",detail:example.title,
          contacts:[row.sender_email,row.sender_phone].filter(Boolean),
          message:row.message, ...replyAction(row.sender_email,row.sender_phone),
          offer:row.offer_amount ? money(row.offer_amount,row.currency) : undefined,
          listingUrl:"https://www.firmadeal.de"+buyerExamplesPath+"/"+example.id,
        }),
        text:[
          example.title,
          "https://www.firmadeal.de"+buyerExamplesPath+"/"+example.id,
          row.sender_email && "E-Mail · "+row.sender_email,
          row.sender_phone && "Telefon · "+row.sender_phone,
          row.offer_amount && (example.role==="lease"?"Pacht · ":"Preis · ")+money(row.offer_amount,row.currency),
          row.message,
        ].filter(Boolean).join("\n"),
      },options);
      if (result.error) return false;
    }
    const {error:markError} = await db.from("firmadeal_successor_inquiries")
      .update({sent_at:new Date().toISOString()}).eq("id",id);
    return !markError;
  } catch {return false;}
}
