/** Real Chromium, isolated fixture. No network request reaches Meta, Stripe or mail. 
 * Run: PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs CHROMIUM_PATH=/usr/bin/chromium node scripts/firmadeal-meta-browser.mjs
 * Or install Playwright locally outside this repo and use the standard package.
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { buildMetaFixture, mockEnv } from "./firmadeal-meta-fixture.mjs";
const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const fixture = await buildMetaFixture();
const {routes} = await fixture.load("guide");
const {createTestProof,forwardMeta} = await fixture.load("server");
const sent=[], attempts=[];
const signing=mockEnv.FD_META_SIGNING_KEY;
function pageMarkup(path, disabled = false) {
  const r=routes[path];
  return `<!doctype html><meta charset="utf-8"><title>Isolated guide fixture</title><style>body{margin:0}section{height:1200px}iframe{width:300px;height:200px}dialog{min-width:320px}</style>
  <button id="accept">Allow marketing</button><button id="deny">Necessary only</button>
  <form id="lead"><input name="email" type="email" value="synthetic@example.invalid"><button>Request</button></form>
  <button id="checkout">checkout</button><button id="status">status</button>
  <section><h1>Guide</h1></section><section id="${r.sample}">sample</section>
  <script type="module">
    import {installGuideTracking,setMarketingConsent} from "/fixture/client.mjs";
    window.fixtureReady=true;
    installGuideTracking(${JSON.stringify(disabled ? "" : "123456789")}, location.pathname);
    document.querySelector("#accept").onclick=()=>setMarketingConsent(true);
    document.querySelector("#deny").onclick=()=>setMarketingConsent(false);
    window.testResult=async (action, outcome="ok")=>{
      const r=${JSON.stringify(r)};
      if(action==="lead"){
        const response=await fetch(r.role==="buyer"?"/api/buyer-book":"/api/buch",{method:"POST",headers:{"Content-Type":"application/json","x-test-outcome":outcome},body:JSON.stringify({action:"request",variant:"free",market:r.country.toLowerCase(),email:"synthetic@example.invalid"})});
        return response.status;
      }
      if(action==="open"){
        document.querySelector("dialog")?.remove();
        const d=document.createElement("dialog");d.setAttribute("aria-label",r.country==="US"?"Stripe test mode · No charge":"Stripe-Testmodus · Keine Abbuchung");
        d.innerHTML='<p role="status">Loading</p>';document.body.appendChild(d);d.showModal();
        const response=await fetch("/api/guide-test",{method:"POST",headers:{"x-test-outcome":outcome},body:new URLSearchParams({market:r.market,action:"start",nonce:"0".repeat(64)})});
        if(outcome==="mount") {
          d.innerHTML='<iframe title="Test Stripe" src="https://js.stripe.com/mock-frame"></iframe>';
        } else if(outcome==="failed") { d.innerHTML='<div role="alert">Stripe failed</div>'; }
        return response.status;
      }
      if(action==="mount"){
        const d=document.querySelector("dialog");d.innerHTML='<iframe title="Test Stripe" src="https://js.stripe.com/mock-frame"></iframe>';return 200;
      }
      if(action==="close"){document.querySelector("dialog")?.remove();return 200;}
      return (await fetch("/api/guide-test",{method:"POST",headers:{"x-test-outcome":outcome},body:new URLSearchParams({market:r.market,action:"status"})})).status;
    };
    document.querySelector("#lead").onsubmit=e=>{e.preventDefault();void window.testResult("lead");};
  </script>`;
}
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,"http://fixture").pathname;
  const raw=await Array.fromAsync(req).then(chunks=>Buffer.concat(chunks).toString());
  if(path.startsWith("/fixture/")){
    const file=path.split("/").pop();
    if(!["client.mjs","guide.mjs"].includes(file)){res.writeHead(404).end();return;}
    res.writeHead(200,{"content-type":"text/javascript"}).end(await readFile(join(fixture.dir,file)));return;
  }
  if(path==="/api/meta/events"){
    const input=JSON.parse(raw); attempts.push(input);
    // Adapt fixture origin to the production handler contract; no real outbound call.
    const response=await forwardMeta(new Request("https://www.firmadeal.de/api/meta/events",{method:"POST",headers:{origin:"https://www.firmadeal.de","sec-fetch-site":"same-origin",cookie:req.headers.cookie||"","content-type":"application/json","user-agent":"synthetic-browser","x-vercel-forwarded-for":"192.0.2.1"},body:raw}),mockEnv,async(_url,init)=>{
      sent.push(JSON.parse(init.body).data[0]); return Response.json({events_received:1});
    });
    res.writeHead(response.status).end();return;
  }
  if(path==="/api/buch"||path==="/api/buyer-book"){
    const success=req.headers["x-test-outcome"]!=="failed";
    res.writeHead(success?200:503,{"content-type":"application/json"}).end(JSON.stringify({ok:success}));return;
  }
  if(path==="/api/guide-test"){
    const f=new URLSearchParams(raw), market=f.get("market"), action=f.get("action"), outcome=req.headers["x-test-outcome"];
    if(outcome==="failed"){res.writeHead(503).end();return;}
    const paid=action==="status"&&outcome==="paid";
    const proof=action==="start"||paid?createTestProof(signing,market,action==="start"?"GuideTestCheckoutOpened":"GuideTestPaymentConfirmed","synthetic-receipt"):undefined;
    const measurement=proof?{...proof,currency:market.endsWith("us")?"USD":"EUR",test_amount:market.endsWith("us")?19.99:38,test_mode:true}:undefined;
    res.writeHead(200,{"content-type":"application/json"}).end(JSON.stringify({paid,measurement}));return;
  }
  if(routes[path]) {res.writeHead(200,{"content-type":"text/html"}).end(pageMarkup(path,new URL(req.url,"http://fixture").searchParams.get("fixture_disabled")==="1"));return;}
  res.writeHead(404).end();
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const origin="http://127.0.0.1:"+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:["--no-sandbox"]});
try{
  for(const [path,r] of Object.entries(routes)){
    sent.length=0;attempts.length=0;
    const context=await browser.newContext({viewport:{width:1000,height:700}});
    // Every external URL is blocked. These two fixture responses are mocked inside Chromium.
    await context.route("**/*",route=>{
      const url=route.request().url();
      if(url.startsWith(origin+"/")) return route.continue();
      if(url==="https://connect.facebook.net/en_US/fbevents.js") return route.fulfill({contentType:"text/javascript",body:'window.pixelCalls=[];window.fbq.callMethod=(...args)=>window.pixelCalls.push(args);'});
      if(url==="https://js.stripe.com/mock-frame") return route.fulfill({contentType:"text/html",body:"<p>Synthetic Stripe frame</p>"});
      return route.abort();
    });
    const page=await context.newPage();
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(origin+path+"?utm_source=facebook&utm_medium=paid_social&utm_campaign=123&utm_content=456&email=synthetic%40example.invalid");
    await page.waitForFunction(()=>window.fixtureReady);
    await page.locator("#deny").click();
    assert.equal(await page.evaluate(()=>typeof window.fbq),"undefined");
    if(r.arm==="free") assert.equal(await page.evaluate(()=>window.testResult("lead")),200);
    await page.waitForTimeout(100);
    assert.equal(attempts.length,0);
    await page.locator("#accept").click();
    await page.waitForFunction(()=>window.pixelCalls?.some(x=>x[1]==="ViewContent"));
    assert.equal(new URL(page.url()).search,"");
    await page.locator("#"+r.sample).scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>window.pixelCalls?.some(x=>x[1]==="GuideSampleViewed"));
    if(r.arm==="free"){
      assert.equal(await page.evaluate(()=>window.testResult("lead","failed")),503);
      assert.equal(await page.evaluate(()=>window.testResult("lead")),200);
      await page.waitForFunction(()=>window.pixelCalls?.some(x=>x[1]==="Lead"));
      await page.waitForTimeout(100);
      assert.equal(attempts.filter(x=>x.name==="Lead").length,1);
    }else{
      assert.equal(await page.evaluate(()=>window.testResult("open","failed")),503);
      assert.equal(await page.evaluate(()=>window.testResult("open","ok")),200);
      assert.equal(attempts.filter(x=>x.name==="GuideTestCheckoutOpened").length,0);
      await page.evaluate(()=>window.testResult("mount"));
      await page.waitForFunction(()=>window.pixelCalls?.some(x=>x[1]==="GuideTestCheckoutOpened"));
      await page.evaluate(()=>window.testResult("status","unpaid"));
      assert.equal(attempts.filter(x=>x.name==="GuideTestPaymentConfirmed").length,0);
      await page.evaluate(()=>window.testResult("status","paid"));
      await page.waitForFunction(()=>window.pixelCalls?.some(x=>x[1]==="GuideTestPaymentConfirmed"));
      await page.evaluate(()=>window.testResult("status","paid"));
      await page.waitForTimeout(70);
      assert.equal(attempts.filter(x=>x.name==="GuideTestPaymentConfirmed").length,1);
      await page.evaluate(()=>window.testResult("close"));
    }
    await page.waitForTimeout(100);
    const pixel=await page.evaluate(()=>window.pixelCalls.filter(c=>c[0]==="track"||c[0]==="trackCustom"));
    assert.equal(pixel.length,sent.length);
    for(const e of sent){
      const p=pixel.find(c=>c[1]===e.event_name&&c[3].eventID===e.event_id);
      assert.ok(p,"event_name and event_id match");
      assert.deepEqual(p[2],e.custom_data);
      assert.equal(e.custom_data.guide_country,r.country);
      assert.equal(e.custom_data.guide_role,r.role);
      assert.equal(e.custom_data.guide_arm,r.arm);
      assert.equal(e.custom_data.campaign_id,"123");
      assert.doesNotMatch(JSON.stringify(e),/example\.invalid|receipt|Purchase/);
    }
    assert.equal(errors.length,0,errors.join(";"));
    const before=attempts.length;
    await page.locator("#deny").click();
    assert.equal(await page.evaluate(()=>sessionStorage.getItem("fd:meta:attribution:v1")),null);
    if(r.arm==="free")assert.equal(await page.evaluate(()=>window.testResult("lead")),200);
    else await page.evaluate(()=>window.testResult("status","paid"));
    await page.waitForTimeout(100);
    assert.equal(attempts.length,before);
    assert.equal(await page.evaluate(()=>window.pixelCalls.some(c=>c[0]==="consent"&&c[1]==="revoke")),true);
    console.log("PASS",path,"consent/deny/revoke, success/failure, Pixel + CAPI mock ID match",pixel.length);
    await context.close();
  }
  // Pixel blocker should not prevent CAPI or the underlying lead response.
  sent.length=0;attempts.length=0;
  const c=await browser.newContext();
  await c.route("**/*",r=>r.request().url().startsWith(origin+"/")?r.continue():r.abort());
  const p=await c.newPage();await p.goto(origin+"/ebook/kostenlos");await p.waitForFunction(()=>window.fixtureReady);
  await p.locator("#accept").click();assert.equal(await p.evaluate(()=>window.testResult("lead")),200);
  await p.waitForTimeout(200);assert.ok(sent.some(e=>e.event_name==="Lead"));
  console.log("PASS blocked Pixel: lead unaffected, CAPI mock still emitted");
  await c.close();
  sent.length=0;attempts.length=0;
  const fail=await browser.newContext();
  await fail.route("**/*",route=>{
    const url=route.request().url();
    if(url.endsWith("/api/meta/events")) return route.abort();
    if(url.startsWith(origin+"/")) return route.continue();
    if(url==="https://connect.facebook.net/en_US/fbevents.js") return route.fulfill({contentType:"text/javascript",body:'window.pixelCalls=[];window.fbq.callMethod=(...args)=>window.pixelCalls.push(args);'});
    return route.abort();
  });
  const blocked=await fail.newPage();
  await blocked.goto(origin+"/ebook/kostenlos");await blocked.waitForFunction(()=>window.fixtureReady);
  await blocked.locator("#accept").click();assert.equal(await blocked.evaluate(()=>window.testResult("lead")),200);
  await blocked.waitForFunction(()=>window.pixelCalls?.some(c=>c[1]==="Lead"));
  assert.equal(attempts.length,0);
  console.log("PASS blocked CAPI: lead unaffected, Pixel mock still emitted");
  await fail.close();
  sent.length=0;attempts.length=0;
  const off=await browser.newContext();let external=0;
  await off.route("**/*",r=>{if(r.request().url().startsWith(origin+"/"))return r.continue();external++;return r.abort();});
  const disabled=await off.newPage();
  await disabled.goto(origin+"/ebook/kostenlos?fixture_disabled=1");await disabled.waitForFunction(()=>window.fixtureReady);
  await disabled.locator("#accept").click();assert.equal(await disabled.evaluate(()=>window.testResult("lead")),200);
  await disabled.waitForTimeout(100);
  assert.equal(attempts.length,0);assert.equal(external,0);
  console.log("PASS missing config: no Pixel/CAPI, lead unaffected");
  await off.close();
} finally {await browser.close(); await new Promise(resolve=>server.close(resolve));await fixture.close();}
