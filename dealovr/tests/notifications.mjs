import test from "node:test";
import assert from "node:assert/strict";
import { mailbox, sendNotice, renderNotice } from "../core/notifications.ts";

test("Notification targets are single mailboxes and mail previews escape markup, redact contact details and use trusted links", () => {
  for (const bad of [
    "buyer@a.com,other@b.com",
    "x <a@b.co>",
    "x@b.co\r\nBcc: other@c.co",
    "a@b",
    "a@@c.org",
    "x..y@b.co",
    [],
    null,
  ])
    assert.equal(mailbox(bad), "");
  assert.equal(mailbox(" a+reply@company.co.uk "), "a+reply@company.co.uk");
  for (const kind of ["message", "offer", "reply"]) {
    const event = {
      kind,
      to: "buyer@example.com",
      text:
        "View <script> https://spam.com buyer@example.com +1 234 888 1234 " +
        "x".repeat(220) +
        "PRIVATE-END",
      offer: 332219,
      title: "Pool & Spa\r\nBcc: other@example.com",
      price: 395000,
      listing: "b".repeat(64),
      conversation: 2,
    };
    const notice = renderNotice(event);
    assert.doesNotMatch(
      JSON.stringify(notice),
      /spam.com|other@example|buyer@example|234 888|PRIVATE-END/,
    );
    assert.match(notice.html, /Pool &amp; Spa/);
    assert.match(notice.html, /dealovr-mail.png/);
    assert.doesNotMatch(notice.html, /<script>/);
    assert.match(notice.html, /&lt;script&gt;/);
    assert.doesNotMatch(notice.subject, /[\r\n]/);
    assert.equal(notice.html.includes("$332,219"), kind === "offer");
    assert.equal(notice.html.includes("$395,000"), kind === "offer");
    assert.match(notice.text, /https:\/\/dealovr\.vercel\.app\/listing\/b{64}/);
    assert.equal(
      notice.html.includes("?conversation=2#messages"),
      kind !== "reply",
    );
    assert.match(
      renderNotice({ ...event, listing: undefined }).text,
      /\/dashboard\/messages/,
    );
  }
});
test("Resend accepts one recipient, retries transient failures with the same key and ignores reserved addresses", async () => {
  const requests = [];
  const send = async (url, input) => {
    requests.push({ url, ...input });
    if (requests.length === 1) return new Response("", { status: 429 });
    return new Response('{"id":"sent"}');
  };
  const settings = { key: "test", from: "notifications@firmadeal.de" };
  const event = {
    kind: "reply",
    to: "delivered+qa@resend.dev",
    title: "Pool services",
    text: "Yes",
    replyTo: "malicious@test.com",
  };
  assert.equal(
    await sendNotice({ ...event, to: "sample@example.com" }, settings, send),
    false,
  );
  assert.equal(await sendNotice(event, settings, send), true);
  assert.equal(requests.length, 2);
  const [first, second] = requests;
  assert.equal(first.url, "https://api.resend.com/emails");
  assert.ok(first.headers["Idempotency-Key"]);
  assert.equal(
    first.headers["Idempotency-Key"],
    second.headers["Idempotency-Key"],
  );
  assert.equal(first.body, second.body);
  assert.equal(JSON.parse(first.body).reply_to, undefined);
  assert.deepEqual(JSON.parse(first.body).to, [event.to]);
  assert.equal(
    JSON.parse(first.body).from,
    "Dealovr <notifications@firmadeal.de>",
  );
});
