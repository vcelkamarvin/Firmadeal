import assert from "node:assert/strict";
import { test } from "node:test";
import { buyerDraft, buyerLoginReturn, restoreBuyerDraft, clearBuyerDraft } from "../src/lib/firmadeal-buyer-draft.ts";

class Store {
  getItem(key) { return this[key] ?? null; }
  setItem(key,value) { this[key]=value; }
  removeItem(key) { delete this[key]; }
}
const values = {role:"operator",sector:"Handwerk",region:"Bayern",profession:"Fachkraft",
  years:"11",months:"18",budget_min:"340000",budget_max:"880000"};

test("email confirmation resumes the correct draft once in a new tab without copying consent or notes", () => {
  globalThis.sessionStorage = new Store();
  globalThis.localStorage = new Store();
  const draft = buyerDraft({...values,private_note:"secret",visibility:"public",consent:true},3);
  const target = buyerLoginReturn(draft);
  assert.match(target,/^\/kaeufer\?entwurf=[\da-f-]+$/);
  const id = target.split("=")[1];
  globalThis.sessionStorage = new Store();
  assert.equal(restoreBuyerDraft(null),null);
  assert.equal(restoreBuyerDraft("invalid"),null);
  assert.deepEqual(restoreBuyerDraft(id),{step:3,values});
  assert.equal(Object.keys(localStorage).length,0);
  assert.deepEqual(restoreBuyerDraft(null),draft);
  clearBuyerDraft();
  assert.equal(restoreBuyerDraft(id),null);
});

test("expired cross-tab drafts are discarded and blocked storage does not prevent login",t=>{
  globalThis.sessionStorage = new Store();
  globalThis.localStorage = new Store();
  const draft = buyerDraft(values,3);
  const id = buyerLoginReturn(draft).split("=")[1];
  clearBuyerDraft();
  const later=Date.now()+86400001;
  t.mock.method(Date,"now",()=>later);
  assert.equal(restoreBuyerDraft(id),null);
  assert.equal(Object.keys(localStorage).length,0);
  globalThis.localStorage = undefined;
  assert.equal(buyerLoginReturn(draft),"/kaeufer");
  assert.deepEqual(restoreBuyerDraft(null),draft);
});
