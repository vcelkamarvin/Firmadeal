import { stripe } from "@/lib/stripe";
import { amount, testConfigured } from "@/lib/salePayment";
import { db, owner, reply, validOrigin } from "@/lib/sellerServer";

export async function POST(req: Request) {
  if (!validOrigin(req)) return reply({}, 403);
  const uid = await owner();
  if (!uid) return reply({}, 401);
  const b = await req.json().catch(() => null);
  if (!b?.id || !b.revision || b.approved !== true || b.uid !== uid)
    return reply({}, 400);
  if (
    process.env.SELLER_CHECKOUT_MODE !== "test-after-reconciliation" ||
    !testConfigured()
  )
    return reply({}, 503);
  try {
    const review = await db()
      .from("checkout_review")
      .select("event_id")
      .is("resolved_at", null)
      .limit(1);
    if (review.error || review.data?.length !== 0) return reply({}, 503);
    const orders = () => db().from("seller_orders");
    const { data: row } = await orders()
      .select("*")
      .eq("id", b.id)
      .eq("owner", uid)
      .eq("revision", b.revision)
      .single();
    if (!row?.public_data || row.state === "paid") return reply({}, 409);
    if (row.session_id) {
      const session = await stripe.checkout.sessions.retrieve(row.session_id);
      if (session.status === "open" && session.url)
        return reply({ url: session.url });
      return reply({ pending: true }, 202);
    }
    const price = await stripe.prices.retrieve(
      process.env.STRIPE_SELLER_PRICE_ID!,
    );
    if (
      !price.active ||
      price.livemode ||
      price.currency !== "eur" ||
      price.unit_amount !== amount ||
      price.type !== "one_time" ||
      price.tax_behavior !== "inclusive"
    )
      return reply({}, 503);
    if (row.state === "draft") {
      const { error } = await orders()
        .update({ state: "checkout", approved_at: new Date().toISOString() })
        .eq("id", row.id)
        .eq("owner", uid)
        .eq("revision", row.revision)
        .eq("state", "draft")
        .select("id")
        .single();
      if (error) return reply({}, 409);
    } else if (
      !row.approved_at ||
      Date.now() - Date.parse(row.approved_at) > 23 * 3600000
    )
      return reply({}, 409);
    const back = process.env.NEXT_PUBLIC_SITE_URL + "/sell";
    const s = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        payment_method_types: ["card"],
        line_items: [{ price: price.id, quantity: 1 }],
        client_reference_id: row.id,
        metadata: {
          flow: "seller-v2",
          order: row.id,
          owner: uid,
          revision: row.revision,
        },
        success_url: back,
        cancel_url: back,
      },
      { idempotencyKey: "seller:" + row.revision },
    );
    if (
      !s.url ||
      s.livemode ||
      s.amount_total !== amount ||
      s.currency !== "eur"
    )
      return reply({}, 503);
    const { error } = await orders()
      .update({ session_id: s.id })
      .eq("id", row.id)
      .eq("state", "checkout")
      .eq("revision", row.revision)
      .select("id")
      .single();
    if (error) return reply({}, 409);
    return reply({ url: s.url });
  } catch {
    return reply({}, 503);
  }
}
