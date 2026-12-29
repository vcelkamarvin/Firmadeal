import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { buildMetaFixture, mockEnv } from "./firmadeal-meta-fixture.mjs";

const fixture = await buildMetaFixture();
const {routes, guidePath, dimensions, attributionFromQuery, marketingConsent, eventAllowed} = await fixture.load("guide");
const {metaConfig, createTestProof, verifyTestProof, validSignal, serverDimensions, forwardMeta} = await fixture.load("server");
const {bookMeta} = await fixture.load("book-metadata");
const signing = mockEnv.FD_META_SIGNING_KEY;
test.after(()=>fixture.close());
for (const [path, route] of Object.entries(routes)) {
  test(path + " route, metadata, event contract, experiment", () => {
    assert.equal(guidePath(path),path);
    const meta = bookMeta(route.country==="US", route.arm==="free", route.role==="buyer");
    assert.equal(meta.alternates.canonical,"https://www.firmadeal.de"+path);
    assert.equal(meta.openGraph.url,meta.alternates.canonical);
    assert.equal(meta.openGraph.locale,route.country==="US"?"en_US":"de_DE");
    assert.equal(meta.robots.index,false);
    assert.equal(dimensions(path,{}).guide_experiment,"guide_offer_"+route.country.toLowerCase()+"_"+route.role);
    assert.equal(eventAllowed(path,"ViewContent"),true);
    assert.equal(eventAllowed(path,"GuideSampleViewed"),true);
    assert.equal(eventAllowed(path,"Lead"),route.arm==="free");
    assert.equal(eventAllowed(path,"GuideTestCheckoutOpened"),route.arm==="test");
    assert.equal(eventAllowed(path,"Purchase"),false);
    assert.equal(validSignal({name:"Purchase",path,id:randomUUID()},signing),null);
    if(route.arm==="test") for(const name of ["GuideTestCheckoutOpened","GuideTestPaymentConfirmed"]){
      const p = createTestProof(signing,route.market,name,"synthetic-receipt");
      const signal=validSignal({name,path,id:p.id,proof:p,price:1,currency:"XXX"},signing);
      assert.ok(signal);
      const data=serverDimensions(signal);
      assert.equal(data.currency,route.country==="US"?"USD":"EUR");
      assert.equal(data.test_amount,route.country==="US"?19.99:38);
      assert.equal(data.test_mode,true); assert.equal(data.value,undefined);
      assert.equal(verifyTestProof(signing,route.market,name,{...p,sig:"0".repeat(64)},p.id),false);
      assert.equal(verifyTestProof(signing,route.market,name,p,p.id,p.expires+1),false);
      assert.equal(createTestProof(signing,route.market,name,"synthetic-receipt",Date.now()+1000).id,p.id);
      assert.equal(validSignal({name,path,id:randomUUID()},signing),null);
    }
  });
}
test("consent & config fail closed; no unknown route",()=>{
  assert.equal(guidePath("/ebook/other"),null); assert.equal(guidePath("constructor"),null);
  for(const raw of ["","fd_meta_consent=v1.no","fd_meta_consent=v0.yes","other=fd_meta_consent=v1.yes"]) assert.equal(marketingConsent(raw),false);
  assert.equal(marketingConsent("x=1; fd_meta_consent=v1.yes"),true);
  assert.equal(metaConfig({}),null);
  for(const patch of [{FD_META_REVIEWED:"no"},{FD_META_MODE:"test"},{VERCEL_ENV:"preview"},{FD_META_CAPI_TOKEN:""},{FD_META_SIGNING_KEY:"short"},{FD_META_DATASET_ID:"?"}]) assert.equal(metaConfig({...mockEnv,...patch}),null);
});
test("attribution strips arbitrary values, preserves numeric campaign IDs",()=>{
  assert.deepEqual(attributionFromQuery("?utm_source=facebook&utm_medium=paid_social&utm_campaign=123&utm_content=456&utm_term=789&email=synthetic%40example.invalid&fbclid=abcdefghijk",1798560000000),{source:"facebook",medium:"paid_social",campaign:"123",adset:"789",ad:"456",fbc:"fb.1.1798560000000.abcdefghijk"});
  assert.deepEqual(attributionFromQuery("?utm_source=synthetic%40example.invalid&utm_campaign=secret-name&utm_content=bad%2Fvalue",Date.now()),{});
});
const req=(payload,overrides={})=>new Request("https://www.firmadeal.de/api/meta/events",{method:"POST",headers:{"origin":"https://www.firmadeal.de","sec-fetch-site":"same-origin","cookie":"fd_meta_consent=v1.yes","content-type":"application/json","user-agent":"synthetic-browser","x-vercel-forwarded-for":"192.0.2.1",...overrides},body:JSON.stringify(payload)});
test("CAPI body, name/ID, no secrets/PII or URL params; no network on denial/disabled/invalid",async()=>{
  let sends=0;
  const event={name:"Lead",path:"/ebook/kostenlos",id:randomUUID(),attribution:{source:"meta",campaign:"123",email:"synthetic@example.invalid"},email:"synthetic@example.invalid",value:123};
  const send=async(url,init)=>{
    sends++;
    assert.equal(url,"https://graph.facebook.com/v27.0/123456789/events");
    assert.equal(init.headers.Authorization,"Bearer "+mockEnv.FD_META_CAPI_TOKEN);
    const e=JSON.parse(init.body).data[0];
    assert.equal(e.event_name,event.name); assert.equal(e.event_id,event.id);
    assert.equal(e.event_source_url,"https://www.firmadeal.de/ebook/kostenlos");
    assert.equal(e.custom_data.campaign_id,"123"); assert.equal(e.custom_data.value,undefined);
    assert.deepEqual(e.user_data,{client_user_agent:"synthetic-browser",client_ip_address:"192.0.2.1"});
    assert.doesNotMatch(init.body,/example\.invalid|token|receipt/i);
    return Response.json({events_received:1});
  };
  assert.equal((await forwardMeta(req(event),{},send)).status,204);
  assert.equal((await forwardMeta(req(event,{cookie:"fd_meta_consent=v1.no"}),mockEnv,send)).status,403);
  assert.equal((await forwardMeta(req(event,{origin:"https://other.invalid"}),mockEnv,send)).status,403);
  assert.equal((await forwardMeta(req({...event,name:"Purchase"}),mockEnv,send)).status,400);
  assert.equal((await forwardMeta(req({...event,path:"/"}),mockEnv,send)).status,400);
  assert.equal(sends,0);
  assert.equal((await forwardMeta(req(event),mockEnv,send)).status,204); assert.equal(sends,1);
  assert.equal((await forwardMeta(req(event),mockEnv,async()=>Response.json({events_received:0}))).status,503);
  assert.equal((await forwardMeta(req(event),mockEnv,async()=>{throw Error("mock failure")})).status,503);
});
