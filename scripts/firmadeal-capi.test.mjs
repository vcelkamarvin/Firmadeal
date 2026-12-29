import { test } from "node:test";
import assert from "node:assert/strict";
import { confirmedReceipt,forwardLead } from "../src/lib/firmadeal-capi.ts";
const env = {VERCEL_ENV:"production",FD_META_CAPI_TOKEN:"synthetic".repeat(7)};
const resource = "00000000-0000-4000-8000-000000000001";
const record = "10000000-0000-4000-8000-000000000002";
const site = "https://www.firmadeal.de";
const now = async()=>new Date().toISOString();
const headers = {origin:site,host:"www.firmadeal.de","sec-fetch-site":"same-origin",
  "user-agent":"Synthetic test browser",referer:site+"/listings/"+resource,
  cookie:"_fbp=fb.1.1700000000000.12345678; session=private",
  "content-type":"application/json","x-fd-measurement":"lead-v2"};
function request(body={},overrides={}) {
  const raw=JSON.stringify(body);
  return new Request(site+"/api/measurement/lead",{method:"POST",body:raw,
    headers:{...headers,"content-length":String(Buffer.byteLength(raw)),...overrides}});
}
const issue = (h={},e=env,created=now)=>confirmedReceipt(request({},h),"listings",resource,record,created,e);
test("No proof off-site, without fresh consent, without configuration, on stale records or on preview",async()=>{
  for (const h of [{origin:"https://dealovr.vercel.app"},{host:"firmadeal.vercel.app"},
    {"sec-fetch-site":"cross-site"},{"x-fd-measurement":""},{cookie:""},{referer:site+"/login"},
    {referer:headers.referer+"?q=private"},{referer:site+"/listings/"+record}]) assert.equal(await issue(h),undefined);
  assert.equal(await issue({},{}),undefined);
  assert.equal(await issue({},{...env,VERCEL_ENV:"preview"}),undefined);
  assert.equal(await issue({},env,async()=>new Date(0).toISOString()),null);
  assert.equal(await issue({},env,async()=>{throw Error("offline")}),undefined);
});
test("Invalid receipts and cross-context replay never reach Meta",async()=>{
  const ok=await issue();
  assert.ok(ok.proof);
  let calls=0;
  for(const [data,h] of [[{...ok,time:0},{}],[{...ok,id:"a".repeat(64)},{}],[{...ok,proof:"f".repeat(64)},{}],
    [{...ok,custom_data:{email:"private"}},{}],[ok,{"content-length":"5500"}],[ok,{"x-fd-measurement":""}],
    [ok,{cookie:"_fbp=fb.1.1700000000000.9876"}],[ok,{referer:site+"/kaufgesuche/"+resource}]]){
    const res=await forwardLead(request(data,h),env,async()=>{calls++});
    assert.ok([400,403].includes(res.status));
  }
  assert.equal(calls,0);
});
test("Only a confirmed response is counted, with failures contained",async()=>{
  const data=await issue();
  assert.equal((await forwardLead(request(data),env,async()=>Response.json({events_received:0}))).status,502);
  assert.equal((await forwardLead(request(data),env,async()=>{throw Error("offline")})).status,502);
  assert.equal((await forwardLead(request(data),{},async()=>{throw Error()})).status,403);
});
for (const kind of ["listings","kaufgesuche"]) test(kind+": browser and server use one Lead ID, no contact data, repeat or late sends",async t=>{
  const page=site+"/"+kind+"/"+resource;
  const h={referer:page};
  const scripts=[],pixel=[],pending=[],server=[];
  const storage=new Map([["firmadeal:meta-pixel:v1","yes"]]);
  globalThis.window={location:{href:page}};
  globalThis.document={head:{appendChild:s=>scripts.push(s)},createElement:()=>({}),referrer:""};
  globalThis.localStorage={getItem:k=>storage.get(k)??null};
  const api=await import("../src/lib/firmadeal-pixel.ts?case="+kind);
  const post=t.mock.method(globalThis,"fetch",async(path,options)=>{
    assert.equal(path,"/api/measurement/lead");
    assert.equal(options.headers["X-FD-Measurement"],"lead-v2");
    const result=forwardLead(request(JSON.parse(options.body),{...h,...Object.fromEntries(new Headers(options.headers))}),env,async(url,init)=>{
      server.push({url,init});
      return Response.json({events_received:1});
    });
    pending.push(result);
    return result;
  });
  const create=()=>confirmedReceipt(request({},h),kind,resource,record,now,env);
  const receipt=await create();
  assert.equal(receipt.id,(await create()).id);
  api.syncPixel();
  assert.equal(scripts.length,0);
  assert.equal(api.inquiryHeaders()["X-FD-Measurement"],undefined);
  const noConsent=api.beginInquiry();
  storage.set(api.consentKey,"yes");api.syncPixel(true);
  window.fbq.callMethod=(...args)=>pixel.push(args);
  scripts[0].onload();
  noConsent(record,receipt);
  api.beginInquiry()(record,null);
  assert.equal(post.mock.callCount(),0);
  const stale=api.beginInquiry();
  storage.set(api.consentKey,"no");api.revokePixel();
  storage.set(api.consentKey,"yes");api.syncPixel(true);
  stale(record,receipt);
  assert.equal(post.mock.callCount(),0);
  const complete=api.beginInquiry();
  complete(record,receipt);complete(record,receipt);
  assert.equal(post.mock.callCount(),1);
  assert.equal((await pending[0]).status,204);
  const leads=pixel.filter(v=>v[2]==="Lead");
  assert.equal(leads.length,1);
  assert.equal(server.length,1);
  assert.equal(server[0].url,"https://graph.facebook.com/v25.0/"+leads[0][1]+"/events");
  const {body}=server[0].init;
  assert.doesNotMatch(body,/private|synthetic|proof|email|session|10000000-0000-4000/);
  const [event]=JSON.parse(body).data;
  assert.equal(event.event_name,leads[0][2]);
  assert.equal(event.event_id,leads[0][4].eventID);
  assert.equal(event.event_source_url,page);
  assert.deepEqual(Object.keys(event.user_data).sort(),["client_user_agent","fbp"]);
});
