import type Stripe from "stripe";
import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { privateDatabase } from "@/lib/firmadeal-db";
import { listingPrice,listingCurrency } from "@/lib/firmadeal-payment";
import { uuid } from "@/lib/firmadeal-input";

export const dynamic = "force-dynamic";

export async function POST(request:Request) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return NextResponse.json({error:"signature"},{status:400});
  let event:Stripe.Event;
  try {event = stripe.webhooks.constructEvent(await request.text(),signature,secret);}
  catch {return NextResponse.json({error:"signature"},{status:400});}
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  if (event.livemode !== /^(sk|rk)_live_/.test(key) || event.livemode && process.env.VERCEL_ENV === "preview" || !event.livemode && process.env.VERCEL_ENV === "production") {
    return NextResponse.json({error:"environment"},{status:400});
  }
  const db = privateDatabase();
  if (!db) return NextResponse.json({error:"storage"},{status:503});
  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object;
        const listing = session.metadata?.listing_id;
        if (!listing || !uuid.test(listing)) break;
        if (session.mode === "subscription") {
          const plan = session.metadata?.plan;
          if (!["monthly","yearly"].includes(plan ?? "") || typeof session.subscription !== "string") break;
          const subscription = await stripe.subscriptions.retrieve(session.subscription);
          if (!["trialing","active"].includes(subscription.status)) break;
          const {error} = await db.rpc("activate_listing_after_payment",{
            p_listing_id:listing,p_plan:plan,
            p_plan_expires_at:new Date(subscription.current_period_end*1000).toISOString(),
            p_stripe_subscription_id:subscription.id,p_stripe_customer_id:typeof session.customer === "string" ? session.customer : null,
            p_featured:plan === "yearly",
          });
          if (error) throw error;
          break;
        }
        if (session.mode !== "payment" || !["paid","no_payment_required"].includes(session.payment_status)) break;
        const legacy = session.metadata?.firmadeal_version !== "2";
        const user = session.metadata?.user_id ?? null;
        if (!legacy && (!user || !uuid.test(user) || session.client_reference_id !== listing)) break;
        const items = await stripe.checkout.sessions.listLineItems(session.id,{limit:2});
        const item = items.data[0];
        if (items.has_more || items.data.length !== 1 || item.quantity !== 1 ||
          item.price?.unit_amount !== listingPrice || session.currency !== listingCurrency ||
          session.amount_subtotal !== listingPrice || session.amount_total === null ||
          session.amount_total < 0 || session.amount_total > listingPrice ||
          session.amount_total === 0 && session.payment_status !== "no_payment_required") break;
        const {data,error} = await db.rpc("firmadeal_fulfil_checkout",{
          p_listing:listing,p_session:session.id,p_intent:typeof session.payment_intent === "string" ? session.payment_intent : null,
          p_customer:typeof session.customer === "string" ? session.customer : null,p_amount:session.amount_total,
          p_user:user,p_legacy:legacy,
        });
        if (error || data === "invalid") throw error ?? new Error("Checkout is not attached");
        if (data === "duplicate") console.error("[stripe-webhook] unexpected duplicate checkout for one entitlement");
        break;
      }
      case "charge.refunded": {
        const charge = event.data.object;
        if (typeof charge.payment_intent !== "string") break;
        const {error} = await db.from("payments").update({status:charge.refunded ? "refunded" : "partially_refunded"})
          .eq("stripe_payment_intent",charge.payment_intent);
        if (error) throw error;
        if (charge.refunded) {
          const {data:payment,error:lookup} = await db.from("payments").select("listing_id").eq("stripe_payment_intent",charge.payment_intent).maybeSingle();
          if (lookup) throw lookup;
          if (payment?.listing_id) {
            const {error} = await db.from("listings").update({status:"paused",visibility:"private",approved_at:null,
              plan_expires_at:new Date().toISOString()}).eq("id",payment.listing_id);
            if (error) throw error;
          }
        }
        break;
      }
      case "customer.subscription.deleted":
      case "invoice.payment_succeeded":
      case "invoice.payment_failed": {
        const subscription = event.type === "customer.subscription.deleted" ? event.data.object.id : event.data.object.subscription;
        if (typeof subscription !== "string") break;
        const name = event.type === "customer.subscription.deleted" ? "expire_listing_on_subscription_deleted"
          : event.type === "invoice.payment_succeeded" ? "clear_trial_after_payment" : "pause_listing_on_payment_failed";
        const {error} = await db.rpc(name,{p_stripe_subscription_id:subscription});
        if (error) throw error;
        break;
      }
    }
  } catch {
    console.error("[stripe-webhook] processing failed",event.type);
    return NextResponse.json({error:"retry"},{status:503});
  }
  return NextResponse.json({received:true});
}
