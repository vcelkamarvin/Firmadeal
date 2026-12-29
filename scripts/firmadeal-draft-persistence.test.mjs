import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { PGlite } from "@electric-sql/pglite";
import * as input from "../src/lib/firmadeal-input.ts";
import * as types from "../src/lib/types.ts";

const source = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

function compile(path, imports) {
  const js = ts.transpileModule(source(path), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  const mod = { exports: {} };
  new Function("require", "module", "exports", js)(name => {
    assert.ok(Object.hasOwn(imports, name), "Unexpected import " + name);
    return imports[name];
  }, mod, mod.exports);
  return mod.exports;
}

// Exercise the real listing route with an isolated Postgres instance. This
// minimal storage fixture is not a Supabase, Auth, RLS or Storage integration.
function database(pg) {
  return {
    from(table) {
      assert.equal(table, "listings");
      let mode = "read", data, filters = [];
      return {
        select() { return this; },
        eq(name, value) { filters.push({name, value}); return this; },
        is(name, value) { assert.equal(value, null); return this.eq(name, null); },
        insert(fields) { mode = "insert"; data = fields; return this; },
        update(fields) { mode = "update"; data = fields; return this; },
        single() { return this.maybeSingle(); },
        async maybeSingle() {
          const values = [];
          const where = filters.map(({name, value}) => {
            assert.match(name, /^[a-z_]+$/);
            return value === null ? name + " is null" : name + " = $" + values.push(value);
          }).join(" and ");
          if (mode === "read") {
            const result = await pg.query("select * from listings where " + where, values);
            return { data: result.rows[0] ?? null };
          }
          const body = "$" + values.push(JSON.stringify(data)) + "::jsonb";
          const query = mode === "insert"
            ? "insert into listings(body) values (" + body + ")"
            : "update listings set body = body || " + body + " where " + where;
          const result = await pg.query(query + " returning *", values);
          return { data: result.rows[0] ?? null };
        },
      };
    },
  };
}

test("listing POST persists a private draft once, checks owner and revision, rejects invalid input", async () => {
  const pg = new PGlite();
  try {
    await pg.exec(`
      create table listings (
        id uuid primary key default gen_random_uuid(),
        body jsonb not null,
        user_id text generated always as (body->>'user_id') stored,
        draft_key text generated always as (body->>'draft_key') stored,
        seller_revision text generated always as (body->>'seller_revision') stored,
        status text generated always as (body->>'status') stored,
        paid_at timestamptz,
        checkout_session_id text,
        unique(user_id,draft_key)
      );
    `);
    let owner = null;
    const taxonomy = compile("src/lib/firmadeal-taxonomy.ts", {"@/lib/types": types});
    const { POST } = compile("src/app/api/listings/route.ts", {
      "next/server": { NextResponse: Response },
      "@/lib/firmadeal-db": { confirmedUser: async () => owner, privateDatabase: () => database(pg) },
      "@/lib/firmadeal-input": input,
      "@/lib/types": types,
      "@/lib/firmadeal-taxonomy": taxonomy,
      "@/lib/firmadeal-seller": {},
      "@/lib/seller-checkout": { closeSellerCheckout: async id => assert.equal(id, null) },
    });
    const details = {
      draft_key: crypto.randomUUID(), country: "DE", category: "Handwerk",
      title: "Testbetrieb", description: "Testbeschreibung", city: "Bremen",
      type_of_operation: "vollstaendige_uebertragung", asking_price: 150000, visibility: "public",
    };
    const post = overrides => POST(new Request("https://example.invalid/api/listings", {
      method: "POST", body: JSON.stringify({...details, ...overrides})
    }));
    assert.equal((await post({})).status, 401);
    owner = {id: crypto.randomUUID()};
    assert.equal((await post({asking_price: -1})).status, 400);
    assert.equal((await post({description: "  "})).status, 400);
    const first = await (await post({})).json();
    assert.match(first.id, input.uuid);
    const next = await (await post({title: "Neue Fassung",seller_revision:first.revision})).json();
    assert.equal(next.id, first.id);
    assert.notEqual(next.revision, first.revision);
    assert.equal((await post({seller_revision:first.revision})).status,409);
    owner = {id: crypto.randomUUID()};
    assert.equal((await post({listing_id:first.id})).status,404);
    const {rows} = await pg.query("select body from listings");
    assert.equal(rows.length, 1);
    assert.equal(rows[0].body.title, "Neue Fassung");
    assert.equal(rows[0].body.visibility, "private");
    assert.equal(rows[0].body.status, "draft");
    assert.equal(rows[0].body.asking_price, 150000);
  } finally { await pg.close(); }
});
