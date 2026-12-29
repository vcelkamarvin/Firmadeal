import { BlobPreconditionFailedError } from "@vercel/blob";
import { inboxListing, market } from "../core/publishing.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import Stripe from "stripe";
import { NextRequest } from "next/server.js";
import { handleBilling } from "../core/billing.ts";

async function localServer(t, handler) {
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const part of req) chunks.push(part);
    try {
      await handler(req, res, Buffer.concat(chunks).toString());
    } catch (e) {
      res.writeHead(500).end();
      throw e;
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  return server.address().port;
}

// No Stripe account, external requests or Vercel credentials. The real SDK
// speaks to a loopback-only fake API over HTTP, including signature verification.
test("Dealovr checkout, renewal, access control, refunds and cancellation", async (t) => {
  const records = new Map(),
    sessions = new Map(),
    requests = [],
    subscriptions = new Map();
  let conflict = false;
  let redeemConflict = false;
  let allowSwitch = false,
    live = false;
  const api = await localServer(t, async (req, res, raw) => {
    const args = Object.fromEntries(new URLSearchParams(raw));
    const path = req.url.split("?")[0];
    const send = (value) =>
      res
        .writeHead(200, { "content-type": "application/json" })
        .end(JSON.stringify(value));
    if (path === "/v1/checkout/sessions" && req.method === "POST") {
      const id = "cs_" + sessions.size;
      requests.push({ args, idempotencyKey: req.headers["idempotency-key"] });
      const session = {
        id,
        status: "open",
        mode: args.mode,
        livemode: live,
        subscription: null,
        client_reference_id: args.client_reference_id,
        url: "https://checkout.stripe.com/" + id,
        metadata: {
          market: args["metadata[market]"],
          owner: args["metadata[owner]"],
          plan: args["metadata[plan]"],
        },
      };
      sessions.set(id, session);
      return send(session);
    }
    const parts = path.split("/"),
      session = sessions.get(parts[4]);
    if (session) {
      if (parts[5] === "expire") session.status = "expired";
      return send(session);
    }
    if (path === "/v1/billing_portal/configurations") {
      return send({
        data: [
          {
            id: "bpc_fake",
            livemode: live,
            active: true,
            features: {
              subscription_update: { enabled: allowSwitch },
              subscription_cancel: { enabled: true },
            },
          },
        ],
      });
    }
    if (path === "/v1/billing_portal/sessions") {
      assert.equal(args.configuration, "bpc_fake");
      assert.equal(args.customer, "cus_synthetic");
      return send({ url: "https://billing.stripe.com/synthetic" });
    }
    if (parts[2] === "prices")
      return send({
        id: parts[3],
        livemode: live,
        active: true,
        tax_behavior: "exclusive",
        metadata: { market: "dealovr-us" },
        product: { active: true, metadata: { market: "dealovr-us" } },
        currency: "usd",
        unit_amount: 7900,
        recurring: { interval: "month", interval_count: 1 },
      });
    if (parts[2] === "subscriptions") return send(subscriptions.get(parts[3]));
    if (parts[2] === "invoices")
      return send({
        id: "in_fake",
        subscription: "sub_fake",
        subscription_details: {
          metadata: subscriptions.get("sub_fake").metadata,
        },
      });
    if (parts[2] === "charges")
      return send({ id: "ch_fake", invoice: "in_fake" });
    assert.fail("Unexpected mocked Stripe path " + path);
  });
  const stripe = new Stripe("fixture", {
    host: "127.0.0.1",
    port: api,
    protocol: "http",
    maxNetworkRetries: 0,
  });
  const config = {
    stripe,
    mode: "test",
    webhook: randomUUID(),
    store: {
      async read(key) {
        return records.get(key) || null;
      },
      async write(key, data, etag) {
        assert.match(key, /^billing\/(live|test)\/[a-f0-9]{64}\.json$/);
        assert.equal(records.get(key)?.etag, etag);
        if (redeemConflict && !data.backup) {
          redeemConflict = false;
          records.set(key, { data: records.get(key).data, etag: randomUUID() });
          throw new BlobPreconditionFailedError();
        }
        if (conflict && data.status === "active") {
          conflict = false;
          const prior = records.get(key).data;
          records.set(key, {
            data: { ...prior, backup: "concurrent update" },
            etag: randomUUID(),
          });
          throw new BlobPreconditionFailedError();
        }
        const next = randomUUID();
        records.set(key, { data, etag: next });
        return next;
      },
    },
  };
  let enabled = true;
  const port = await localServer(t, async (req, res, raw) => {
    const request = new NextRequest("http://" + req.headers.host + req.url, {
      method: req.method,
      headers: req.headers,
      body: raw || undefined,
    });
    const result = await handleBilling(
      request,
      req.url.split("?")[0].split("/").at(-1),
      enabled ? config : null,
    );
    res
      .writeHead(result.status, Object.fromEntries(result.headers))
      .end(await result.text());
  });
  const origin = "http://127.0.0.1:" + port;
  let cookie = "",
    liveClient = "192.0.2.1";
  const listing = {
    title: "Service business",
    summary: "Example",
    price: 410000,
  };
  async function call(path, payload, expected = 200, extra = {}) {
    if (path === "checkout") payload = { listing, ...payload };
    const res = await fetch(origin + "/api/billing/" + path, {
      method: payload ? "POST" : "GET",
      headers: {
        origin,
        cookie,
        "content-type": "application/json",
        "x-forwarded-for": live ? liveClient : "192.0.2.2",
        ...extra,
      },
      body: payload ? JSON.stringify(payload) : undefined,
    });
    const data = await res.json();
    assert.equal(res.status, expected, JSON.stringify(data));
    if (
      (path.startsWith("status") || path === "recover") &&
      res.headers.get("set-cookie")
    ) {
      assert.match(res.headers.get("set-cookie"), /HttpOnly/i);
      cookie = res.headers.get("set-cookie").split(";")[0];
    }
    return data;
  }
  async function event(type, object) {
    const payload = { type, livemode: live, data: { object } };
    const sig = stripe.webhooks.generateTestHeaderString({
      payload: JSON.stringify(payload),
      secret: config.webhook,
    });
    return call("webhook", payload, 200, { "stripe-signature": sig });
  }
  enabled = false;
  assert.equal((await call("status")).mode, "disabled");
  await call("checkout", { plan: "Annual" }, 503);
  enabled = true;
  await call("checkout", { plan: "Annual" }, 409);
  assert.equal((await call("status")).status, "none");
  await call("checkout", { plan: "Other" }, 400);
  await call("checkout", { plan: "Annual" }, 403, {
    origin: "https://example.org",
  });
  await call("checkout", { plan: "Annual", listing: null }, 400);
  const monthly = await call("checkout", { plan: "Monthly", price: 1 });
  assert.equal((await call("checkout", { plan: "Monthly" })).url, monthly.url);
  assert.equal((await call("status")).status, "open");
  await call("checkout", { plan: "Premium Annual" });
  await call("checkout", { plan: "Annual" });
  assert.equal(sessions.get("cs_0").status, "expired");
  assert.equal(sessions.get("cs_1").status, "expired");
  assert.equal(new Set(requests.map((r) => r.idempotencyKey)).size, 3);
  assert.deepEqual(
    requests.map((r) => r.args["line_items[0][price_data][unit_amount]"]),
    ["7900", "79900", "39900"],
  );
  assert.deepEqual(
    requests.map(
      (r) => r.args["line_items[0][price_data][recurring][interval]"],
    ),
    ["month", "year", "year"],
  );
  assert.equal(requests[2].args["automatic_tax[enabled]"], "false");
  assert.equal(requests[2].args["billing_address_collection"], "required");
  assert.equal(
    requests[2].args.success_url,
    origin + "/create-listing?checkout=success",
  );
  const session = sessions.get("cs_2");
  const sub = {
    id: "sub_fake",
    livemode: live,
    status: "active",
    metadata: session.metadata,
    current_period_end: 1900000000,
    customer: "cus_synthetic",
    cancel_at_period_end: false,
    items: {
      data: [
        {
          quantity: 1,
          price: {
            livemode: live,
            unit_amount: 39900,
            currency: "usd",
            recurring: { interval: "year", interval_count: 1 },
          },
        },
      ],
    },
  };
  subscriptions.set(sub.id, sub);
  Object.assign(session, {
    customer: sub.customer,
    status: "complete",
    payment_status: "unpaid",
    subscription: sub,
  });
  await call("webhook", {}, 400);
  await event("checkout.session.completed", session);
  assert.equal((await call("status")).active, false);
  session.payment_status = "paid";
  conflict = true;
  await event("checkout.session.async_payment_succeeded", session);
  assert.equal([...records.values()][0].data.status, "active");
  const status = await call("status");
  assert.equal(status.active, true);
  assert.equal(conflict, false);
  assert.equal([...records.values()][0].data.backup, "concurrent update");
  assert.deepEqual([...records.values()][0].data.listing, listing);
  assert.equal(status.listing, undefined);
  assert.equal(status.plan, "Annual");
  assert.equal(status.portal, true);
  await call("checkout", { plan: "Monthly" }, 409);
  assert.match((await call("portal", {})).url, /billing\.stripe\.com/);
  allowSwitch = true;
  await call("portal", {}, 503);
  allowSwitch = false;
  const original = cookie;
  cookie = "";
  assert.equal((await call("status?session=cs_2")).active, false);
  await call("portal", { customer: sub.customer }, 404);
  cookie = original;
  sub.status = "past_due";
  await event("invoice.payment_failed", {
    subscription: "sub_unrelated",
    subscription_details: { metadata: { market: "eu" } },
  });
  await event("customer.subscription.updated", {
    metadata: { market: "eu", owner: sub.metadata.owner },
  });
  assert.equal([...records.values()][0].data.status, "active");
  await event("invoice.payment_failed", {
    subscription: sub.id,
    subscription_details: { metadata: sub.metadata },
  });
  assert.equal((await call("status")).status, "past_due");
  sub.status = "active";
  sub.cancel_at_period_end = true;
  await event("invoice.paid", {
    subscription: sub.id,
    parent: { subscription_details: { metadata: sub.metadata } },
  });
  assert.equal((await call("status")).cancelAtPeriodEnd, true);
  await event("charge.refunded", { id: "ch_fake" });
  await event("invoice.paid", {
    subscription: sub.id,
    parent: { subscription_details: { metadata: sub.metadata } },
  });
  assert.equal((await call("status")).status, "paused");
  sub.status = "canceled";
  await event("customer.subscription.deleted", sub);
  assert.equal((await call("status")).status, "canceled");
  config.priceIds = { Monthly: "price_fixture" };
  await call("checkout", { plan: "Monthly" });
  assert.equal(requests[3].args["line_items[0][price]"], "price_fixture");
  assert.equal(
    requests[3].args["line_items[0][price_data][unit_amount]"],
    undefined,
  );
  assert.equal(requests.length, 4);
  // Simulate production semantics against the same isolated local endpoint.
  config.mode = "live";
  live = true;
  cookie = "";
  await call("status");
  await call("checkout", { plan: "Monthly" });
  assert.equal(requests[4].args["adaptive_pricing[enabled]"], "false");
  assert.equal(requests[4].args["automatic_tax[enabled]"], "true");
  const liveSession = sessions.get("cs_4");
  const liveSub = {
    ...sub,
    metadata: liveSession.metadata,
    livemode: true,
    status: "active",
    id: "sub_live_fixture",
    current_period_end: Math.floor(Date.now() / 1000) + 3600,
    items: {
      data: [
        {
          quantity: 1,
          price: {
            id: "price_fixture",
            livemode: true,
            metadata: { market: "dealovr-us" },
            unit_amount: 7900,
            currency: "usd",
            recurring: { interval: "month", interval_count: 1 },
          },
        },
      ],
    },
  };
  Object.assign(liveSession, {
    status: "complete",
    payment_status: "paid",
    customer: liveSub.customer,
    customer_details: { email: "seller-private@example.com" },
    subscription: liveSub,
  });
  const directory = new Map();
  config.directory = {
    async owners(mode, id) {
      assert.equal(mode, "live");
      return [...directory]
        .filter(([key]) => !id || id === key)
        .map(([id, owner]) => ({ id, owner }));
    },
    async link(mode, id, owner) {
      directory.set(id, owner);
    },
    async save() {
      assert.fail("Unexpected photo write");
    },
  };
  const submission = {
    confirm: true,
    listing: {
      ...listing,
      industry: "Cleaning",
      state: "",
      model: "Service",
      owner: "private",
      email: "private",
      secret: "private",
    },
  };
  assert.equal((await call("status")).status, "processing");
  await call("publish", submission, 403);
  await event("checkout.session.completed", { ...liveSession, id: "cs_other" });
  assert.equal((await call("status")).active, false);
  await event("checkout.session.completed", liveSession);
  assert.equal((await call("status")).active, true);

  assert.deepEqual(await market(config), []);
  await call("publish", { listing: submission.listing }, 400);
  const post = await call("publish", submission);
  assert.match(post.id, /^[a-f0-9]{64}$/);
  const [result] = await market(config, post.id);
  assert.equal(result.card.title, listing.title);
  assert.equal(result.card.details.model, "Service");
  assert.doesNotMatch(
    JSON.stringify(result.card),
    /private|cus_synthetic|cs_4|sub_live_fixture/,
  );
  const visitor = new NextRequest(origin + "/api/inquiries", {
    headers: { cookie },
  });
  assert.equal((await market(config, post.id, visitor))[0].owner, true);
  assert.equal(
    (await inboxListing(config, post.id, visitor)).sellerEmail,
    "seller-private@example.com",
  );
  assert.doesNotMatch(
    JSON.stringify(await market(config)),
    /seller-private|sellerEmail/,
  );
  assert.doesNotMatch(
    JSON.stringify(await call("status")),
    /seller-private|sellerEmail/,
  );
  assert.equal(result.owner, false);
  const sellerCookie = cookie;
  const replaced = await call("backup", {});
  const backup = await call("backup", {});
  liveClient = "192.0.2.3"; // Restore on a second device.
  assert.equal((await call("status")).backup, undefined);
  cookie = "";
  await call("status");
  await call("pause", {}, 403);
  await call("resume", { confirm: true, id: post.id }, 403);
  await call("recover", replaced, 403);
  redeemConflict = true;
  await call("recover", backup);
  assert.equal(redeemConflict, false);
  assert.equal(cookie, sellerCookie);
  cookie = "";
  await call("status");
  await call("recover", backup, 403);
  cookie = sellerCookie;
  await call("pause", {});
  assert.deepEqual(await market(config, post.id), []);
  await call("resume", { id: post.id }, 400);
  const resume = { confirm: true, id: post.id };
  await call("resume", { ...resume, id: "wrong" }, 409);
  liveSub.status = "past_due";
  await call("resume", resume, 403);
  liveSub.status = "active";
  assert.equal((await call("resume", resume)).id, post.id);
  assert.deepEqual((await market(config, post.id))[0].card, result.card);
  await call("resume", resume, 409);
  await call("pause", {});
  assert.equal((await call("publish", submission)).id, post.id);
  liveSub.status = "past_due";
  await event("customer.subscription.updated", liveSub);
  assert.deepEqual(await market(config), []);
  liveSub.status = "active";
  await event("customer.subscription.updated", liveSub);
  assert.equal((await market(config)).length, 1);
  liveSub.current_period_end = 1;
  await event("customer.subscription.updated", liveSub);
  assert.deepEqual(await market(config), []);
  liveSub.current_period_end = Math.floor(Date.now() / 1000) + 3600;
  await event("customer.subscription.updated", liveSub);
  await call("sold", {});
  await call("resume", resume, 409);
  assert.equal((await call("status")).publication.visibility, "sold");
  assert.deepEqual(await market(config), []);
});
