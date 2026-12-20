import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { confirmedUser,privateDatabase } from "@/lib/firmadeal-db";
import { listingPrice,listingCurrency } from "@/lib/firmadeal-payment";
import { uuid } from "@/lib/firmadeal-input";

export async function POST(request:Request) {
  const user = await confirmedUser();
  if (!user) return NextResponse.json({error:"Bitte melden Sie sich an."},{status:401});
  const db = privateDatabase();
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  const live = /^(sk|rk)_live_/.test(key);
  if (!db || !key || (process.env.VERCEL_ENV === "production" && !live) ||
    (process.env.VERCEL_ENV === "preview" && live)) {
    return NextResponse.json({error:"Die Zahlung ist vorübergehend nicht verfügbar."},{status:503});
  }
  const {listingId} = await request.json().catch(() => ({}));
  if (typeof listingId !== "string" || !uuid.test(listingId)) return NextResponse.json({error:"Ungültiger Entwurf."},{status:400});
  const {data:listing,error} = await db.from("listings").select("id,status,paid_at,checkout_session_id,stripe_subscription_id,is_example")
    .eq("id",listingId).eq("user_id",user.id).maybeSingle();
  if (error) return NextResponse.json({error:"Der Entwurf konnte nicht geladen werden."},{status:503});
  if (!listing || listing.is_example) return NextResponse.json({error:"Entwurf nicht gefunden."},{status:404});
  const {data:prior,error:payError} = await db.from("payments").select("id").eq("listing_id",listingId).in("status",["completed","paid","succeeded"]).limit(1);
  if (payError) return NextResponse.json({error:"Der Zahlungsstatus konnte nicht geprüft werden."},{status:503});
  if (listing.paid_at || listing.status === "active" || listing.stripe_subscription_id || prior?.length) {
    return NextResponse.json({error:"already_paid"},{status:409});
  }

  try {
    const previous = listing.checkout_session_id ? await stripe.checkout.sessions.retrieve(listing.checkout_session_id) : null;
    if (previous?.status === "complete") return NextResponse.json({error:"already_paid"},{status:409});
    if (previous?.status === "open" && previous.url) return NextResponse.json({url:previous.url});
    const site = process.env.VERCEL_ENV === "preview" ? new URL(request.url).origin : "https://www.firmadeal.de";
    const session = await stripe.checkout.sessions.create({
      mode:"payment",payment_method_types:["card"],allow_promotion_codes:true,
      line_items:[{price_data:{currency:listingCurrency,unit_amount:listingPrice,product_data:{name:"Firmadeal · Betriebsübergabe"}},quantity:1}],
      metadata:{listing_id:listingId,user_id:user.id,plan:"test",firmadeal_version:"2"},
      client_reference_id:listingId,
      success_url:`${site}/konto?payment=return`,
      cancel_url:`${site}/einreichen/${listingId}?abgebrochen=1`,
    },{idempotencyKey:`firmadeal-listed-${listingId}-${previous?.id ?? "first"}`});
    const update = db.from("listings").update({checkout_session_id:session.id})
      .eq("id",listingId).eq("user_id",user.id).is("paid_at",null);
    const {data:saved,error:saveError} = await (previous
      ? update.eq("checkout_session_id",previous.id)
      : update.is("checkout_session_id",null)).select("id").maybeSingle();
    if (saveError) throw saveError;
    if (!saved) {
      const {data:latest} = await db.from("listings").select("paid_at,checkout_session_id").eq("id",listingId).eq("user_id",user.id).maybeSingle();
      if (latest?.paid_at) return NextResponse.json({error:"already_paid"},{status:409});
      if (latest?.checkout_session_id !== session.id) throw new Error("Checkout not attached");
    }
    if (!session.url) throw new Error("Checkout URL unavailable");
    return NextResponse.json({url:session.url});
  } catch {
    console.error("[checkout] session could not be prepared");
    return NextResponse.json({error:"Die Zahlung konnte nicht vorbereitet werden. Bitte versuchen Sie es erneut."},{status:503});
  }
}
