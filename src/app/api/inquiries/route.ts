import { buyerExamples } from "@/data/firmadeal/buyer-examples";
import { notifySuccessorInquiry } from "@/lib/firmadeal-successor-mail";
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

  const buyer = payload.successor_id != null;
  const team = payload.example_id != null;
  if ([payload.listing_id,payload.successor_id,payload.example_id].filter(value=>value!=null).length!==1) return invalid();
  const target = payload.listing_id ?? payload.successor_id ?? payload.example_id;
  if (team && !buyerExamples.some(item=>item.id===target)) return invalid();
  const suppliedId = payload.requestId;
  const email = typeof payload.sender_email==="string" ? payload.sender_email.trim() : "";
  const name = typeof payload.sender_name==="string" ? payload.sender_name.trim() : "";
  const phone = typeof payload.sender_phone==="string" ? payload.sender_phone.trim() : "";
  const message = typeof payload.message==="string" ? payload.message.trim() : "";
  const offer = optionalInt(payload.offer_amount,1_000_000_000);
  if (typeof target!=="string" || !uuid.test(target) ||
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

  if (buyer || team) {
    if (phone && !/^[+()0-9. /-]+$/.test(phone)) return invalid();
    const {data,error} = await db.rpc("firmadeal_submit_successor_inquiry",{
      p_request:id,p_successor:buyer?target:null,p_example:team?target:null,
      p_email:email,p_phone:phone,p_offer:offer,p_message:message,p_submission_key:key,
    });
    if (data==="invalid") return invalid();
    if (data==="unavailable") return NextResponse.json({error:"Dieses Kaufgesuch ist nicht mehr verfügbar."},{status:404});
    if (data==="limited") return NextResponse.json({error:"Bitte warten Sie, bevor Sie eine weitere Anfrage senden."},{status:429});
    if (error || data!==(buyer?"buyer":"team")) {
      if (error) console.error("[successor inquiry] storage failed",error.code);
      return NextResponse.json({error:"Anfrage nicht gespeichert. Bitte versuchen Sie es später erneut."},{status:503});
    }
    const resendKey = process.env.RESEND_API_KEY;
    if (process.env.VERCEL_ENV==="production" && resendKey) after(async()=>{
      if (!await notifySuccessorInquiry(db,resendKey,id)) console.error("[successor inquiry] notification pending");
    });
    const receipt = buyer ? await confirmedReceipt(request,"kaufgesuche",target,id,async()=>{
      const row = await db.from("firmadeal_successor_inquiries").select("created_at").eq("id",id).abortSignal(AbortSignal.timeout(800)).maybeSingle();
      return row.data?.created_at;
    }) : undefined;
    return NextResponse.json({ok:true,delivery:data,receipt});
  }

  const listing = target;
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
