import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { confirmedUser,privateDatabase } from "@/lib/firmadeal-db";
import { listingPrice,listingCurrency } from "@/lib/firmadeal-payment";
import { uuid } from "@/lib/firmadeal-input";
import { closeSellerCheckout,paymentConfigured,SellerPaymentPending } from "@/lib/seller-checkout";

function reply(data:object,status=200) {
  return NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
}

function openSession(session:Stripe.Checkout.Session,embedded:boolean) {
  if (embedded && session.client_secret) return reply({clientSecret:session.client_secret});
  if (!embedded && session.url) return reply({url:session.url});
  throw new Error("Checkout session details unavailable");
}

export async function POST(request:Request) {
  const user = await confirmedUser();
  if (!user) return reply({error:"Bitte melden Sie sich an."},401);
  const db = privateDatabase();
  if (!db || !paymentConfigured()) return reply({error:"Die Zahlung ist vorübergehend nicht verfügbar."},503);
  const {listingId,mode,revision,statusOnly} = await request.json().catch(() => ({}));
  if (typeof listingId !== "string" || !uuid.test(listingId)) return reply({error:"Ungültiger Entwurf."},400);
  const {data:listing,error} = await db.from("listings")
    .select("id,status,paid_at,checkout_session_id,stripe_subscription_id,is_example,seller_revision,seller_photos_pending")
    .eq("id",listingId).eq("user_id",user.id).maybeSingle();
  if (error) return reply({error:"Der Entwurf konnte nicht geladen werden."},503);
  if (!listing || listing.is_example) return reply({error:"Entwurf nicht gefunden."},404);
  const {data:prior,error:payError} = await db.from("payments").select("id").eq("listing_id",listingId).in("status",["completed","paid","succeeded"]).limit(1);
  if (payError) return reply({error:"Der Zahlungsstatus konnte nicht geprüft werden."},503);
  if (listing.paid_at || listing.status === "active" || listing.stripe_subscription_id || prior?.length) {
    return reply({state:"paid",error:"already_paid"},statusOnly ? 200 : 409);
  }
  if (!statusOnly && (listing.seller_photos_pending || (mode !== undefined && (revision !== listing.seller_revision)))) {
    return reply({error:"Der Entwurf wurde geändert oder Fotos werden noch gespeichert. Öffnen Sie die Vorschau erneut."},409);
  }
  const embedded = mode === "embedded";
  if (!statusOnly && mode !== undefined && mode !== "embedded" && mode !== "hosted") return reply({error:"Ungültige Zahlungsart."},400);
  try {
    const previous = listing.checkout_session_id ? await stripe.checkout.sessions.retrieve(listing.checkout_session_id) : null;
    if (previous?.status === "complete") return reply({state:"processing"},statusOnly ? 200 : 409);
    if (statusOnly) return reply({state:previous?.status === "open" ? "open" : "ready"});
    if (previous?.status === "open") {
      if (embedded ? Boolean(previous.client_secret) : Boolean(previous.url)) return openSession(previous,embedded);
      await closeSellerCheckout(previous.id);
    }
    const site = process.env.VERCEL_ENV === "production" ? "https://www.firmadeal.de" : new URL(request.url).origin;
    const result = `${site}/einreichen/${listingId}`;
    const session = await stripe.checkout.sessions.create({
      mode:"payment",payment_method_types:["card"],allow_promotion_codes:true,locale:"de",
      line_items:[{price_data:{currency:listingCurrency,unit_amount:listingPrice,product_data:{name:"Firmadeal · Betriebsübergabe"}},quantity:1}],
      metadata:{listing_id:listingId,user_id:user.id,plan:"test",firmadeal_version:"2"},
      client_reference_id:listingId,
      ...(embedded ? {ui_mode:"embedded",redirect_on_completion:"if_required",return_url:`${result}?zahlung=zurueck`}
        : {success_url:`${result}?zahlung=zurueck`,cancel_url:`${result}?abgebrochen=1`}),
    },{idempotencyKey:`fd2-${listingId}-${listing.seller_revision}-${previous?.id ?? "first"}-${embedded ? "embedded" : "hosted"}`});
    const update = db.from("listings").update({checkout_session_id:session.id})
      .eq("id",listingId).eq("user_id",user.id).eq("seller_revision",listing.seller_revision)
      .eq("seller_photos_pending",false).is("paid_at",null);
    const {data:saved,error:saveError} = await (previous ? update.eq("checkout_session_id",previous.id)
      : update.is("checkout_session_id",null)).select("id").maybeSingle();
    if (saveError) throw saveError;
    if (!saved) {
      const {data:latest,error:readError} = await db.from("listings").select("paid_at,checkout_session_id").eq("id",listingId).eq("user_id",user.id).maybeSingle();
      if (readError) throw readError;
      if (latest?.checkout_session_id !== session.id) {
        await closeSellerCheckout(session.id);
        return reply({error:"Zahlung wurde in einem anderen Fenster vorbereitet. Bitte erneut versuchen."},409);
      }
      if (latest?.paid_at) return reply({state:"paid",error:"already_paid"},409);
    }
    return openSession(session,embedded);
  } catch (reason) {
    if (reason instanceof SellerPaymentPending) return reply({state:"processing"},409);
    console.error("[checkout] session could not be prepared");
    return reply({error:"Die Zahlung konnte nicht vorbereitet werden. Bitte versuchen Sie es erneut."},503);
  }
}
