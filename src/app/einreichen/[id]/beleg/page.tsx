import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { confirmedUser,privateDatabase } from "@/lib/firmadeal-db";
import { uuid } from "@/lib/firmadeal-input";
import { money } from "@/lib/firmadeal-format";
import { stripe } from "@/lib/stripe";
import { paymentConfigured } from "@/lib/seller-checkout";

export const metadata = {title:"Zahlungsbeleg",robots:{index:false,follow:false}};

export default async function Page({params}: {params:Promise<{id:string}>}) {
  const {id} = await params;
  if (!uuid.test(id)) notFound();
  const user = await confirmedUser();
  if (!user) redirect(`/login?redirect=${encodeURIComponent(`/einreichen/${id}/beleg`)}`);
  const db = privateDatabase();
  if (!db) notFound();
  const {data:payment} = await db.from("payments").select("amount,status,created_at,stripe_payment_intent")
    .eq("listing_id",id).eq("user_id",user.id).in("status",["completed","paid","succeeded","refunded","partially_refunded"])
    .order("created_at",{ascending:false}).limit(1).maybeSingle();
  if (!payment || !["completed","paid","succeeded"].includes(payment.status)) notFound();
  let stripeReceipt:string|null = null;
  if (payment.stripe_payment_intent && paymentConfigured()) {
    try {
      const intent = await stripe.paymentIntents.retrieve(payment.stripe_payment_intent,{expand:["latest_charge"]});
      const charge = intent.latest_charge;
      const url = typeof charge === "object" && charge?.receipt_url ? new URL(charge.receipt_url) : null;
      if (url?.origin === "https://pay.stripe.com") stripeReceipt = url.href;
    } catch { /* The locally recorded confirmation is still available. */ }
  }
  return <div className="fd-page"><main className="fd-wrap fd-page-head fd-form">
    <Link className="fd-crumb" href={`/einreichen/${id}`}>← Zur Einreichung</Link>
    <h1>Zahlungsbeleg</h1>
    <article className="fd-card fd-form">
      <h2 className="fd-small-title">Firmadeal · Betriebsübergabe</h2>
      <p>{new Intl.DateTimeFormat("de-DE",{dateStyle:"long",timeZone:"Europe/Berlin"}).format(new Date(payment.created_at))}</p>
      <p>Bestätigter Gesamtbetrag: <strong>{money(payment.amount/100)}</strong></p>
      {stripeReceipt && <a className="fd-text-link" href={stripeReceipt}>Originalbeleg bei Stripe öffnen</a>}
    </article>
  </main></div>;
}
