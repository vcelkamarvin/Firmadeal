const { PGlite } = require("@electric-sql/pglite");
const assert = require("node:assert/strict");
const sql = (name) =>
  require("node:fs").readFileSync(
    "supabase/migrations/" + name + ".sql",
    "utf8",
  );
const uid = "aaaa0000-0000-4000-8000-000000000001",
  other = "aaaa0000-0000-4000-8000-000000000002";
async function init() {
  const db = new PGlite();
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key);grant usage on schema auth to authenticated;
 create function auth.uid() returns uuid language sql as $$select current_setting('mock.uid',true)::uuid$$;
 insert into auth.users values ('${uid}'),('${other}');`);
  await db.exec(
    sql("001_initial")
      .replace(/CREATE EXTENSION.*;/, "")
      .replaceAll("uuid_generate_v4()", "gen_random_uuid()"),
  );
  await db.exec(sql("002_seller"));
  return db;
}
module.exports = { init, uid, other, sql };
if (require.main === module)
  (async () => {
    const db = await init();
    await db.exec(sql("003_successors"));
    await db.exec(sql("004_transition"));
    const q = async (s, args) => (await db.query(s, args)).rows;
    const data = {
      title: "Fiktiver Betrieb",
      description: "Nur Test",
      city: "Berlin",
      region: "Berlin",
      category: "Handwerk",
      country: "DE",
      price_confidential: true,
    };
    await db.exec("set role service_role");
    const [r] = await q(
      "insert into seller_orders(owner,fields,public_data,state,approved_at,session_id) values($1,$2,$3,'checkout',now(),'cs_test') returning *",
      [uid, { revenue: "123456789" }, data],
    );
    const settle = async (result, owner = uid, session = "cs_test") =>
      (
        await q("select settle_seller_order($1,$2,$3,$4,$5) ok", [
          r.id,
          owner,
          r.revision,
          session,
          result,
        ])
      )[0].ok;
    assert.equal(await settle("paid", other), false);
    assert.equal(await settle("paid", uid, "wrong"), false);
    assert.equal(await settle("unpaid"), false);
    assert.equal((await q("select * from public_listings")).length, 0);
    assert(await settle("retry"));
    assert.equal(await settle("paid"), false);
    [r.revision] = (
      await q(
        "update seller_orders set state='checkout',approved_at=now(),session_id='new' returning revision",
      )
    ).map((v) => v.revision);
    assert(await settle("paid", uid, "new"));
    assert(await settle("paid", uid, "new"));
    assert(await settle("retry", uid, "new"));
    assert.equal(
      (await q("select * from seller_orders where paid_at is not null")).length,
      1,
    );
    await db.exec(
      "update listings set phone='private',company_name='private',asking_price=909090;set role anon",
    );
    await assert.rejects(q("select * from listings"), /permission denied/);
    await assert.rejects(q("select * from seller_orders"), /permission denied/);
    await assert.rejects(settle("paid"), /permission denied/);
    const pub = await q("select * from public_listings");
    assert.equal(pub.length, 1);
    assert.doesNotMatch(
      JSON.stringify(pub),
      /private|123456789|909090|user_id|company_name|"phone"/,
    );
    await db.exec("set role authenticated;set mock.uid='" + other + "'");
    assert.equal((await q("select * from listings")).length, 0);
    await assert.rejects(q("select * from seller_orders"), /permission denied/);
    await assert.rejects(
      q("insert into listings(status) values('active')"),
      /permission denied/,
    );
    await db.exec(
      "set mock.uid='" + uid + "';update listings set status='paused'",
    );
    assert.equal((await q("select * from public_listings")).length, 0);
    await db.exec(
      "reset role;update listings set status='draft';set role authenticated;update listings set status='active'",
    );
    assert.equal((await q("select * from public_listings")).length, 0);
    console.log(
      "PASS PostgreSQL roles, private fields, receipt, retry, stale session, duplicate, visibility",
    );
    await db.exec("set role service_role");
    assert.deepEqual(
      await q("select amount_cents,currency,session_id from seller_receipts"),
      [{ amount_cents: 8700, currency: "eur", session_id: "new" }],
    );
    await db.close();
  })().catch((e) => {
    console.error(e.message, e.stack.slice(0, 500));
    process.exitCode = 1;
  });
