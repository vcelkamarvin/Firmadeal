import test from "node:test";
import assert from "node:assert/strict";
const origin = "https://www.firmadeal.de";
const detail = origin + "/listings/12345678-1234-1234-1234-123456789012";
let run = 0;
async function setup() {
  const api = await import("../src/lib/firmadeal-pixel.ts?run=" + ++run);
  const calls = [], scripts = [], cookies = [];
  const storage = new Map([["cookie_consent","all"]]);
  globalThis.window = {location:{href:origin + "/"}};
  globalThis.localStorage = {getItem: key=>storage.get(key) ?? null};
  globalThis.document = {
    referrer:"",
    head:{appendChild: s=>scripts.push(s)},
    createElement:()=>({remove(){}}),
    set cookie(v){cookies.push(v)},
  };
  const set = value => {
    storage.set(api.consentKey,value);
    if(value==="yes") api.syncPixel(true);
    else api.revokePixel();
  };
  const ready = () => {
    window.fbq.callMethod = (...args) => calls.push(args);
    scripts.at(-1).onload();
  };
  const events = () => calls.filter(c=>c[0]==="trackSingle");
  return { ...api,scripts,calls,cookies,set,ready,events };
}
test("No SDK on previous opt-in, denial, unavailable storage, other hosts or private URLs",async()=>{
  const p=await setup();
  p.syncPixel(); p.set("no"); p.syncPixel();
  assert.equal(p.scripts.length,0);
  for(const path of ["https://dealovr.vercel.app/","https://firmadeal.vercel.app/",origin+"/konto",
    origin+"/admin",origin+"/login",detail+"?entwurf=private",detail+"#access_token=secret",origin+"/?q=test"]) {
    window.location.href=path; p.set("yes");
  }
  window.location.href=origin+"/";
  document.referrer=origin+"/konto/private"; p.syncPixel();
  document.referrer=""; localStorage.getItem=()=>{throw new Error("blocked")};p.syncPixel();
  assert.equal(p.scripts.length,0);
});
test("Consent revoked while loading blocks queued views and leads",async()=>{
  const p=await setup();
  window.location.href=detail;
  p.set("yes"); const finish=p.beginInquiry();
  p.set("no"); p.ready(); finish("private");
  assert.deepEqual(p.calls,[]);
  p.set("yes");finish("private");
  assert.deepEqual(p.events().map(c=>c[2]),["PageView"]);
});
test("Single consented PageView per transition, confirmed leads deduplicated and opaque",async()=>{
  const p=await setup();
  p.set("yes"); p.syncPixel(); p.ready();p.syncPixel();
  assert.equal(p.scripts.length,1);
  assert.equal(p.scripts[0].referrerPolicy,"no-referrer");
  assert.equal(window.fbq.disablePushState,true);
  assert.deepEqual(p.calls[0],["set","autoConfig",false,"353260370744957"]);
  p.beginInquiry()("not-a-detail");
  window.location.href=detail; p.syncPixel(); p.syncPixel();
  const finish=p.beginInquiry();finish("private-request");finish("private-request");
  const stale=p.beginInquiry();
  window.location.href=origin+"/konto";p.syncPixel();stale("private-2");
  window.location.href=detail.replace("listings","kaufgesuche");p.syncPixel();
  p.beginInquiry()("private-thread");
  p.set("no");p.beginInquiry()("private-3");
  assert.deepEqual(p.events().map(c=>c[2]),["PageView","PageView","Lead","PageView","Lead"]);
  assert.ok(p.events().every(c=>c[1]==="353260370744957" && Object.keys(c[3]).length===0));
  assert.equal(new Set(p.events().map(c=>c[4].eventID)).size,5);
  assert.doesNotMatch(JSON.stringify(p.calls),/private|thread|12345678|@|Purchase/);
  assert.deepEqual(p.calls.at(-1),["consent","revoke"]);
  assert.equal(p.cookies.length,4);
});
test("SDK failure cannot count a lead or overwrite someone else's pixel",async()=>{
  const p=await setup();
  p.set("yes"); p.scripts[0].onerror();
  window.fbq=()=>assert.fail("unrelated tag");
  p.syncPixel();p.beginInquiry()("key");
  assert.equal(p.scripts.length,1);
  assert.deepEqual(p.events(),[]);
});
