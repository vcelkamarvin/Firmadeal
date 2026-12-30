import { notifySuccessorInquiry } from "@/lib/firmadeal-successor-mail";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { privateDatabase } from "@/lib/firmadeal-db";
import { deliverListingInquiry } from "@/lib/firmadeal-inquiry-mail";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(request:Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({error:"auth"},{status:401});
  const db = privateDatabase();
  if (!db || !process.env.RESEND_API_KEY || process.env.VERCEL_ENV !== "production") return NextResponse.json({error:"configuration"},{status:503});

  // Anonymous submissions remain stored without sending mail to an unverified address.
  const {data,error} = await db.from("firmadeal_mail_outbox").select("id,dedupe_key,account_id")
    .eq("template","thread_notice").is("sent_at",null).gte("created_at",new Date(Date.now()-86400000).toISOString())
    .order("created_at").limit(15);
  if (error) return NextResponse.json({error:"storage"},{status:503});

  const resend = new Resend(process.env.RESEND_API_KEY);
  let sent = 0;
  let failed = 0;
  for (const message of data ?? []) {
    if (!message.account_id) continue;
    const {data:account} = await db.auth.admin.getUserById(message.account_id);
    if (!account.user?.email_confirmed_at || !account.user.email) continue;
    try {
      const result = await resend.emails.send({
        from:"Firmadeal <noreply@firmadeal.de>",to:account.user.email,
        subject:"Neue Nachricht bei Firmadeal",
        text:"In Ihrem Firmadeal-Konto wartet eine neue Nachricht. Melden Sie sich an, um sie zu lesen: https://www.firmadeal.de/konto",
      },{idempotencyKey:message.dedupe_key});
      if (result.error) {failed++;continue;}
      const {error:markError} = await db.from("firmadeal_mail_outbox").update({sent_at:new Date().toISOString()}).eq("id",message.id);
      if (markError) failed++;
      else sent++;
    } catch {failed++;}
  }
  const {data:inquiries,error:inquiryError} = await db.from("firmadeal_mail_outbox")
    .select("id,dedupe_key,account_id,inquiry_id").eq("template","listing_inquiry").is("sent_at",null)
    .order("created_at").limit(15);
  if (inquiryError) failed++;
  for (const result of await Promise.all((inquiries ?? []).map(notice=>deliverListingInquiry(db,process.env.RESEND_API_KEY!,notice)))) {
    if (result) sent++;
    else failed++;
  }
  const {data:offers,error:offerError} = await db.from("firmadeal_successor_inquiries").select("id")
    .is("sent_at",null).order("created_at").limit(10);
  if (offerError) failed++;
  for (const offer of offers ?? []) {
    if (await notifySuccessorInquiry(db,process.env.RESEND_API_KEY,offer.id)) sent++;
    else failed++;
  }
  const {data:due,error:dueError} = await db.rpc("firmadeal_due_searches");
  if (dueError) failed++;
  for (const search of (due ?? []) as {user_id:string;filters:Record<string,unknown>;found_ids:string[]}[]) {
    const {data:setting} = await db.from("firmadeal_searches").select("alert_frequency,alert_matches")
      .eq("user_id",search.user_id).filter("filters","eq",JSON.stringify(search.filters)).maybeSingle();
    if (!setting || setting.alert_frequency === "off") continue;
    const {data:recipient} = await db.auth.admin.getUserById(search.user_id);
    if (!recipient.user?.email_confirmed_at || !recipient.user.email) continue;
    const {data:eligible} = await db.from("firmadeal_public_listings").select("id").in("id",search.found_ids);
    const fresh = (eligible ?? []).map(item=>item.id).filter(id=>!setting.alert_matches.includes(id)).sort();
    if (!fresh.length) continue;
    const key = createHash("sha256").update(search.user_id + JSON.stringify(search.filters) + fresh.join()).digest("hex");
    try {
      const result = await resend.emails.send({
        from:"Firmadeal <noreply@firmadeal.de>",to:recipient.user.email,subject:"Neue Treffer zu Ihrer gespeicherten Firmadeal-Suche",
        text:"Für Ihre gespeicherte Suche gibt es neue öffentliche Angebote. Öffnen Sie Ihr Konto, um die Suche aufzurufen oder Hinweise abzubestellen: https://www.firmadeal.de/konto",
      },{idempotencyKey:"search:"+key});
      if (result.error) {failed++;continue;}
      const {error:seenError} = await db.from("firmadeal_searches").update({
        last_alert_at:new Date().toISOString(),alert_matches:[...setting.alert_matches,...fresh],
      }).eq("user_id",search.user_id).filter("filters","eq",JSON.stringify(search.filters));
      if (seenError) failed++;
      else sent++;
    } catch {failed++;}
  }
  return NextResponse.json({sent,failed},{status:failed ? 503 : 200});
}
