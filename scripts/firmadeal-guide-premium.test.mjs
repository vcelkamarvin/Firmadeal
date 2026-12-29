import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { calculate, getTool, handlePremium, validateValues, workbook } from "../src/components/guide-premium/server.ts";
import { guides, session } from "../src/lib/guide-checkout.ts";

const markets = ["de", "us", "buyer-de", "buyer-us"];
const near = (a, b, delta = 0.00001) => assert.ok(Math.abs(a - b) <= delta, a + " != " + b);
const defaults = m => Object.fromEntries(getTool(m).fields.map(f => [f.id, f.value]));

test("both seller scenarios: nominal price, deferred cash and gross cash gap", () => {
  assert.deepEqual(calculate("de", defaults("de")), {
    cashA: 350000, deferredA: 150000, cashB: 400000, deferredB: 60000, difference: -50000,
  });
  assert.deepEqual(calculate("us", defaults("us")), {
    cashA: 420000, deferredA: 60000, cashB: 350000, deferredB: 160000, difference: 70000,
  });
  for (const market of ["de", "us"]) {
    assert.equal(calculate(market, { priceA: 0, deferredA: 0, priceB: 100, deferredB: 100 }).difference, 0);
    assert.throws(() => calculate(market, { priceA: 5, deferredA: 10, priceB: 100, deferredB: 0 }));
    assert.throws(() => calculate(market, { ...defaults(market), deferredB: -1 }));
    assert.throws(() => calculate(market, { ...defaults(market), priceB: Infinity }));
  }
});

test("buyer fixed installment and remaining balance independently checked in both markets", () => {
  for (const market of ["buyer-de", "buyer-us"]) {
    const v = defaults(market);
    const principal = v.price - v.equity, r = v.annualRate / 1200;
    const monthly = principal * r / (1 - (1 + r) ** -v.term);
    const balance = principal * (1 + r) ** v.elapsed - monthly * ((1 + r) ** v.elapsed - 1) / r;
    const o = calculate(market, v);
    near(o.financed, principal);
    near(o.payment, monthly);
    near(o.balance, balance);
    near(o.remaining, v.available - monthly);
    near(o.interest, monthly * v.term - principal);
  }
  near(calculate("buyer-us", defaults("buyer-us")).payment * 12, 83730.94, 1);
});

test("buyer boundaries: zero loan/rate, near-zero rate, month 0/final, one month, shortfall and invalid inputs", () => {
  for (const market of ["buyer-de", "buyer-us"]) {
    const v = { price: 1200, equity: 0, annualRate: 0, term: 12, elapsed: 3, available: 75 };
    assert.deepEqual(calculate(market, v), { financed: 1200, payment: 100, balance: 900, remaining: -25, interest: 0 });
    assert.equal(calculate(market, { ...v, elapsed: 0 }).balance, 1200);
    assert.equal(calculate(market, { ...v, elapsed: 12 }).balance, 0);
    assert.equal(calculate(market, { ...v, equity: 1200, annualRate: 12 }).payment, 0);
    assert.equal(calculate(market, { ...v, equity: 1200, annualRate: 12 }).balance, 0);
    near(calculate(market, { ...v, annualRate: 12, term: 1, elapsed: 1 }).payment, 1212);
    near(calculate(market, { ...v, annualRate: 1e-12 }).payment, 100);
    assert.ok(Number.isFinite(calculate(market, { ...v, annualRate: 100, term: 360 }).payment));
    for (const patch of [
      { term: 0 }, { term: 361 }, { term: 1.5 }, { elapsed: 13 }, { elapsed: -1 },
      { equity: 1201 }, { annualRate: -1 }, { annualRate: 101 }, { price: NaN }, { price: "1200" },
      { price: 1000000001 }, { unexpected: 0 },
    ]) assert.throws(() => validateValues(market, { ...v, ...patch }));
  }
});

function unzipStored(data) {
  const b = Buffer.from(data), files = {};
  let offset = 0;
  while (b.readUInt32LE(offset) === 0x04034b50) {
    const size = b.readUInt32LE(offset + 18);
    const n = b.readUInt16LE(offset + 26), extra = b.readUInt16LE(offset + 28);
    const name = b.toString("utf8", offset + 30, offset + 30 + n);
    const start = offset + 30 + n + extra;
    files[name] = b.toString("utf8", start, start + size);
    offset = start + size;
  }
  assert.equal(b.readUInt32LE(offset), 0x02014b50);
  return files;
}
test("all four localized XLSX models have editable numbers, live formulas, cached results and correct role", () => {
  for (const market of markets) {
    const tool = getTool(market);
    const files = unzipStored(workbook(market, defaults(market)));
    const sheet = files["xl/worksheets/sheet1.xml"];
    assert.ok(files["[Content_Types].xml"]);
    assert.ok(files["xl/workbook.xml"].includes('calcMode="auto"'));
    assert.ok(sheet.includes(tool.title));
    assert.ok(tool.checklist.length >= 8);
    assert.ok(sheet.includes('<c r="B4" s="1"><v>' + tool.fields[0].value + '</v></c>'));
    assert.match(sheet, /<f>IFERROR\(IF\(AND\(/);
    assert.equal((sheet.match(/<f>/g) ?? []).length, 6);
    for (const [i, out] of tool.outputs.entries()) {
      assert.match(sheet, new RegExp('<c r="B' + (i + 13) + '" s="2"><f>[^<]+</f><v>' + String(out.value).replace(/[.]/g, "\\.") + '</v></c>'));
    }
    if (market.startsWith("buyer-")) {
      assert.match(sheet, /PMT\(/);
      assert.match(sheet, /PV\(/);
      assert.match(sheet, /B9-B14/);
    } else {
      assert.match(sheet, /B4-B5/);
      assert.match(sheet, /B13-B15/);
    }
    assert.equal(tool.currency, market.endsWith("us") ? "USD" : "EUR");
  }
});

const nonce = "1".repeat(64);
// Fabricated, non-usable sandbox key used only inside the mock. No external Stripe calls.
const fakeKey = "sk_test_mockOnlyNotARealCredential";
const fakePublic = "pk_test_mockOnlyNotARealCredential";
const hmac = v => createHmac("sha256", fakeKey).update(v).digest("hex");
const idFor = market => "cs_test_MockSession" + market.replace("-", "") + "0000";
const receiptFor = market => idFor(market) + "." + hmac(hmac("guide48:" + market + ":" + nonce) + ":" + idFor(market));
const goodCharge = { paid: true, refunded: false, amount_refunded: 0, disputed: false };
const paidSession = market => ({
  id: idFor(market), mode: "payment", ui_mode: "embedded_page", livemode: false,
  currency: guides[market].currency, amount_total: guides[market].amount,
  status: "complete", payment_status: "paid", metadata: { guide: "guide48-" + market },
  payment_intent: { status: "succeeded", latest_charge: { ...goodCharge } },
});
const post = (body, options = {}) => new Request("https://www.firmadeal.de/api/guide-premium", {
  method: "POST",
  headers: { origin: "https://www.firmadeal.de", "content-type": "application/json" },
  body: JSON.stringify(body),
  ...options,
});

test("isolated endpoint: real existing receipt verification with mocked Stripe read, 4 entitlements, role denial and refund revocation", async t => {
  const secretBefore = process.env.FD_BOOK_TEST_SECRET, publicBefore = process.env.FD_BOOK_TEST_PUBLIC;
  process.env.FD_BOOK_TEST_SECRET = fakeKey;
  process.env.FD_BOOK_TEST_PUBLIC = fakePublic;
  t.after(() => {
    if (secretBefore === undefined) delete process.env.FD_BOOK_TEST_SECRET;
    else process.env.FD_BOOK_TEST_SECRET = secretBefore;
    if (publicBefore === undefined) delete process.env.FD_BOOK_TEST_PUBLIC;
    else process.env.FD_BOOK_TEST_PUBLIC = publicBefore;
  });
  let current, calls = 0, outage = false;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    calls++;
    assert.equal(opts.method, undefined); // READING ONLY: no payment creation or real payment.
    assert.equal(url, "https://api.stripe.com/v1/checkout/sessions/" + current.id + "?expand%5B%5D=payment_intent.latest_charge");
    assert.equal(opts.cache, "no-store");
    if (outage) return new Response(null, { status: 500 });
    return Response.json(current);
  });

  for (const market of markets) {
    current = paidSession(market);
    const credentials = { market, nonce, receipt: receiptFor(market) };
    const call = (action, values = defaults(market), overrides = {}) =>
      handlePremium(post({ ...credentials, action, values, ...overrides }), session);

    let r = await call("open");
    assert.equal(r.status, 200);
    assert.match(r.headers.get("cache-control"), /private, no-store/);
    assert.equal((await r.json()).currency, market.endsWith("us") ? "USD" : "EUR");
    r = await call("calculate");
    assert.equal(r.status, 200);
    assert.deepEqual((await r.json()).outputs, getTool(market).outputs);
    r = await call("model");
    assert.equal(r.status, 200);
    assert.match(r.headers.get("content-disposition"), /\.xlsx"/);
    assert.ok(unzipStored(await r.arrayBuffer())["xl/worksheets/sheet1.xml"]);
    assert.equal((await call("check")).status, 200);
    assert.equal((await call("calculate", {})).status, 422);
    assert.equal((await call("model", {})).status, 422);

    const otherRole = market.startsWith("buyer-") ? market.slice(6) : "buyer-" + market;
    const otherLocale = market.endsWith("us") ? market.slice(0, -2) + "de" : market.slice(0, -2) + "us";
    const before = calls;
    for (const action of ["open", "check", "calculate", "model"]) {
      assert.equal((await call(action, defaults(market), { market: otherRole })).status, 403);
      assert.equal((await call(action, defaults(market), { market: otherLocale })).status, 403);
      assert.equal((await call(action, defaults(market), { receipt: "" })).status, 403);
      assert.equal((await call(action, defaults(market), { nonce: "2".repeat(64) })).status, 403);
      assert.equal((await call(action, defaults(market), { receipt: idFor(market) + "." + "a".repeat(64) })).status, 403);
    }
    assert.equal(calls, before);  // Rejected before contacting Stripe.

    for (const patch of [
      { payment_status: "unpaid" }, { status: "expired" }, { livemode: true },
      { amount_total: 1 }, { metadata: { guide: "guide48-" + otherRole } },
      { payment_intent: { status: "requires_payment_method", latest_charge: goodCharge } },
      { payment_intent: { status: "succeeded", latest_charge: { ...goodCharge, paid: false } } },
      { payment_intent: { status: "succeeded", latest_charge: { ...goodCharge, refunded: true, amount_refunded: guides[market].amount } } },
      { payment_intent: { status: "succeeded", latest_charge: { ...goodCharge, amount_refunded: 1 } } },
      { payment_intent: { status: "succeeded", latest_charge: { ...goodCharge, disputed: true } } },
    ]) {
      current = { ...paidSession(market), ...patch };
      for (const action of ["open", "check", "calculate", "model"]) {
        r = await call(action);
        assert.equal(r.status, 403, market + " " + action + " " + JSON.stringify(patch));
        assert.deepEqual(await r.json(), {});
      }
    }
    current = paidSession(market);
    outage = true;
    assert.equal((await call("model")).status, 403);
    outage = false;
  }
  const credentials = { market: "de", nonce, receipt: receiptFor("de"), action: "open" };
  const neverVerify = () => { throw Error("Must not verify"); };
  for (const req of [
    new Request("https://www.firmadeal.de/api/guide-premium"),
    post(credentials, { headers: { origin: "https://other.invalid", "content-type": "application/json" } }),
    post(credentials, { headers: { origin: "https://www.firmadeal.de", "content-type": "text/plain" } }),
    post({ ...credentials, huge: "x".repeat(5000) }),
  ]) assert.ok([400, 403].includes((await handlePremium(req, neverVerify)).status));
});
