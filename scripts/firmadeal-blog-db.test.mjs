import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

test("Atomic Berlin day, two slots, private drafts, conflict rollback and manual release", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table blog_posts(slug text unique,title text,content text,excerpt text,category text,author text,
        reading_time_minutes integer,published boolean,published_at timestamptz,created_at timestamptz default now());
      grant select,insert,update on blog_posts to service_role;
      insert into blog_posts(slug,published,created_at) values ('old',false,now()-interval '10 days');`);
    const sql = await readFile(
      new URL("../supabase/migrations/20261222121916_daily_blog.sql", import.meta.url),
      "utf8",
    );
    // Run before or after the production cutoff.
    await db.exec(sql.replace("2026-12-22", "2000-01-01"));
    await db.exec("set role anon");
    await assert.rejects(db.query("select draft from blog_attempts"), /permission denied/);
    await assert.rejects(db.query("select blog_claim(current_date,'x','url')"), /permission denied/);
    await db.exec("set role service_role");
    const day = "(now() at time zone 'Europe/Berlin')::date";
    const claim = async (id) =>
      (await db.query("select blog_claim(" + day + ",$1,'url') as result", [id])).rows[0].result;
    const publish = async (id, slug) =>
      (
        await db.query("select blog_release(" + day + ",$1,$2,'{}') as result", [
          id,
          JSON.stringify({ slug }),
        ])
      ).rows[0].result;
    assert.deepEqual(await Promise.all(["a", "b", "c"].map(claim)), ["claimed", "claimed", "limit"]);
    await assert.rejects(publish("a", "old"), /duplicate key/);
    assert.equal(
      (await db.query("select state from blog_attempts where topic_id='a'")).rows[0].state,
      "started",
    );
    await assert.rejects(publish("a", "../path"), /invalid slug/);
    assert.deepEqual(await Promise.all([publish("a", "first"), publish("b", "second")]), [
      "inserted",
      "published",
    ]);
    await assert.rejects(
      db.query("update blog_posts set published=true,published_at=now() where slug='old'"),
      /duplicate key/,
    );
    await db.exec(
      "update blog_posts set published=false where slug='first'; update blog_posts set published=true,published_at=now() where slug='old'",
    );
    assert.equal(await publish("b", "second"), "published");
    assert.equal((await db.query("select count(*) as n from blog_posts where published")).rows[0].n, 1);
  } finally {
    await db.close();
  }
});
