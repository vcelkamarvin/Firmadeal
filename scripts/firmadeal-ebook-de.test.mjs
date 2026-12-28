import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { PGlite } from "@electric-sql/pglite";
import Stripe from "stripe";
import {
  config,
  handleBook,
  state,
  nonce,
  offer,
} from "../src/lib/firmadeal-ebook.ts";
const temp = mkdtempSync(tmpdir() + "/ebook-");
const sql = new PGlite();
const env = {
  EBOOK_DE_MODE: "sandbox",
  EBOOK_DE_PK: "pk_test_example",
  EBOOK_DE_ORIGIN: "https://test.invalid",
  EBOOK_DE_SK: "sk_test_onlyMock",
  EBOOK_DE_ENDPOINT: "whsec_mock",
  EBOOK_DE_PRICE: "price_test",
  EBOOK_DE_DB: "https://test.supabase.co",
  EBOOK_DE_SERVICE: "test",
  EBOOK_DE_ACCESS_PASSWORD: "mock-password-for-isolated-tests",
};
const c = config(env),
  sdk = new Stripe(c.sk);
const authorization =
  "Basic " + Buffer.from("sandbox:" + c.password).toString("base64");
const edition = "fd-de-kompakt-2027-48";
const params = {
  id: c.price,
  active: true,
  livemode: false,
  type: "one_time",
  currency: "eur",
  unit_amount: 3800,
  tax_behavior: "inclusive",
  metadata: { edition },
  product: { active: true, livemode: false, tax_code: "txcd_10302000" },
};
const tax = {
  livemode: false,
  currency: "eur",
  amount_total: 3800,
  tax_amount_inclusive: 249,
  tax_amount_exclusive: 0,
  tax_breakdown: [
    {
      taxability_reason: "reduced_rated",
      amount: 249,
      inclusive: true,
      tax_rate_details: {
        country: "DE",
        tax_type: "vat",
        percentage_decimal: "7.0",
      },
    },
  ],
};
const settings = {
  livemode: false,
  status: "active",
  head_office: { address: { country: "DE" } },
};
before(async () => {
  execFileSync(process.execPath, [
    "docs/ebook-de/test-file.mjs",
    temp + "/test.pdf",
  ]);
  await sql.exec(
    "create role anon; create role authenticated; create role service_role;",
  );
  await sql.exec(readFileSync("docs/ebook-de/test-only.sql", "utf8"));
});
after(async () => {
  await sql.close();
  rmSync(temp, { recursive: true });
});
const tally = async (stage) =>
  Number(
    (
      await sql.query(
        "select coalesce(sum(total),0) as n from fd_book.counts where stage=$1",
        [stage],
      )
    ).rows[0].n,
  );
async function setup() {
  const token = nonce();
  let args;
  const refunds = new Set();
  const charge = {
    livemode: false,
    paid: true,
    captured: true,
    currency: "eur",
    amount_captured: 3800,
    amount_refunded: 0,
    refunded: false,
    disputed: false,
  };
  const io = {
    file: async () => readFileSync(temp + "/test.pdf"),
    call: async (action, data) =>
      (
        await sql.query("select public.fd_book_test($1,$2::jsonb) as res", [
          action,
          JSON.stringify(data),
        ])
      ).rows[0].res,
    stripe: {
      webhooks: sdk.webhooks,
      prices: { retrieve: async () => params },
      tax: {
        settings: { retrieve: async () => settings },
        calculations: { create: async () => tax },
      },
      checkout: {
        sessions: {
          create: async (a, opts) => {
            args = a;
            assert.equal(opts.idempotencyKey, "fd-de-" + a.client_reference_id);
            return {
              id: "cs_test_" + a.client_reference_id,
              status: "open",
              ui_mode: "embedded",
              client_secret: "mock_secret",
              currency: "eur",
              amount_total: 3800,
              automatic_tax: { enabled: true },
              livemode: false,
            };
          },
        },
      },
      paymentIntents: {
        retrieve: async (id) => ({
          id,
          livemode: false,
          status: "succeeded",
          latest_charge: charge,
          metadata: args.metadata,
        }),
      },
      refunds: {
        create: async ({ payment_intent }, opts) => {
          assert.equal(payment_intent, "pi_" + args.client_reference_id);
          assert.equal(
            opts.idempotencyKey,
            "fd-de-ineligible-" + payment_intent,
          );
          refunds.add(opts.idempotencyKey);
          return { livemode: false, status: "succeeded" };
        },
      },
    },
  };
  const post = (action, body, headers = {}, configOverride = c) =>
    handleBook(
      action,
      new Request(c.origin + "/api/ebook/" + action, {
        method: "POST",
        headers: { origin: c.origin, authorization, ...headers },
        body,
      }),
      configOverride,
      io,
    );
  const start = () => post("checkout", new URLSearchParams({ nonce: token }));
  const res = await start();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("location"), null);
  assert.deepEqual(await res.json(), {
    clientSecret: "mock_secret",
    id: args.client_reference_id,
    pk: env.EBOOK_DE_PK,
  });
  assert.match(res.headers.get("set-cookie"), /Secure; HttpOnly; SameSite=Lax/);
  const cookie = res.headers.get("set-cookie").split(";")[0];
  const id = args.client_reference_id;
  const pi = "pi_" + id;
  const session = {
    id: "cs_test_" + id,
    metadata: args.metadata,
    client_reference_id: id,
    mode: "payment",
    currency: "eur",
    amount_total: 3800,
    payment_status: "paid",
    status: "complete",
    payment_intent: pi,
    livemode: false,
    automatic_tax: { enabled: true, status: "complete" },
    total_details: { amount_tax: 249 },
    customer_details: { address: { country: "DE" } },
  };
  const event = async (
    type = "checkout.session.completed",
    obj = {},
    eid = "evt_" + nonce(),
    live = false,
    secret = c.secret,
  ) => {
    const payload = JSON.stringify({
      id: eid,
      type,
      livemode: live,
      data: { object: { ...session, ...obj } },
    });
    const signature = sdk.webhooks.generateTestHeaderString({
      payload,
      secret,
    });
    return (
      await post("webhook", payload, {
        "stripe-signature": signature,
        authorization: "",
        origin: "",
      })
    ).status;
  };
  return {
    id,
    io,
    args,
    start,
    post,
    event,
    token,
    pi,
    charge,
    refunds,
    page: async (auth = cookie) =>
      (
        await (
          await post("status", new URLSearchParams({ id }), { cookie: auth })
        ).json()
      ).status,
    read: () => state(io, id, token),
    download: (auth = cookie) =>
      post("download", new URLSearchParams({ id }), { cookie: auth }),
  };
}
test("missing configuration, non-test credentials, production and listing database are locked", async () => {
  for (const bad of [
    { EBOOK_DE_MODE: "" },
    { EBOOK_DE_ACCESS_PASSWORD: "" },
    { EBOOK_DE_SK: "invalid_non_test_value" },
    { VERCEL_ENV: "production" },
    { NEXT_PUBLIC_SUPABASE_URL: c.url },
    { EBOOK_DE_ORIGIN: "https://www.firmadeal.de" },
    { EBOOK_DE_ORIGIN: "https://firmadeal.de." },
  ])
    assert.equal(config({ ...env, ...bad }), null);
  assert.equal(
    (await handleBook("checkout", new Request(c.origin), null)).status,
    503,
  );
});
test("server EUR one-off price, VAT, CSRF, no client override, retry is idempotent", async () => {
  const n = await tally("checkout");
  const a = await setup();
  assert.deepEqual(a.args.line_items, [{ price: c.price, quantity: 1 }]);
  assert.deepEqual(a.args.automatic_tax, { enabled: true });
  assert.deepEqual(a.args.adaptive_pricing, { enabled: false });
  assert.deepEqual(a.args.payment_method_types, ["card"]);
  assert.equal(a.args.success_url, undefined);
  assert.equal(a.args.ui_mode, "embedded");
  assert.equal(a.args.redirect_on_completion, "never");
  assert.equal(a.args.mode, "payment");
  assert.equal((await a.start()).status, 200);
  assert.equal(await tally("checkout"), n + 1);
  assert.equal(
    (
      await a.post(
        "checkout",
        new URLSearchParams({ nonce: a.token, amount: "1" }),
      )
    ).status,
    400,
  );
  assert.equal(
    (await a.post("checkout", null, { origin: "https://malicious.invalid" }))
      .status,
    403,
  );
  for (const p of [
    { currency: "usd" },
    { unit_amount: 8700 },
    { type: "recurring" },
    { metadata: { edition: "listing" } },
    { livemode: true },
    { tax_behavior: "exclusive" },
  ]) {
    a.io.stripe.prices.retrieve = async () => ({ ...params, ...p });
    await assert.rejects(offer(c, a.io));
  }
  a.io.stripe.prices.retrieve = async () => params;
  a.io.stripe.tax.settings.retrieve = async () => ({
    ...settings,
    head_office: { address: { country: "AT" } },
  });
  await assert.rejects(offer(c, a.io));
  a.io.stripe.tax.settings.retrieve = async () => settings;
  a.io.stripe.tax.calculations.create = async () => ({
    ...tax,
    tax_breakdown: [
      { ...tax.tax_breakdown[0], taxability_reason: "not_collecting" },
    ],
  });
  await assert.rejects(offer(c, a.io));
});
test("sandbox auth, exact configured origin and draining scope", async () => {
  const a = await setup();
  assert.equal(
    (await a.post("checkout", "", { authorization: "" })).status,
    401,
  );
  assert.equal(
    (
      await handleBook(
        "status",
        new Request("https://another.invalid"),
        c,
        a.io,
      )
    ).status,
    503,
  );
  assert.equal(
    (
      await a.post(
        "checkout",
        "",
        {},
        config({ ...env, EBOOK_DE_MODE: "drain" }),
      )
    ).status,
    503,
  );
  assert.equal(await a.page(""), "missing");
  assert.equal(await a.page(), "pending");
  await a.event();
  assert.equal(await a.page(), "paid");
});
test("signed success, duplicates, concurrent one-time private delivery", async () => {
  const a = await setup(),
    n = await tally("purchase");
  assert.equal((await a.download()).status, 410);
  const id = "evt_" + nonce();
  for (const eid of [id, id, "evt_" + nonce()])
    assert.equal(await a.event(undefined, {}, eid), 204);
  assert.equal(await tally("purchase"), n + 1);
  assert.equal(await a.read(), "paid");
  assert.equal((await a.download("")).status, 410);
  const result = await Promise.all([a.download(), a.download()]);
  assert.deepEqual(result.map((x) => x.status).sort(), [200, 410]);
  const ok = result.find((x) => x.status === 200);
  assert.match(ok.headers.get("cache-control"), /no-store/);
  assert.deepEqual(
    Buffer.from(await ok.arrayBuffer()),
    readFileSync(temp + "/test.pdf"),
  );
  await a.event();
  assert.equal(await a.read(), "used");
});
test("decline and retry on same session, late failure cannot undo payment", async () => {
  const a = await setup();
  const fail = () =>
    a.event("payment_intent.payment_failed", {
      id: a.pi,
      last_payment_error: { code: "card_declined" },
    });
  assert.equal(await fail(), 204);
  assert.equal(await a.read(), "failed");
  assert.equal((await a.download()).status, 410);
  await a.event();
  await fail();
  assert.equal(await a.read(), "paid");
});
test("session expiration, unpaid, asynchronous rejection, foreign billing", async () => {
  for (const t of [
    "checkout.session.expired",
    "checkout.session.async_payment_failed",
  ]) {
    const a = await setup();
    await a.event(undefined, { payment_status: "unpaid" });
    assert.equal(await a.read(), "pending");
    await a.event(t);
    assert.equal(await a.read(), "failed");
  }
  for (const mismatch of [
    { customer_details: { address: { country: "AT" } } },
    { total_details: { amount_tax: 0 } },
    { amount_total: 1 },
  ]) {
    const b = await setup();
    const eventId = "evt_" + nonce();
    assert.equal(await b.event(undefined, mismatch, eventId), 204);
    assert.equal(await b.event(undefined, mismatch, eventId), 204);
    assert.equal(await b.read(), "revoked");
    assert.equal((await b.download()).status, 410);
    assert.equal(b.refunds.size, 1);
  }
});
test("invalid signature, live event, amount/session/currency mismatch and unrelated listing", async () => {
  const a = await setup();
  assert.equal(
    await a.event(undefined, {}, undefined, false, "whsec_wrong"),
    400,
  );
  assert.equal(await a.event(undefined, {}, undefined, true), 400);
  assert.equal(await a.event(undefined, { id: "cs_test_wrong" }), 503);
  assert.equal(await a.event(undefined, { currency: "usd" }), 400);
  assert.equal(
    await a.event(undefined, { metadata: { listing_id: "x" } }),
    204,
  );
  assert.equal(await a.read(), "pending");
});
test("refund at Stripe before webhook delivery also stops a download", async () => {
  const a = await setup();
  assert.equal(await a.event(), 204);
  a.charge.amount_refunded = 1;
  assert.equal((await a.download()).status, 410);
  assert.equal(await a.read(), "paid");
  assert.equal(await a.event("charge.refunded", { amount_refunded: 1 }), 204);
  assert.equal(await a.read(), "revoked");
});
test("full/partial refunds, refund before success, dispute and late completion", async () => {
  for (const [type, amount, first] of [
    ["charge.refunded", 3800, false],
    ["charge.refunded", 1, false],
    ["charge.refunded", 3800, true],
    ["charge.dispute.created", 3800, false],
  ]) {
    const a = await setup();
    if (!first) await a.event();
    assert.equal(await a.event(type, { amount_refunded: amount }), 204);
    await a.event();
    assert.equal(await a.read(), "revoked");
    assert.equal((await a.download()).status, 410);
  }
});
test("expired link remains expired on repeat, wrong file never delivered", async () => {
  const a = await setup();
  await a.event();
  a.io.file = async () => Buffer.from("forbidden");
  assert.equal((await a.download()).status, 503);
  assert.equal(await a.read(), "paid");
  await sql.query(
    "update fd_book.orders set deadline=now()-interval '1 second' where id=$1",
    [a.id],
  );
  await a.event();
  assert.equal(await a.read(), "expired");
  assert.equal((await a.download()).status, 410);
});
test("only empty metric requests, counts only, anon cannot execute payment RPC", async () => {
  const a = await setup();
  for (const stage of ["visit", "sample"]) {
    const n = await tally(stage);
    assert.equal((await a.post(stage, "personal")).status, 400);
    assert.equal((await a.post(stage)).status, 204);
    assert.equal(await tally(stage), n + 1);
  }
  assert.equal((await a.post("purchase")).status, 404);
  assert.deepEqual(
    (await sql.query("select * from fd_book.counts limit 1")).fields.map(
      (f) => f.name,
    ),
    ["day", "stage", "total"],
  );
  await sql.exec("set role anon");
  try {
    await assert.rejects(
      sql.query("select public.fd_book_test('pay','{}')"),
      /permission denied/,
    );
  } finally {
    await sql.exec("reset role");
  }
});
