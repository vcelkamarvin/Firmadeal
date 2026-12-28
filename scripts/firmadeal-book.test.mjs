import test from "node:test";
import assert from "node:assert/strict";
import { bookMail, parseLead, digest } from "../src/lib/book-funnel.ts";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
const input = {
  variant: "free",
  email: " A@Example.com ",
  seller: true,
  action: "request",
};
test("validates variant, address, opt-in and honeypot", () => {
  assert.equal(parseLead(input).email, "a@example.com");
  for (const patch of [
    { action: "delete" },
    { email: "a@b.c\nx@y.com" },
    { variant: "DE" },
    { seller: "yes" },
    { website: "spam" },
  ])
    assert.equal(parseLead({ ...input, ...patch }), null);
});
test("only the free brief is attached and the reservation cannot charge", () => {
  const pdf = readFileSync("public/ebook-de/Firma-verkaufen.pdf");
  assert.equal(pdf.toString("ascii", 0, 4), "%PDF");
  assert.equal(bookMail(null, pdf).attachments[0].content, pdf);
  assert.throws(() => bookMail(null));
  const token = "f".repeat(64),
    message = bookMail(token);
  assert.equal(message.attachments, undefined);
  assert.ok(message.text.includes("freigabe#" + token));
  assert.ok(!message.text.includes("stripe"));
  assert.notEqual(digest(token), token);
});
test("private leads, atomic view counter, throttling and cleanup", async () => {
  const pg = new PGlite();
  try {
    await pg.exec(
      "create role anon; create role authenticated; create role service_role bypassrls;",
    );
    await pg.exec(
      readFileSync("supabase/migrations/20261228210500_fd_book.sql", "utf8"),
    );
    await pg.exec("set role anon");
    await assert.rejects(pg.query("select * from public.fd_book_leads"));
    await assert.rejects(pg.query("select public.fd_book_visit('free')"));
    await pg.exec(
      "reset role; set role service_role; select public.fd_book_visit('free');select public.fd_book_visit('free'); insert into public.fd_book_leads(variant,email,seller,created_at) values ('paid','a@example.com',true,now()-interval '3 days');",
    );
    assert.equal(
      (await pg.query("select views::int from public.fd_book_hits")).rows[0]
        .views,
      2,
    );
    for (let i = 1; i <= 4; i++)
      assert.equal(
        (await pg.query("select public.fd_book_allow('a','b') as ok")).rows[0]
          .ok,
        i < 4,
      );
    assert.equal(
      (await pg.query("select * from public.fd_book_leads")).rows.length,
      0,
    );
  } finally {
    await pg.close();
  }
});
