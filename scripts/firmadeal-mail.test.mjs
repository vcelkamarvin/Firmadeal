import test from "node:test";
import assert from "node:assert/strict";
import { brandedMail, replyAction } from "../src/lib/firmadeal-mail.ts";

test("the listing email keeps the Firmadeal wordmark, price and a safe reply address", () => {
  const action = replyAction("buyer+offer@example.org", "+49 30 555 0100");
  const html = brandedMail({
    heading:"Neuer Preisvorschlag",detail:"Bäckerei & Café",offer:"375.000 €",
    message:'<img src=x onerror="alert(1)">\nEin Termin?',contacts:["<script>"],...action,
  });
  assert.match(html,/Firma<span[^>]*>deal/);
  assert.match(html,/375\.000 €/);
  assert.match(html,/Bäckerei &amp; Café/);
  assert.match(html,/mailto:buyer%2Boffer@example.org/);
  assert.match(html,/&gt;<br>Ein Termin/);
  assert.doesNotMatch(html,/<img|<script>|tel:/);
});

test("phone only inquiries can be answered without an email address",()=>{
  assert.equal(replyAction("", "+49 (30) 555-0100").href, "tel:+49305550100");
  assert.doesNotMatch(replyAction("person?cc=other@example.org").href,/\?cc=/);
  assert.equal(replyAction().href,"https://www.firmadeal.de/konto?bereich=nachrichten");
});
