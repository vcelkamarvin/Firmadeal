import { confirmedReceipt } from "@/lib/firmadeal-capi";
import { createHmac, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { after, NextResponse } from "next/server";
import { privateDatabase } from "@/lib/firmadeal-db";
import { optionalInt, uuid } from "@/lib/firmadeal-input";
import { deliverListingInquiry } from "@/lib/firmadeal-inquiry-mail";

function invalid() {
  return NextResponse.json({error:"Bitte prüfen Sie Ihre Angaben und versuchen Sie es erneut."},{status:400});
}

export async function POST(request:Request) {
  if (request.headers.get("sec-fetch-site")==="cross-site" ||
      request.headers.get("content-type")?.split(";")[0].trim()!=="application/json") return invalid();
  const raw = await request.text();
  if (raw.length>16_384) return invalid();
  let payload: Record<string,unknown>;
  try {
    payload=JSON.parse(raw);
    if (!payload || typeof payload!=="object" || Array.isArray(payload)) return invalid();
  } catch {return invalid();}

  const listing = payload.listing_id;
  const suppliedId = payload.requestId;
  const email = typeof payload.sender_email==="string" ? payload.sender_email.trim() : "";
  const name = typeof payload.sender_name==="string" ? payload.sender_name.trim() : "";
  const phone = typeof payload.sender_phone==="string" ? payload.sender_phone.trim() : "";
  const message = typeof payload.message==="string" ? payload.message.trim() : "";
  const offer = optionalInt(payload.offer_amount,1_000_000_000);
  if (typeof listing!=="string" || !uuid.test(listing) ||
      (suppliedId!==undefined && (typeof suppliedId!=="string" || !uuid.test(suppliedId))) ||
      name.length>120 || email.length>254 || message.length>2000 ||
      (email && !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) ||
      (phone && (phone.length>50 || phone.replace(/\D/g,"").length<5 || /[\r\n]/.test(phone))) ||
      (!email && !phone) || (!message && !offer) ||
      (payload.offer_amount!=null && payload.offer_amount!=="" && offer===null) ||
      (typeof payload.website==="string" && payload.website.trim())) return invalid();

  const db = privateDatabase();
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!db || !salt) return NextResponse.json({error:"Die Anfrage konnte gerade nicht gespeichert werden. Bitte versuchen Sie es erneut."},{status:503});
  const address = request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ?? "";
  const key = createHmac("sha256",salt).update("listing-inquiry:"+(isIP(address) ? address : email.toLowerCase() || phone)).digest("hex");
  const id = typeof suppliedId==="string" ? suppliedId : randomUUID();

  const {data,error} = await db.rpc("firmadeal_submit_listing_inquiry",{
    p_request:id,p_listing:listing,p_email:email,p_name:name,p_phone:phone||null,
    p_offer:offer,p_message:message,p_submission_key:key,
  });
  if (error) console.error("[inquiries] storage failed",error.code);
  if (data==="invalid") return invalid();
  if (data==="unavailable") return NextResponse.json({error:"Dieses Inserat ist nicht mehr verfügbar."},{status:404});
  if (data==="limited") return NextResponse.json({error:"Bitte warten Sie einige Minuten, bevor Sie eine weitere Anfrage senden."},{status:429});
  if (error || (data!=="active" && data!=="archive")) {
    return NextResponse.json({error:"Die Anfrage konnte gerade nicht gespeichert werden. Bitte versuchen Sie es erneut."},{status:503});
  }

  if (process.env.VERCEL_ENV==="production" && process.env.RESEND_API_KEY) {
    const resendKey = process.env.RESEND_API_KEY;
    after(async()=>{
      const {data:notice,error:readError} = await db.from("firmadeal_mail_outbox").select("id,dedupe_key,account_id,inquiry_id")
        .eq("dedupe_key","inquiry:"+id).is("sent_at",null).maybeSingle();
      if (readError || (notice && !await deliverListingInquiry(db,resendKey,notice))) console.error("[inquiries] notification pending");
    });
  }
  const receipt = await confirmedReceipt(request,"listings",listing,id,async()=>{
    const row = await db.from("inquiries").select("created_at").eq("id",id).abortSignal(AbortSignal.timeout(800)).maybeSingle();
    return row.data?.created_at;
  });
  return NextResponse.json({ok:true,delivery:data,receipt});
}
