import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { confirmedUser, privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";

export async function POST(request:Request) {
  const user = await confirmedUser();
  if (!user) return NextResponse.json({error:"Nicht angemeldet."},{status:401});
  const db = privateDatabase();
  if (!db) return NextResponse.json({error:"Vorübergehend nicht verfügbar."},{status:503});
  const {listingId} = await request.json().catch(() => ({}));
  if (typeof listingId !== "string" || !uuid.test(listingId)) return NextResponse.json({error:"Ungültiges Inserat."},{status:400});
  const {data:listing} = await db.from("listings").select("stripe_subscription_id").eq("id",listingId).eq("user_id",user.id).maybeSingle();
  if (!listing?.stripe_subscription_id) return NextResponse.json({error:"Kein Abonnement gefunden."},{status:404});
  try {await stripe.subscriptions.update(listing.stripe_subscription_id,{cancel_at_period_end:true});}
  catch {return NextResponse.json({error:"Das Abonnement konnte derzeit nicht gekündigt werden."},{status:503});}
  const {error} = await db.from("listings").update({status:"cancelling"}).eq("id",listingId).eq("user_id",user.id);
  return NextResponse.json(error ? {error:"Der Kontostatus konnte nicht aktualisiert werden."} : {success:true},{status:error ? 503 : 200});
}
