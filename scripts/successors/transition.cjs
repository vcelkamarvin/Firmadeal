const { init, sql, uid, other } = require("../seller/db.cjs");
const assert = require("node:assert/strict");
const third = "bbbb0000-0000-4000-8000-000000000003";
(async () => {
  const db = await init();
  const q = async (s, args) => (await db.query(s, args)).rows;
  await db.exec(`create table buyer_leads(email text,note text);grant all on buyer_leads to anon,authenticated;grant select(email) on buyer_leads to anon;
insert into auth.users values ('${third}')`);
  await db.exec(sql("003_successors"));
  const [r] = await q(
    "insert into successors(owner,sector,country,region,experience,horizon,intent,preserve,management,state,consent_at) values($1,'Handwerk','DE','','Teamleitung','Zeitlich flexibel','Standort ausbauen','Standort','Noch offen','published',now()) returning id",
    [uid],
  );
  const request = async () =>
    (await q("select request_contact($1,$2) ok", [other, r.id]))[0].ok;
  assert(await request());
  await db.exec(sql("004_transition"));
  const box = (u) => q("select * from contact_box($1,0)", [u]);
  const decide = async (u, id, status) =>
    (await q("select decide_contact($1,$2,$3) ok", [u, id, status]))[0].ok;
  await db.exec(
    "set role service_role;insert into buyer_leads(email) values ('test@example.invalid')",
  );
  assert.deepEqual(await box(uid), []);
  assert(await request());
  assert(await request());
  const items = await box(uid);
  assert.equal(items.length, 1);
  assert(items[0].incoming);
  assert.doesNotMatch(
    JSON.stringify(items),
    /aaaa0000|bbbb0000|email|phone|requester|owner|@/,
  );
  assert.deepEqual(await box(third), []);
  const t = items[0].ticket;
  assert(!(await decide(third, t, "accepted")));
  assert(!(await decide(other, t, "accepted")));
  assert(!(await decide(uid, t, "withdraw")));
  assert(await decide(uid, t, "accepted"));
  assert(!(await decide(uid, t, "declined")));
  assert.equal((await box(other))[0].decision, "accepted");
  assert(await decide(other, t, "withdraw"));
  assert.deepEqual(await box(uid), []);
  assert(await request());
  const newTicket = (await box(other))[0].ticket;
  assert.notEqual(newTicket, t);
  assert(await decide(uid, newTicket, "declined"));
  assert.equal((await box(other))[0].decision, "declined");
  const pub = await q(
    "select * from find_successors('','','',null,null,false,0)",
  );
  assert.doesNotMatch(
    JSON.stringify(pub),
    /aaaa0000|decision|ticket|requested_at|requester|email|owner/,
  );
  await db.exec("update successors set state='hidden',consent_at=null");
  assert.deepEqual(await box(other), []);
  assert.deepEqual(await box(uid), []);
  assert(!(await decide(uid, newTicket, "accepted")));
  await db.exec("update successors set state='published',consent_at=now()");
  assert.deepEqual(await box(other), []);
  assert(await request());
  await db.exec("delete from successors");
  assert.deepEqual(await box(other), []);
  for (let i = 0; i < 2; i++)
    await db.exec(
      "insert into checkout_review(event_id,session_id,kind,live,payment_status) values('evt_test','cs_old','completed',false,'paid') on conflict(event_id) do nothing",
    );
  assert.equal((await q("select * from checkout_review")).length, 1);
  assert.deepEqual(await q("select * from seller_receipts"), []);
  assert.deepEqual(await q("select * from public_listings"), []);
  for (const role of ["anon", "authenticated"]) {
    await db.exec("set role " + role);
    for (const table of [
      "buyer_leads",
      "seller_receipts",
      "checkout_review",
      "contact_intents",
    ])
      await assert.rejects(q("select * from " + table), /permission denied/);
    await assert.rejects(
      q("select email from buyer_leads"),
      /permission denied/,
    );
    await assert.rejects(box(uid), /permission denied/);
    await assert.rejects(decide(uid, t, "accepted"), /permission denied/);
  }
  await db.close();
  console.log(
    "PASS migration 004, historical opt-in, request/accept/decline/withdraw, third account, hide/revoke, synthetic lead grants, legacy dedup",
  );
})().catch((e) => {
  console.error(e.message, e.stack.slice(0, 500));
  process.exitCode = 1;
});
