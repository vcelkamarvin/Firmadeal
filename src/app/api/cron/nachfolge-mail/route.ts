import { NextResponse } from "next/server";
import { Resend } from "resend";
import { privateDatabase } from "@/lib/firmadeal-db";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(request:Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({error:"auth"},{status:401});
  const db = privateDatabase();
  if (!db || !process.env.RESEND_API_KEY || process.env.VERCEL_ENV !== "production") return NextResponse.json({error:"configuration"},{status:503});

  // Anonymous submissions remain stored without sending mail to an unverified address.
  const {data,error} = await db.from("firmadeal_mail_outbox").select("id,address,dedupe_key,account_id")
    .eq("template","thread_notice").is("sent_at",null).gte("created_at",new Date(Date.now()-86400000).toISOString())
    .order("created_at").limit(15);
  if (error) return NextResponse.json({error:"storage"},{status:503});

  const resend = new Resend(process.env.RESEND_API_KEY);
  let sent = 0;
  let failed = 0;
  for (const message of data ?? []) {
    if (!message.account_id) continue;
    const {data:account} = await db.auth.admin.getUserById(message.account_id);
    if (!account.user?.email_confirmed_at || account.user.email !== message.address) continue;
    try {
      const result = await resend.emails.send({
        from:"Firmadeal <noreply@firmadeal.de>",to:message.address,
        subject:"Neue Nachricht bei Firmadeal",
        text:"In Ihrem Firmadeal-Konto wartet eine neue Nachricht. Melden Sie sich an, um sie zu lesen: https://www.firmadeal.de/konto",
      },{idempotencyKey:message.dedupe_key});
      if (result.error) {failed++;continue;}
      const {error:markError} = await db.from("firmadeal_mail_outbox").update({sent_at:new Date().toISOString()}).eq("id",message.id);
      if (markError) failed++;
      else sent++;
    } catch {failed++;}
  }
  return NextResponse.json({sent,failed},{status:failed ? 503 : 200});
}
