import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server.js";
import { handleInquiries } from "../core/inquiries.ts";

test("Preview counts distinct buyers, keeps email and offers private and supports revocation", async () => {
  const rooms = new Map(),
    cookies = new Map();
  let rev = 0;
  const store = {
    async get(path) {
      const room = rooms.get(path);
      return (
        room && {
          statusCode: 200,
          stream: new Response(room.text).body,
          blob: { etag: room.etag },
        }
      );
    },
    async put(path, text, opts) {
      assert.equal(opts.access, "private");
      assert.equal(opts.ifMatch, rooms.get(path)?.etag);
      rooms.set(path, { text, etag: String(++rev) });
    },
    async del(path, opts) {
      assert.equal(opts.ifMatch, rooms.get(path).etag);
      rooms.delete(path);
    },
  };
  let id;
  async function send(person, action = "view", data = {}, status = 200) {
    const origin = "http://localhost:3187";
    const req = new NextRequest(origin + "/api/inquiries", {
      method: "POST",
      headers: {
        host: "localhost:3187",
        origin,
        cookie: cookies.get(person) || "",
        "content-type": "application/json",
      },
      body: JSON.stringify({ id, action, ...data }),
    });
    const res = await handleInquiries(req, store);
    assert.equal(res.status, status);
    if (res.headers.get("set-cookie"))
      cookies.set(person, res.headers.get("set-cookie").split(";")[0]);
    return res.json();
  }
  const created = await send("seller", "create", {
    title: "Cleaning",
    price: 410000,
    summary: "Sample",
  });
  id = created.id;
  assert.equal(created.views, 0);
  assert.equal((await send("seller")).views, 0);
  await send("a");
  await send("a", "send", { email: "invalid", text: "More info?" }, 400);
  await send("a", "send", { offer: -30, text: "More info?" }, 400);
  const a = await send("a", "send", {
    email: "buyer@example.com",
    offer: 390000,
    text: "Would you consider this?",
  });
  assert.equal(a.views, undefined);
  const seller = await send("seller");
  assert.equal(seller.views, 1);
  assert.equal(seller.firstOfferHours, 0);
  const thread = Object.keys(seller.threads)[0];
  assert.equal(seller.threads[thread][0].email, "buyer@example.com");
  assert.equal(seller.threads[thread][0].offer, 390000);
  await send("seller", "send", { thread, text: "Let's discuss." });
  assert.equal((await send("a")).threads.mine.length, 2);
  const b = await send("b");
  assert.deepEqual(b.threads, { mine: [] });
  assert.equal(b.firstOfferHours, undefined);
  assert.equal((await send("seller")).views, 2);
  await send("b", "revoke", {}, 403);
  await send("seller", "revoke");
  await send("a", "view", {}, 404);
});
