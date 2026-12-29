import { NextResponse } from "next/server";
import { confirmedUser, privateDatabase } from "@/lib/firmadeal-db";
import { boundedText, optionalInt, uuid } from "@/lib/firmadeal-input";
import { REGIONS_BY_COUNTRY } from "@/lib/types";
import { saleTypes } from "@/lib/firmadeal-taxonomy";
import { canEditPaidListing } from "@/lib/firmadeal-seller";
import { closeSellerCheckout,SellerPaymentPending } from "@/lib/seller-checkout";


const analysisSectionNames = ["summary","transferPoints","questions"];

function analysisSections(input:unknown) {
  return Array.isArray(input) ? analysisSectionNames.filter(section => input.includes(section)) : undefined;
}

function sellerDetails(data:Record<string,unknown>) {
  const values: Partial<Record<"contact_email"|"phone"|"asking_price_note"|"operating_summary",string|null>> = {};
  if (typeof data.contact_email === "string") {
    const email = data.contact_email.trim();
    if (email && (email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return null;
    values.contact_email = email || null;
  }
  if (typeof data.phone === "string") {
    const phone = data.phone.trim();
    if (phone && (!/^\+?[0-9(). /-]{5,40}$/.test(phone) || phone.replace(/\D/g,"").length<5)) return null;
    values.phone = phone || null;
  }
  if (typeof data.asking_price_note === "string") values.asking_price_note = boundedText(data.asking_price_note,600) || null;
  if (typeof data.operating_summary === "string") values.operating_summary = boundedText(data.operating_summary,1000) || null;
  return values;
}

async function editPaidListing(db:NonNullable<ReturnType<typeof privateDatabase>>,userId:string,id:string,data:Record<string,unknown>) {
  const {data:existing,error} = await db.from("listings")
    .select("id,title,description,analysis_sections,contact_email,phone,show_phone,asking_price_note,operating_summary,paid_at,plan_expires_at,status,visibility,approved_at,is_example,seller_revision,seller_photos_pending,updated_at")
    .eq("id",id).eq("user_id",userId).maybeSingle();
  if (error) return NextResponse.json({error:"Das Inserat konnte nicht geladen werden."},{status:503});
  if (!existing || existing.is_example) return NextResponse.json({error:"Inserat nicht gefunden."},{status:404});
  if (!canEditPaidListing(existing) || data.seller_revision !== existing.seller_revision) {
    return NextResponse.json({error:"Dieses Inserat kann nicht bearbeitet werden oder wurde inzwischen geändert."},{status:409});
  }
  const title = boundedText(data.title,120);
  const description = boundedText(data.description,5000);
  if (!title || !description) return NextResponse.json({error:"Bitte prüfen Sie Titel und Beschreibung."},{status:400});
  const details = sellerDetails(data);
  if (!details) return NextResponse.json({error:"Bitte prüfen Sie E-Mail-Adresse und Telefonnummer."},{status:400});
  const sections = analysisSections(data.analysis_sections);
  const oldSections = analysisSections(existing.analysis_sections) ?? [];
  const photosPending = existing.seller_photos_pending || data.photos_pending === true;
  const privatePhone = details.phone !== undefined && existing.show_phone === true;
  const changed = title !== existing.title || description !== existing.description || photosPending || privatePhone ||
    (Object.keys(details) as (keyof typeof details)[]).some(field=>details[field] !== (existing[field] ?? null)) ||
    Boolean(sections && sections.join(",") !== oldSections.join(","));
  if (!changed) return NextResponse.json({id,revision:existing.seller_revision,photosPending:false});
  const publicListing = existing.visibility === "public";
  if (publicListing && data.confirm_public_edit !== true) {
    return NextResponse.json({error:"Bitte bestätigen Sie die erneute Prüfung Ihres öffentlichen Inserats."},{status:400});
  }
  const now = new Date().toISOString();
  const revision = crypto.randomUUID();
  const query = db.from("listings").update({title,description,seller_revision:revision,seller_photos_pending:photosPending,updated_at:now,...details,
    ...(privatePhone ? {show_phone:false} : {}),...(sections ? {analysis_sections:sections} : {}),
    ...(publicListing ? {status:"draft",approved_at:null} : {}),
  }).eq("id",id).eq("user_id",userId).eq("seller_revision",existing.seller_revision).eq("visibility",existing.visibility)
    .eq("status",existing.status).eq("paid_at",existing.paid_at).not("is_example","is",true).gt("plan_expires_at",now);
  if (existing.updated_at) query.eq("updated_at",existing.updated_at);
  else query.is("updated_at",null);
  const updated = await (existing.approved_at ? query.eq("approved_at",existing.approved_at) : query.is("approved_at",null))
    .select("id").maybeSingle();
  if (updated.error) return NextResponse.json({error:"Änderungen konnten nicht gespeichert werden."},{status:503});
  if (!updated.data) return NextResponse.json({error:"Das Inserat wurde inzwischen geändert. Öffnen Sie es erneut."},{status:409});
  return NextResponse.json({id,revision,photosPending});
}

export async function POST(request:Request) {
  const user = await confirmedUser();
  if (!user) return NextResponse.json({error:"Bitte bestätigen Sie Ihre E-Mail-Adresse und melden Sie sich an."},{status:401});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error:"Der Entwurf konnte derzeit nicht gespeichert werden."},{status:503});
  const data = await request.json().catch(() => null);
  const title = boundedText(data?.title,120);
  const category = boundedText(data?.category,80);
  const type = boundedText(data?.type_of_operation,60);
  const country = boundedText(data?.country,2);
  const listingId = typeof data?.listing_id === "string" && uuid.test(data.listing_id) ? data.listing_id : null;
  if (data?.edit_mode === "paid") {
    if (!listingId) return NextResponse.json({error:"Ungültiges Inserat."},{status:400});
    return editPaidListing(db,user.id,listingId,data);
  }
  const draftKey = typeof data?.draft_key === "string" && uuid.test(data.draft_key) ? data.draft_key : null;
  if (!title || !boundedText(data?.description,5000) || !category || !Object.hasOwn(saleTypes,type) || !["DE","AT","CH"].includes(country)) {
    return NextResponse.json({error:"Bitte prüfen Sie Titel, Branche, Land und Übergabeart."},{status:400});
  }

  const details = sellerDetails(data);
  if (!details) return NextResponse.json({error:"Bitte prüfen Sie E-Mail-Adresse und Telefonnummer."},{status:400});
  if (data.price_confidential !== true && data.asking_price != null && data.asking_price !== "" &&
      optionalInt(data.asking_price,1_000_000_000) === null)
    return NextResponse.json({error:"Bitte prüfen Sie den Kaufpreis."},{status:400});
  const shortRegion = boundedText(data.region,80);
  const successor = typeof data.successor_id === "string" && uuid.test(data.successor_id)
    ? await db.from("firmadeal_public_successors").select("id").eq("id",data.successor_id).maybeSingle()
    : null;
  const revision = crypto.randomUUID();
  const sections = analysisSections(data.analysis_sections);
  const values = {
    seller_revision:revision,...details,
    ...(sections ? {analysis_sections:sections} : {}),
    ...(data.photos_pending === true ? {seller_photos_pending:true} : {}),
    user_id:user.id,draft_key:draftKey,status:"draft",type_of_operation:type,country,category,title,
    description:boundedText(data.description,5000),
    city:boundedText(data.city,120),region:REGIONS_BY_COUNTRY[country]?.includes(shortRegion) ? shortRegion : null,
    company_name:boundedText(data.company_name,160) || null,
    asking_price:optionalInt(data.asking_price,1_000_000_000),
    price_confidential:data.price_confidential === true,
    annual_revenue:optionalInt(data.annual_revenue,10_000_000_000),
    revenue_range:boundedText(data.revenue_range,30) || null,
    employees_range:boundedText(data.employees_range,30) || null,
    ebitda_range:boundedText(data.ebitda_range,30) || null,
    ebitda:Number.isSafeInteger(data.ebitda) && Math.abs(data.ebitda) <= 10_000_000_000 ? data.ebitda : null,
    employees:optionalInt(data.employees,1_000_000),
    founded_year:optionalInt(data.founded_year,new Date().getFullYear(),1800),
    status_business:boundedText(data.status_business,50) || null,
    reason_for_sale:boundedText(data.reason_for_sale,500) || null,
    business_model:boundedText(data.business_model,2000) || null,
    business_model_chips:Array.isArray(data.business_model_chips) ? data.business_model_chips.slice(0,20).map((value:unknown)=>boundedText(value,80)) : [],
    competition_chips:Array.isArray(data.competition_chips) ? data.competition_chips.slice(0,20).map((value:unknown)=>boundedText(value,80)) : [],
    assets_checklist:Array.isArray(data.assets_checklist) ? data.assets_checklist.slice(0,20).map((value:unknown)=>boundedText(value,80)) : [],
    visibility:data.visibility === "public" && data.confirm_public === true && !successor?.data ? "public" : "private",
    successor_id:successor?.data?.id ?? null,
    show_phone:false,is_example:false,
  };
  if (listingId || draftKey) {
    const request = db.from("listings").select("id,paid_at,checkout_session_id,status,stripe_subscription_id,seller_revision,seller_photos_pending").eq("user_id",user.id);
    const {data:existing,error} = await (listingId ? request.eq("id",listingId) : request.eq("draft_key",draftKey!)).maybeSingle();
    if (error) return NextResponse.json({error:"Der Entwurf konnte derzeit nicht geladen werden."},{status:503});
    if (existing?.paid_at || existing?.status === "active" || existing?.stripe_subscription_id) {
      return NextResponse.json({error:"Dieses Inserat wurde bereits eingereicht.",id:existing.id},{status:409});
    }
    if (listingId && !existing) return NextResponse.json({error:"Entwurf nicht gefunden."},{status:404});
    if (existing) {
      if (data.seller_revision && existing.seller_revision !== data.seller_revision) {
        return NextResponse.json({error:"Der Entwurf wurde inzwischen geändert. Öffnen Sie ihn erneut."},{status:409});
      }
      try { await closeSellerCheckout(existing.checkout_session_id); }
      catch (reason) {
        return NextResponse.json({error:reason instanceof SellerPaymentPending ? "Ihre Zahlung wird bereits geprüft." : "Eine offene Zahlung konnte gerade nicht geschlossen werden."},{status:reason instanceof SellerPaymentPending ? 409 : 503});
      }
      const update = db.from("listings").update(values).eq("id",existing.id).eq("user_id",user.id)
        .eq("seller_revision",existing.seller_revision).is("paid_at",null);
      const updated = await (existing.checkout_session_id ? update.eq("checkout_session_id",existing.checkout_session_id)
        : update.is("checkout_session_id",null)).select("id,seller_revision,seller_photos_pending").maybeSingle();
      if (updated.error) return NextResponse.json({error:"Änderungen konnten nicht gespeichert werden."},{status:503});
      if (!updated.data) return NextResponse.json({error:"Der Entwurf wurde inzwischen geändert."},{status:409});
      return NextResponse.json({id:existing.id,revision:updated.data.seller_revision,photosPending:updated.data.seller_photos_pending});
    }
  }
  const {data:listing,error} = await db.from("listings").insert(values).select("id,seller_revision,seller_photos_pending").single();
  if (error?.code === "23505" && draftKey) {
    const {data:existing} = await db.from("listings").select("id").eq("user_id",user.id).eq("draft_key",draftKey).maybeSingle();
    if (existing) return NextResponse.json({error:"Der Entwurf wurde gleichzeitig gespeichert. Bitte erneut versuchen.",id:existing.id},{status:409});
  }
  if (error || !listing) {
    console.error("[listings] draft storage failed",error?.code);
    return NextResponse.json({error:"Der Entwurf konnte derzeit nicht gespeichert werden."},{status:503});
  }
  return NextResponse.json({id:listing.id,revision:listing.seller_revision,photosPending:listing.seller_photos_pending});
}
