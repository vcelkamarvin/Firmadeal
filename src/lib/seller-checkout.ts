import { stripe } from "@/lib/stripe";

export class SellerPaymentPending extends Error {}

export function paymentConfigured() {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  const live = /^(sk|rk)_live_/.test(key);
  return /^(sk|rk)_(live|test)_/.test(key) && (process.env.VERCEL_ENV === "production" ? live : !live);
}

// A customer may have the old payment open in another tab. Close it before editing its order.
export async function closeSellerCheckout(sessionId:string | null) {
  if (!sessionId) return;
  if (!paymentConfigured()) throw new Error("Stripe unavailable");
  const checkout = await stripe.checkout.sessions.retrieve(sessionId);
  if (checkout.status === "complete") throw new SellerPaymentPending();
  if (checkout.status !== "open") return;
  try { await stripe.checkout.sessions.expire(checkout.id); }
  catch (error) {
    const latest = await stripe.checkout.sessions.retrieve(checkout.id);
    if (latest.status === "complete") throw new SellerPaymentPending();
    if (latest.status !== "expired") throw error;
  }
}
