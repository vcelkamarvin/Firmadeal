import test from "node:test";
import assert from "node:assert/strict";
import { checkoutData, entitled } from "../src/lib/guide-checkout.ts";

for (const [market, currency, amount] of [
  ["buyer-us", "usd", 1999],
  ["buyer-de", "eur", 3800],
]) {
  test(
    market + " uses a fixed price and keeps buyer and seller access separate",
    () => {
      const data = checkoutData(market);
      assert.equal(data.get("line_items[0][price_data][currency]"), currency);
      assert.equal(
        data.get("line_items[0][price_data][unit_amount]"),
        String(amount),
      );
      assert.equal(data.get("metadata[guide]"), "guide48-" + market);
      assert.equal(data.get("ui_mode"), "embedded_page");
      const charge = {
        paid: true,
        refunded: false,
        amount_refunded: 0,
        disputed: false,
      };
      const s = {
        id: "cs_test_session12345",
        mode: "payment",
        ui_mode: "embedded_page",
        livemode: false,
        amount_total: amount,
        currency,
        status: "complete",
        payment_status: "paid",
        metadata: { guide: "guide48-" + market },
        payment_intent: { status: "succeeded", latest_charge: charge },
      };
      assert.equal(entitled(s, market), true);
      assert.equal(entitled(s, market.replace("buyer-", "")), false);
      for (const result of [
        { livemode: true },
        { payment_status: "unpaid" },
        { amount_total: 1 },
        { metadata: { guide: "guide48-" + market.replace("buyer-", "") } },
      ])
        assert.equal(entitled({ ...s, ...result }, market), false);
      for (const patch of [
        { paid: false },
        { amount_refunded: 1 },
        { disputed: true },
        { refunded: true },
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
