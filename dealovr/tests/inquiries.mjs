import { BlobPreconditionFailedError } from "@vercel/blob";
import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server.js";
import { handleInquiries } from "../core/inquiries.ts";

test("Preview counts distinct buyers, keeps email and offers private and supports revocation", async () => {
  const notifications = [];
  const rooms = new Map(),
    cookies = new Map();
  let rev = 0;
  const store = {
    async get(path, options) {
      assert.equal(options.headers["Accept-Encoding"], "identity");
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
    const res = await handleInquiries(req, store, undefined, (e) =>
      notifications.push(e),
    );
    assert.equal(res.status, status);
    if (res.headers.get("set-cookie"))
      cookies.set(person, res.headers.get("set-cookie").split(";")[0]);
    return res.json();
  }
  const created = await send("seller", "create", {
    sellerEmail: "owner@example.com",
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
  assert.doesNotMatch(JSON.stringify(a), /owner@example|sellerEmail/);
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].to, "owner@example.com");
  assert.equal(notifications[0].listing, undefined);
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
  assert.equal(notifications.at(-1).to, "buyer@example.com");
  await send("a", "send", { text: "No more email", email: "" });
  await send("seller", "send", { text: "OK", thread });
  assert.equal(notifications.length, 3);
  await send("b", "revoke", {}, 403);
  await send("seller", "revoke");
  await send("a", "view", {}, 404);
});

test("Published listing resolves seller from billing, separates emails and rejects contact while hidden", async () => {
  const id = "c".repeat(64),
    origin = "http://localhost:3187";
  const notifications = [];
  let conflicts = 0;
  let body,
    visible = true;
  const store = {
    async get(path, options) {
      assert.equal(options.headers["Accept-Encoding"], "identity");
      assert.equal(path, "conversations/" + id + ".json");
      return body
        ? {
            statusCode: 200,
            stream: new Response(body).body,
            blob: { etag: "version" },
          }
        : null;
    },
    async put(path, text, opts) {
      assert.equal(opts.access, "private");
      assert.equal(opts.ttlDays, 90);
      if (conflicts > 0) {
        conflicts--;
        throw new BlobPreconditionFailedError();
      }
      body = text;
    },
  };
  async function visit(person, action = "view", payload = {}, status = 200) {
    const cookies = "dealovr-inbox=" + person.repeat(64);
    const req = new NextRequest(origin + "/api/inquiries", {
      method: "POST",
      headers: {
        host: "localhost:3187",
        origin,
        cookie: cookies,
        "content-type": "application/json",
      },
      body: JSON.stringify({ id, market: true, action, ...payload }),
    });
    const res = await handleInquiries(
      req,
      store,
      async (key) => {
        assert.equal(key, id);
        return visible
          ? {
              owner: person === "a",
              sellerEmail: "seller@example.com",
              card: {
                id,
                title: "Test listing",
                summary: "Sample",
                price: 100000,
                publishedAt: Date.now() - 3 * 3600000,
              },
            }
          : undefined;
      },
      (e) => notifications.push(e),
    );
    assert.equal(res.status, status);
    return res.json();
  }
  assert.equal((await visit("a")).owner, true);
  await visit("b");
  await visit("b", "send", { text: "Hello" }, 400);
  await visit("b", "send", { text: "Spam", email: "a@b.co,b@c.co" }, 400);
  conflicts = 3;
  await visit(
    "b",
    "send",
    { text: "Unsaved", email: "sample@example.com" },
    409,
  );
  assert.equal(notifications.length, 0);
  conflicts = 2;
  await visit("b", "send", {
    text: "Offer",
    sellerEmail: "wrong@example.com",
    email: "sample@example.com",
    offer: 90000,
  });
  const seller = await visit("a");
  assert.deepEqual(notifications, [
    {
      kind: "offer",
      to: "seller@example.com",
      listing: id,
      conversation: 1,
      title: "Test listing",
      price: 100000,
      text: "Offer",
      offer: 90000,
    },
  ]);
  assert.equal(conflicts, 0);
  assert.equal(Object.values(seller.threads)[0].length, 1);
  assert.equal(seller.firstOfferHours, 3);
  assert.equal(seller.views, 1);
  const thread = Object.keys(seller.threads)[0];
  assert.equal(seller.threads[thread][0].email, "sample@example.com");
  assert.deepEqual(
    (await visit("d", "view", { owner: true, thread })).threads,
    { mine: [] },
  );
  await visit("a", "send", { thread, text: "Thank you." });
  assert.equal((await visit("b")).threads.mine[1].seller, true);
  await visit("d", "send", { email: "other@example.com", text: "Other buyer" });
  await visit("b", "send", {
    email: "new@example.com",
    text: "Corrected email",
  });
  await visit("a", "send", {
    thread,
    text: "For the first buyer",
    email: "wrong@example.com",
  });
  assert.deepEqual(
    notifications.map(({ kind, to }) => [kind, to]),
    [
      ["offer", "seller@example.com"],
      ["reply", "sample@example.com"],
      ["message", "seller@example.com"],
      ["message", "seller@example.com"],
      ["reply", "new@example.com"],
    ],
  );
  assert.equal(notifications[2].conversation, 2);
  assert.equal(notifications[3].conversation, 1);
  await visit("b", "revoke", {}, 403);
  body = JSON.stringify({ ...JSON.parse(body), expires: Date.now() - 1 });
  assert.deepEqual((await visit("b")).threads.mine, []);
  assert.equal((await visit("a")).views, 1);
  visible = false;
  await visit(
    "b",
    "send",
    { text: "Hidden", email: "sample@example.com" },
    404,
  );
});
