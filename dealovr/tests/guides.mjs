import test from "node:test";
import assert from "node:assert/strict";
import { taggedPilot, validPilot } from "../core/attribution.ts";
const query =
  "?utm_source=instagram&utm_medium=organic_story&utm_campaign=us_seller_pilot&utm_content=us03a";
test("seller attribution expires in seven days and ignores arbitrary query data", () => {
  const now = Date.now();
  const pilot = taggedPilot(query + "&email=example", now);
  assert.ok(pilot);
  assert.equal(pilot.utm_content, "us03a");
  assert.ok(!("email" in pilot));
  assert.equal(validPilot(pilot, now + 7 * 86400000), undefined);
  assert.equal(validPilot(pilot, now - 1), undefined);
  assert.equal(taggedPilot(query + "&utm_content=us03b"), undefined);
  assert.equal(taggedPilot(query.replace("instagram", "other")), undefined);
  assert.equal(validPilot({ ...pilot, utm_content: ["us03a"] }), undefined);
});
