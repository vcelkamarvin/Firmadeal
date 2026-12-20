const { init, uid, other, sql } = require("../seller/db.cjs");
const { budget, normalize, range } = require("../../src/lib/successors");
const assert = require("node:assert/strict");
const d = {
  sector: "Handwerk",
  country: "DE",
  region: "",
  lo: "250000",
  hi: "500000",
  experience: "Teamleitung",
  horizon: "Zeitlich flexibel",
  intent: "Kapital bereitstellen",
  preserve: "Standort",
  management: "Noch offen",
};
assert.equal(budget(null), null);
assert.equal(budget(""), null);
assert.equal(range(normalize({ ...d, lo: null, hi: "" })), "Auf Anfrage");
assert.throws(() => normalize({ ...d, region: "Wien" }));
assert.throws(() => normalize({ ...d, lo: "550000" }));
assert.throws(() => normalize({ ...d, experience: "private@example.test" }));
assert(!("email" in normalize({ ...d, email: "private@example.test" })));
(async () => {
  const db = await init();
  await db.exec(sql("003_successors"));
  const q = async (s, a) => (await db.query(s, a)).rows;
  const find = (
    country = "DE",
    region = "Bayern",
    lo = 400000,
    hi = 600000,
    unknown = false,
    page = 0,
  ) =>
    q("select * from find_successors('Handwerk',$1,$2,$3,$4,$5,$6)", [
      country,
      region,
      lo,
      hi,
      unknown,
      page,
    ]);
  await db.exec("set role service_role");
  const [row] = await q(
    "insert into successors(owner,sector,country,region,lo,hi,experience,horizon,intent,preserve,management) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning *",
    [uid, ...Object.values(d)],
  );
  const contact = async (u) =>
    (await q("select request_contact($1,$2) ok", [u, row.id]))[0].ok;
  assert.equal((await find()).length, 0);
  assert.equal(await contact(other), false);
  await assert.rejects(
    q("update successors set state='published'"),
    /check constraint/,
  );
  await db.exec("update successors set state='published',consent_at=now()");
  const pub = await find();
  assert.equal(pub.length, 1);
  assert.equal(pub[0].management, "Noch offen");
  assert.doesNotMatch(
    JSON.stringify(pub),
    /owner|revision|email|phone|aaaa0000|consent_at/,
  );
  assert.equal((await find("AT", "Wien")).length, 0);
  assert.equal((await find("DE", "Berlin", 500000, 600000)).length, 1);
  assert.equal((await find("DE", "Bayern", 500001, 600000)).length, 0);
  await db.exec("update successors set lo=null,hi=null");
  assert.equal((await find()).length, 0);
  assert.equal((await find("DE", "Bayern", 1, 1000, true)).length, 1);
  assert.equal((await find("DE", "Bayern", null, null)).length, 1);
  assert.equal((await find("DE", "Bayern", null, null, true, 1)).length, 0);
  assert.equal(await contact(uid), false);
  assert(await contact(other));
  assert(await contact(other));
  assert.equal((await q("select * from contact_intents")).length, 1);
  for (const role of ["anon", "authenticated"]) {
    await db.exec("set role " + role + ";set mock.uid='" + other + "'");
    await assert.rejects(q("select * from successors"), /permission denied/);
    await assert.rejects(
      q("select * from contact_intents"),
      /permission denied/,
    );
    await assert.rejects(find(), /permission denied/);
    await assert.rejects(
      q("update successors set state='hidden'"),
      /permission denied/,
    );
  }
  await db.exec(
    "set role service_role; update successors set state='hidden',consent_at=null",
  );
  assert.equal((await find("DE", "Bayern", null, null)).length, 0);
  assert.equal((await q("select * from contact_intents")).length, 0);
  assert.equal(await contact(other), false);
  await db.close();
  console.log(
    "PASS PostgreSQL grants, anonymous + other, unpublished, consent, projection, region, overlap, unknown, pagination, contact, hide",
  );
})().catch((e) => {
  console.error(e.message, e.stack.slice(0, 350));
  process.exitCode = 1;
});
