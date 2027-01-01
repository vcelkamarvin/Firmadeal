import test from "node:test";
import assert from "node:assert/strict";
import {
  checkoutData,
  entitled,
  credentials,
} from "../src/lib/guide-checkout.ts";
const charge = {
  paid: true,
  refunded: false,
  amount_refunded: 0,
  disputed: false,
};
for (const [market, currency, amount] of [
  ["us", "usd", 1999],
  ["de", "eur", 3800],
]) {
  test(
    market + " embedded Stripe checkout without redirects or amount overrides",
    () => {
      const data = checkoutData(market);
      assert.equal(
        data.get("line_items[0][price_data][unit_amount]"),
        String(amount),
      );
      assert.equal(data.get("line_items[0][price_data][currency]"), currency);
      assert.equal(data.get("adaptive_pricing[enabled]"), "false");
      assert.equal(data.get("ui_mode"), "embedded_page");
      assert.equal(data.get("redirect_on_completion"), "never");
    },
  );
  test(
    market +
      " download requires a matching paid test session and a valid charge",
    () => {
      const s = {
        id: "cs_test_example",
        livemode: false,
        mode: "payment",
        ui_mode: "embedded_page",
        currency,
        amount_total: amount,
        metadata: { guide: "guide48-" + market },
        payment_status: "paid",
        status: "complete",
        payment_intent: { status: "succeeded", latest_charge: charge },
      };
      assert.equal(entitled(s, market), true);
      assert.equal(entitled(s, market === "de" ? "us" : "de"), false);
      for (const patch of [
        { livemode: true },
        { payment_status: "unpaid" },
        { status: "expired" },
        { amount_total: 1 },
        { metadata: {} },
        { payment_intent: null },
      ])
        assert.equal(entitled({ ...s, ...patch }, market), false);
      for (const patch of [
        { refunded: true },
        { amount_refunded: 100 },
        { disputed: true },
        { paid: false },
      ])
        assert.equal(
          entitled(
            {
              ...s,
              payment_intent: {
                status: "succeeded",
                latest_charge: { ...charge, ...patch },
              },
            },
            market,
          ),
          false,
        );
    },
  );
}
test("live keys rejected before any API call", () => {
  process.env.FD_BOOK_TEST_SECRET = "sk_live_invalid";
  process.env.FD_BOOK_TEST_PUBLIC = "pk_test_example";
  assert.throws(credentials);
  process.env.FD_BOOK_TEST_SECRET = "rkcs_test_example";
  process.env.FD_BOOK_TEST_PUBLIC = "pk_live_invalid";
  assert.throws(credentials);
});
