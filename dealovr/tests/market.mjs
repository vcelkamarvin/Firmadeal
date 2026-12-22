import { test } from "node:test";
import assert from "node:assert/strict";
import { rates } from "../core/market.ts";
import { commission } from "../shared/firmadeal-model.ts";
test("2025 sector observations and annual listing difference", () => {
  for (const [name, price, sales, days] of [
    ["Cleaning", 414000, 154, 153],
    ["Landscaping", 460800, 211, 173],
    ["HVAC", 504000, 123, 181],
    ["Laundromats", 741600, 169, 138],
  ]) {
    const r = rates[name];
    assert.deepEqual(
      [Math.round(r.multiple * 180000), r.sales, r.days],
      [price, sales, days],
    );
  }
  assert.equal(commission(414000, 10, 0, 0, 0) - 399, 41001);
});
