import type Stripe from "stripe";
import { PLANS } from "./stripe";
export const amount = PLANS.test.price;
export function testConfigured() {
  return (
    process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") &&
    process.env.STRIPE_SELLER_PRICE_ID?.startsWith("price_") &&
    process.env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_")
  );
}
export function outcome(s: Stripe.Checkout.Session, kind: string) {
  if (
    s.livemode ||
    s.mode !== "payment" ||
    s.currency !== "eur" ||
    s.amount_total !== amount ||
    s.metadata?.flow !== "seller-v2" ||
    !s.metadata.order ||
    !s.metadata.owner ||
    !s.metadata.revision ||
    s.client_reference_id !== s.metadata.order
  )
    return null;
  if (
    s.status === "complete" &&
    s.payment_status === "paid" &&
    [
      "checkout.session.completed",
      "checkout.session.async_payment_succeeded",
    ].includes(kind)
  )
    return "paid";
  if (s.payment_status !== "unpaid") return null;
  if (
    (s.status === "expired" && kind === "checkout.session.expired") ||
    (s.status === "complete" &&
      kind === "checkout.session.async_payment_failed")
  )
    return "retry";
  return null;
}
