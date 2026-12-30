import { brandedMail, replyAction } from "@/lib/firmadeal-mail";
import { Resend } from "resend";
import type { privateDatabase } from "@/lib/firmadeal-db";
import { money } from "@/lib/firmadeal-format";

type Notice = {id:string;dedupe_key:string;account_id:string|null;inquiry_id:string|null};
const team = "info@firmadeal.de";

export async function deliverListingInquiry(db:NonNullable<ReturnType<typeof privateDatabase>>, key:string, notice:Notice) {
  if (!notice.inquiry_id) return false;
  try {
    const {data:inquiry,error} = await db.from("inquiries")
      .select("listing_id,sender_email,sender_name,sender_phone,message,inquiry_type,offer_amount,offer_currency")
      .eq("id",notice.inquiry_id).maybeSingle();
    if (error || !inquiry) return false;
    const {data:listing,error:listingError} = await db.from("listings").select("title,user_id").eq("id",inquiry.listing_id).maybeSingle();
    if (listingError || !listing) return false;
    let to = team;
    if (inquiry.inquiry_type==="listing_contact" && notice.account_id && listing.user_id===notice.account_id) {
      const {data:account,error:accountError} = await db.auth.admin.getUserById(notice.account_id);
      if (accountError && accountError.status!==404) return false;
      if (account.user?.email_confirmed_at && !account.user.is_anonymous && account.user.email) to=account.user.email;
    }
    const archived = inquiry.inquiry_type==="archive_interest";
    const contacts = [
      inquiry.sender_name && "Name: "+inquiry.sender_name,
      inquiry.sender_email && "E-Mail: "+inquiry.sender_email,
      inquiry.sender_phone && "Telefon: "+inquiry.sender_phone,
    ].filter(Boolean);
    const offer = inquiry.offer_amount ? money(inquiry.offer_amount,inquiry.offer_currency??"EUR") : undefined;
    const link = "https://www.firmadeal.de/listings/"+inquiry.listing_id;
    const action = replyAction(inquiry.sender_email,inquiry.sender_phone);
    const text = [listing.title,link,...contacts,offer && "Preisvorschlag: "+offer,
      inquiry.message && "\n"+inquiry.message,action.note].filter(Boolean).join("\n");
    const html = brandedMail({
      heading: archived ? "Anfrage zum Archiv" : offer ? "Neuer Preisvorschlag" : "Neue Anfrage zum Inserat",
      detail: listing.title, offer, contacts, message: inquiry.message, ...action,
      listingUrl: link,
    });
    const result = await new Resend(key).emails.send({
      from:"Firmadeal <noreply@firmadeal.de>",to,
      replyTo:inquiry.sender_email || undefined,
      subject:archived?"Firmadeal · Verfügbarkeit eines Archiveintrags prüfen":"Firmadeal · Neue Anfrage zum Inserat",
      text,html,
    },{idempotencyKey:notice.dedupe_key});
    if (result.error) return false;
    const {error:markError} = await db.from("firmadeal_mail_outbox").update({sent_at:new Date().toISOString()}).eq("id",notice.id);
    return !markError;
  } catch {return false;}
}
