import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server.js";
import { randomUUID } from "node:crypto";
import { inventory } from "../core/data.ts";
import { handleInterest } from "../core/interest.ts";
import { sendNotice } from "../core/notifications.ts";

test("Sample inquiries are sent only to the team with validated buyer Reply-To, budget and terms", async () => {
  const sample = inventory[1],
    origin = "https://dealovr.vercel.app";
  const fields = {
    requestId: randomUUID(),
    id: sample.id,
    email: "buyer@example.com",
    message: "I want a pool business",
    amount: 365000,
    terms: "Cash purchase",
    consent: true,
    to: "redirect@example.com",
    title: "Spoofed business",
  };
  const sent = [];
  const fake = async (event, settings) =>
    sendNotice(event, settings, async (url, request) => {
      sent.push({
        body: JSON.parse(request.body),
        key: request.headers["Idempotency-Key"],
      });
      return new Response('{"id":"sent"}');
    });
  const call = (overrides = {}, deliver = fake, source = origin) =>
    handleInterest(
      new NextRequest(origin + "/api/interest", {
        method: "POST",
        headers: {
          host: "dealovr.vercel.app",
          origin: source,
          "content-type": "application/json",
        },
        body: JSON.stringify({ ...fields, ...overrides }),
      }),
      deliver,
      { from: "notifications@firmadeal.de", key: "test" },
      "delivered+team@resend.dev",
    );
  for (const bad of [
    { consent: false },
    { id: 0 },
    { email: "a@b.com,c@d.com" },
    { amount: -10 },
    { website: "bot" },
    { message: "" },
  ])
    assert.equal((await call(bad)).status, 400);
  assert.equal((await call({}, fake, "https://other.invalid")).status, 403);
  assert.equal(sent.length, 0);
  assert.equal((await call()).status, 200);
  assert.equal((await call()).status, 200);
  const { body, key } = sent[0];
  assert.equal(key, sent[1].key);
  assert.deepEqual(body.to, ["delivered+team@resend.dev"]);
  assert.equal(body.reply_to, fields.email);
  assert.match(body.html, /mailto:buyer@example.com/);
  assert.match(body.text, /Pool Maintenance Company/);
  assert.match(body.text, /Cash purchase/);
  assert.match(body.html, /\$365,000/);
  assert.doesNotMatch(body.html, /Spoofed|redirect@example.com/);
  assert.equal((await call({}, async () => false)).status, 503);
  assert.equal((await call({ amount: null })).status, 200);
  assert.doesNotMatch(sent.at(-1).body.text, /Cash purchase|365,000/);
});
