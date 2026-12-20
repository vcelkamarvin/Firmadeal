const assert = require("node:assert/strict");
process.env.STRIPE_SECRET_KEY = "sk_test_stub";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_local";
process.env.STRIPE_SELLER_PRICE_ID = "price_stub";
process.env.NEXT_PUBLIC_SITE_URL = "http://localhost";
let uid = "owner",
  creates = 0,
  session = "open";
const row = {
  id: "draft",
  owner: uid,
  revision: "version",
  public_data: { title: "test" },
  state: "draft",
};
const api = require("../../src/lib/sellerServer");
let held = true;
function from(table) {
  if (table === "checkout_review")
    return {
      select() {
        return this;
      },
      is() {
        return this;
      },
      limit() {
        return { data: held ? [{}] : [] };
      },
    };

  let match = true,
    changes = {};
  return {
    select() {
      return this;
    },
    eq(k, v) {
      match = match && row[k] === v;
      return this;
    },
    update(data) {
      changes = data;
      return this;
    },
    single() {
      return match
        ? { data: { ...Object.assign(row, changes) } }
        : { error: true };
    },
  };
}
require.cache[require.resolve("../../src/lib/sellerServer")].exports = {
  ...api,
  owner: async () => uid,
  db: () => ({ from }),
};
const stripe = require("../../src/lib/stripe").getStripeClient();
const price = {
  id: "price_stub",
  currency: "eur",
  unit_amount: 8700,
  type: "one_time",
  tax_behavior: "inclusive",
  active: true,
};
stripe.prices.retrieve = async () => price;
stripe.checkout.sessions.create = async (data, options) => {
  assert.equal(options.idempotencyKey, "seller:version");
  assert.equal(data.line_items[0].price, price.id);
  assert.equal(data.metadata.owner, uid);
  creates++;
  return { id: "session", url: "local", currency: "eur", amount_total: 8700 };
};
stripe.checkout.sessions.retrieve = async () => ({
  status: session,
  url: "local",
});
const { POST } = require("../../src/app/api/create-checkout-session/route");
async function call(extra = {}) {
  return POST(
    new Request("http://localhost/api/create-checkout-session", {
      method: "POST",
      headers: {
        origin: "http://localhost",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        id: row.id,
        revision: "version",
        uid,
        approved: true,
        amount: 1,
        ...extra,
      }),
    }),
  );
}
(async () => {
  assert.equal((await call({ approved: false })).status, 400);
  assert.equal((await call()).status, 503);
  process.env.SELLER_CHECKOUT_MODE = "test-after-reconciliation";
  assert.equal((await call()).status, 503);
  held = false;
  uid = "other";
  assert.equal((await call()).status, 409);
  uid = null;
  assert.equal((await call()).status, 401);
  uid = "owner";
  price.tax_behavior = "unspecified";
  assert.equal((await call()).status, 503);
  price.tax_behavior = "inclusive";
  assert.equal((await call()).status, 200);
  assert.equal((await call()).status, 200);
  session = "complete";
  assert.equal((await call()).status, 202);
  row.state = "paid";
  assert.equal((await call()).status, 409);
  assert.equal(creates, 1);
  console.log(
    "PASS checkout stub, account, approval, tax gate, reuse after cancel, pending, paid",
  );
})();
