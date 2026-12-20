// Stub the authenticated identity and PostgREST transport, keep actual Next handlers and client queries.
const assert = require("node:assert/strict");
process.env.NEXT_PUBLIC_SITE_URL = "http://127.0.0.1:3478";
process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:5478";
process.env.SUPABASE_SERVICE_ROLE_KEY = "local-stub";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "local-anon";
delete process.env.RESEND_API_KEY;
const origin = process.env.NEXT_PUBLIC_SITE_URL;
const mod = require.resolve("../../src/lib/sellerServer");
const api = require(mod);
let uid = null,
  row = null,
  legacy;
require.cache[mod].exports = { ...api, owner: async () => uid };
const { GET, POST } = require("../../src/app/api/successors/route");
const fields = {
  sector: "Handwerk",
  country: "DE",
  region: "",
  lo: null,
  hi: "",
  experience: "Teamleitung",
  horizon: "Zeitlich flexibel",
  intent: "Kapital bereitstellen",
  preserve: "Standort",
  management: "Noch offen",
  email: "private@example.test",
  owner: "foreign",
};
global.fetch = async (input, opts) => {
  const url = new URL(input);
  assert.equal(url.origin, process.env.NEXT_PUBLIC_SUPABASE_URL);
  const b = opts.body ? JSON.parse(opts.body) : null;
  if (url.pathname.endsWith("/buyer_leads")) {
    legacy = b;
    return new Response(null, { status: 201 });
  }
  if (url.pathname.endsWith("/rpc/contact_box")) {
    assert.equal(b.actor, uid);
    return Response.json(
      uid === "third"
        ? []
        : [
            {
              ticket: "synthetic",
              incoming: uid === "account1",
              decision: "pending",
            },
          ],
    );
  }
  if (url.pathname.endsWith("/rpc/decide_contact")) {
    assert.equal(b.actor, uid);
    return Response.json(uid === "account1");
  }
  if (url.pathname.endsWith("/rpc/request_contact")) {
    assert.equal(b.who, uid);
    return Response.json(true);
  }
  if (url.pathname.endsWith("/rpc/find_successors")) {
    if (row?.state !== "published") return Response.json([]);
    const { owner, revision, state, consent_at, ...pub } = row;
    return Response.json([pub]);
  }
  assert(url.pathname.endsWith("/successors"));
  if (opts.method === "POST") {
    assert(!b.email);
    assert.equal(b.owner, uid);
    assert.equal(b.state, "draft");
    row = { ...b, id: "test-id" };
  } else {
    assert.equal(url.searchParams.get("owner"), "eq." + uid);
    if (opts.method !== "GET") assert(url.searchParams.has("revision"));
    if (
      row.owner !== uid ||
      (url.searchParams.has("revision") &&
        url.searchParams.get("revision") !== "eq." + row.revision)
    )
      return opts.method === "GET"
        ? Response.json([])
        : Response.json({ message: "conflict" }, { status: 406 });
    if (opts.method === "PATCH") Object.assign(row, b);
    if (opts.method === "DELETE") {
      row = null;
      return Response.json({ id: "test-id" });
    }
  }
  const result = Object.fromEntries(
    url.searchParams
      .get("select")
      .split(",")
      .map((key) => [key, row[key]]),
  );
  return Response.json(opts.method === "GET" ? [result] : result);
};
function req(data) {
  return new Request(origin + "/api/successors", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(data),
  });
}
const call = (action, args = {}) => POST(req({ action, ...args }));
async function visible(n) {
  const res = await call("search", { filter: {}, page: 0 });
  assert.match(res.headers.get("cache-control"), /no-store/);
  const body = await res.json();
  assert.equal(body.items.length, n);
  assert.doesNotMatch(
    JSON.stringify(body),
    /private@|email|owner|phone|revision|consent_at/,
  );
}
(async () => {
  assert.equal((await GET()).status, 401);
  assert.equal((await call("inbox", { page: 0 })).status, 401);
  uid = "third";
  const spoof = {
    ticket: "synthetic",
    page: 0,
    actor: "account1",
    who: "account1",
  };
  const box = await call("inbox", spoof);
  assert.match(box.headers.get("cache-control"), /no-store/);
  assert.deepEqual((await box.json()).items, []);
  assert.equal((await call("accepted", spoof)).status, 409);
  uid = "account1";
  assert.equal((await call("declined", spoof)).status, 200);
  uid = "account2";
  assert.equal(
    (await call("contact", { id: "test-id", consent: true })).status,
    400,
  );
  assert.equal(
    (
      await call("contact", {
        id: "test-id",
        consent: true,
        inboxConsent: true,
      })
    ).status,
    200,
  );
  uid = null;
  assert.equal((await call("save", { fields })).status, 401);
  uid = "account1";
  assert.equal((await call("save", { fields })).status, 200);
  assert.equal(row.lo, null);
  assert.equal(row.hi, null);
  const revision = row.revision;
  await visible(0);
  assert.equal((await call("publish", { revision })).status, 400);
  uid = "account2";
  assert.equal((await (await GET()).json()).profile, null);
  for (const action of ["save", "publish", "hide", "revoke"])
    assert.equal(
      (await call(action, { fields, revision, consent: true })).status,
      409,
    );
  uid = "account1";
  assert.equal(
    (await call("publish", { revision, consent: true })).status,
    200,
  );
  uid = null;
  await visible(1);
  uid = "account1";
  assert.equal((await call("hide", { revision: row.revision })).status, 200);
  await visible(0);
  assert.equal(
    (await call("publish", { revision, consent: true })).status,
    409,
  );
  assert.equal(
    (await call("save", { fields, revision: row.revision })).status,
    200,
  );
  assert.equal((await call("revoke", { revision: row.revision })).status, 200);
  assert.equal(row, null);
  const lead = require("../../src/app/api/buyer-lead/route");
  for (const [a, b] of [
    [null, ""],
    [0, 250000],
    [5000000, 0],
  ]) {
    await lead.POST(
      req({ email: "fiction@example.test", budgetMin: a, budgetMax: b }),
    );
    assert.equal(legacy.budget_min, a || null);
    assert.equal(legacy.budget_max, b || null);
  }
  console.log(
    "PASS handlers: no-store, guest, other account, stale/revoke, projection, legacy budget",
  );
})();
