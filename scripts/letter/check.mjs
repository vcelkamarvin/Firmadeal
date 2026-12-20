import assert from "node:assert/strict";
import { lab, edition, generic } from "./model.mjs";
let t = Date.UTC(2026, 0, 1);
const advance = (d) => (t += d * 86400000);
const make = () => lab(() => t);
const f = {
  sector: "Handwerk",
  region: "Bayern",
  band: "250.000 bis 500.000 €",
};
const l = make();
assert.equal(l.outbound, false);
assert.equal(l.subscribe("buyer", f), generic);
const first = l.preview("buyer");
l.subscribe("buyer", f);
assert.deepEqual(l.preview("buyer"), first);
assert(!l.action("confirm", "seller", first.confirm));
advance(1);
assert(!l.action("confirm", "buyer", first.confirm));
function confirm(m, p) {
  m.subscribe(p, f);
  const token = m.preview(p).confirm;
  assert(m.action("confirm", p, token));
  assert(!m.action("confirm", p, token));
}
confirm(l, "buyer");
confirm(l, "seller");
assert(!l.action("confirm", "buyer", first.confirm));
assert(!l.action("preferences", "buyer", l.preview("seller").manage, f));
const j = l.queue("buyer", "1");
advance(0.5);
const good = () => ({
  ...f,
  kind: "listing",
  state: "published",
  country: "DE",
  publicVisible: true,
  approved: true,
  newsletterConsent: true,
  withdrawn: false,
  paid: true,
  test: false,
  until: t + 1000,
  at: t,
  lo: 500000,
  hi: 900000,
  privateText: "SECRET",
});
assert(!l.dispatch(j, () => []));
for (const bad of [
  { country: "AT" },
  { region: "Hessen" },
  { kind: "request" },
  { publicVisible: false },
  { state: "draft" },
  { approved: false },
  { withdrawn: true },
  { lo: 500001 },
  { lo: null },
  { test: true },
  { newsletterConsent: false },
  { until: t },
  { paid: false },
]) {
  assert(!l.dispatch(j, () => [{ ...good(), ...bad }]));
}
const sent = l.dispatch(j, () => [good()]);
assert(sent && !sent.html.includes("SECRET") && !sent.plain.includes("500000"));
assert(!l.dispatch(j, () => [good()]));
assert(!l.dispatch(l.queue("buyer", "2"), () => [good()]));
assert(!l.dispatch(l.queue("seller", "2"), () => [good()]));
const tip = l.dispatch(
  l.queue("seller", "2"),
  () => [good(), { ...good(), kind: "request", withdrawn: true }],
  true,
);
assert(tip && !tip.plain.includes("Kaufgesuch"));
advance(7);
assert(!l.dispatch(l.queue("seller", "3"), () => [], true));
const waiting = l.queue("buyer", "2");
assert(l.action("revoke", "buyer", l.preview("buyer").unsubscribe));
assert(!l.dispatch(waiting, () => [good()]));
confirm(l, "buyer");
advance(0.5);
assert(!l.dispatch(waiting, () => [good()]));
advance(7);
assert(
  l
    .dispatch(
      l.queue("seller", "3"),
      () => [{ ...good(), kind: "request" }],
      true,
    )
    .html.includes("Kaufgesuch"),
);
for (const reason of ["bounce", "complaint"]) {
  const m = make();
  confirm(m, "buyer");
  const q = m.queue("buyer", "4");
  advance(0.5);
  m.suppress(reason);
  assert(!m.dispatch(q, () => [good()]));
}
const limited = make();
for (let i = 0; i < 8; i++) assert.equal(limited.subscribe("unknown"), generic);
limited.subscribe("buyer", f);
assert(!limited.preview("buyer"));
for (const p of ["buyer", "seller"]) {
  const e = edition(p);
  assert(
    e.html.includes(e.subject) &&
      e.plain.includes(e.subject) &&
      !e.html.includes("<img") &&
      !e.plain.includes("87 €"),
  );
}
console.log(
  "PASS local-only, separate DOI, expiry, replay, rate limit, purpose, overlap, consent, omission, suppression, retries, cadence, two formats",
);
