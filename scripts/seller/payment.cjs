const assert = require("node:assert/strict");
const { outcome } = require("../../src/lib/salePayment");
const { blank, project, complete, parseSale } = require("../../src/lib/sale");
const { getStripeClient } = require("../../src/lib/stripe");
process.env.STRIPE_SECRET_KEY = "sk_test_stub";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_local";
process.env.STRIPE_SELLER_PRICE_ID = "price_stub";
const stripe = getStripeClient();
const sale = parseSale({
  ...blank,
  title: "Testgeschäft",
  category: "Handwerk",
  region: "Bayern",
  description: "Übergabe des fiktiven Betriebes nach Einarbeitung.",
  handover: "Kurzfristig",
  revenue: "1234567",
  phone: "private",
});
assert(complete(sale));
assert(!complete({ ...sale, title: "mail@example.com" }));
assert.equal(project(sale).asking_price, null);
assert.doesNotMatch(JSON.stringify(project(sale)), /1234567|private/);
const kind = "checkout.session.completed";
const s = {
  id: "test",
  mode: "payment",
  amount_total: 8700,
  currency: "eur",
  status: "complete",
  payment_status: "paid",
  metadata: { flow: "seller-v2", order: "id", owner: "owner", revision: "rev" },
  client_reference_id: "id",
  livemode: false,
};
assert.equal(outcome(s, kind), "paid");
assert.equal(outcome(s, "checkout.session.async_payment_succeeded"), "paid");
for (const changes of [
  { livemode: true },
  { payment_status: "unpaid" },
  { status: "open" },
  { amount_total: 1 },
  { currency: "usd" },
  { client_reference_id: "x" },
  { metadata: {} },
])
  assert.equal(outcome({ ...s, ...changes }, kind), null);
assert.equal(
  outcome(
    { ...s, payment_status: "unpaid" },
    "checkout.session.async_payment_failed",
  ),
  "retry",
);
assert.equal(
  outcome(
    { ...s, status: "expired", payment_status: "unpaid" },
    "checkout.session.expired",
  ),
  "retry",
);
let calls = 0,
  held = 0,
  failed = false;
require.cache[require.resolve("../../src/lib/sellerServer")] = {
  exports: {
    reply: (o, status = 200) => Response.json(o, { status }),
    db: () => ({
      from: (name) => ({
        upsert: async (data, opts) => {
          assert.equal(name, "checkout_review");
          assert.equal(data.session_id, "cs_old");
          assert.equal(opts.ignoreDuplicates, true);
          assert(!("email" in data));
          held++;
          return { error: failed };
        },
      }),
      rpc: async (name, args) => {
        assert.equal(name, "settle_seller_order");
        assert.equal(args.session_key, "test");
        calls++;
        return { data: true };
      },
    }),
  },
};
const route = require("../../src/app/api/stripe-webhook/route");
async function signed(session, tamper = false) {
  const payload = JSON.stringify({
    id: "evt_test",
    type: kind,
    livemode: false,
    data: { object: session },
  });
  const signature = stripe.webhooks.generateTestHeaderString({
    payload,
    secret: process.env.STRIPE_WEBHOOK_SECRET,
  });
  return route.POST(
    new Request("http://localhost", {
      method: "POST",
      body: payload + (tamper ? " " : ""),
      headers: { "stripe-signature": signature },
    }),
  );
}
(async () => {
  assert.equal((await signed(s, true)).status, 400);
  const legacy = {
    ...s,
    id: "cs_old",
    metadata: { listing_id: "old", plan: "test" },
  };
  assert.equal((await signed(legacy, true)).status, 400);
  assert.equal(held, 0);
  assert.equal((await signed(legacy)).status, 202);
  assert.equal((await signed({ ...legacy, amount_total: 100 })).status, 202);
  failed = true;
  assert.equal((await signed(legacy)).status, 503);
  assert.equal(held, 3);
  assert.equal(calls, 0);
  await signed({ ...s, payment_status: "unpaid" });
  assert.equal(calls, 0);
  assert.equal((await signed(s)).status, 200);
  assert.equal(calls, 1);
  console.log(
    "PASS projection, signed Stripe handler, invalid signature, unpaid, delayed and failed",
  );
})();
