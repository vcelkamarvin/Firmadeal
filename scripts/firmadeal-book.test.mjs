import test from "node:test";
import assert from "node:assert/strict";
import { bookMail, parseLead } from "../src/lib/book-funnel.ts";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
const input = {
  variant: "free",
  email: " A@Example.com ",
  seller: true,
  action: "request",
};
test("only accepts free guide requests with a valid address", () => {
  assert.equal(parseLead(input).email, "a@example.com");
  for (const patch of [
    { action: "delete" },
    { email: "a@b.c\nx@y.com" },
    { variant: "DE" },
    { variant: "paid" },
    { website: "spam" },
  ])
    assert.equal(parseLead({ ...input, ...patch }), null);
});
test("branded 48-page attachment and valuation CTA", () => {
  const pdf = readFileSync("public/ebook-de/Firma-verkaufen.pdf");
  assert.equal(pdf.toString("ascii", 0, 4), "%PDF");
  const message = bookMail(pdf);
  assert.equal(message.attachments[0].content, pdf);
  assert.throws(() => bookMail());
  for (const body of [message.text, message.html]) {
    assert.ok(body.includes("https://www.firmadeal.de/unternehmenswert"));
    assert.match(body, /48 Seiten/i);
    assert.doesNotMatch(
      body,
      /freigabe|vormerkung|stripe|kurzratgeber|drei Arbeits/i,
    );
  }
  assert.match(message.html, /FIRMADEAL/);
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
