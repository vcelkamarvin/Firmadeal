/** Actual local Next guide UI, with all Meta/Stripe/lead I/O mocked in Chromium.
 * Start a local Next dev server with the synthetic env values in the README.
 * Never point this script at a preview or production URL.
 */
import assert from "node:assert/strict";
import {handlePremium} from "../src/components/guide-premium/server.ts";
import {buildMetaFixture,mockEnv} from "./firmadeal-meta-fixture.mjs";
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||"playwright");
const fixture=await buildMetaFixture();
const {routes}=await fixture.load("guide");
const {createTestProof}=await fixture.load("server");
const origin=process.env.FD_META_SMOKE_ORIGIN||"http://127.0.0.1:38429";
const local=new URL(origin);
if(local.protocol!=="http:"||!["127.0.0.1","localhost"].includes(local.hostname)||local.origin!==origin)throw Error("Local Next only");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:["--no-sandbox"]});
try {
for(const [path,r] of Object.entries(routes)){
  const context=await browser.newContext({viewport:{width:1280,height:900}});
  const signals=[]; let firstLead=true, firstStart=true, statuses=0;
  await context.route("**/*",async route=>{
    const url=new URL(route.request().url()), {pathname}=url;
    if(url.origin===origin){
      if(pathname==="/api/meta/events"){signals.push(route.request().postDataJSON());return route.fulfill({status:204});}
      if(pathname==="/api/buch"||pathname==="/api/buyer-book"){
        const body=route.request().postDataJSON();
        if(body?.action==="request"&&firstLead){firstLead=false;return route.fulfill({status:503,contentType:"application/json",body:'{"ok":false}'});}
        return route.fulfill({status:200,contentType:"application/json",body:'{"ok":true}'});
      }
      if(pathname==="/api/us-guide-events")return route.fulfill({status:204});
      if(pathname==="/api/guide-premium"){
        const body=route.request().postData();
        const req=new Request("https://www.firmadeal.de/api/guide-premium",{
          method:"POST",headers:{origin:"https://www.firmadeal.de","content-type":"application/json"},body,
        });
        const response=await handlePremium(req,async market=>({paid:statuses>=2 && market===r.market}));
        return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
      }
      if(pathname==="/api/guide-test"){
        const f=new URLSearchParams(route.request().postData()),action=f.get("action"),market=f.get("market");
        if(action==="start"&&firstStart){firstStart=false;return route.fulfill({status:503,body:""});}
        if(action==="status"&&statuses++===0)return route.fulfill({status:200,contentType:"application/json",body:'{"paid":false}'});
        const name=action==="start"?"GuideTestCheckoutOpened":"GuideTestPaymentConfirmed";
        const proof=createTestProof(mockEnv.FD_META_SIGNING_KEY,market,name,"synthetic-checkout-"+market);
        const measurement={...proof,currency:r.country==="US"?"USD":"EUR",test_amount:r.country==="US"?19.99:38,test_mode:true};
        const body=action==="start"?{pk:"pk_test_fixture",clientSecret:"cs_test_fixture",receipt:"cs_test_syntheticcheckout."+"a".repeat(64),measurement}:{paid:true,measurement};
        return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(body)});
      }
      return route.continue();
    }
    if(url.href==="https://connect.facebook.net/en_US/fbevents.js")return route.fulfill({contentType:"text/javascript",body:'window.pixelCalls=[];window.fbq.callMethod=(...args)=>window.pixelCalls.push(args);'});
    if(url.href==="https://js.stripe.com/endive/stripe.js")return route.fulfill({contentType:"text/javascript",body:`window.Stripe=()=>({createEmbeddedCheckoutPage:async({onComplete})=>({mount(node){const f=document.createElement("iframe");f.src="https://js.stripe.com/mock-frame";f.style.height="200px";f.style.width="300px";node.append(f);const b=document.createElement("button");b.textContent="Mock Stripe completion";b.onclick=onComplete;node.append(b);this.node=node;},destroy(){if(this.node)this.node.replaceChildren();}})});`});
    if(url.href==="https://js.stripe.com/mock-frame")return route.fulfill({contentType:"text/html",body:"<p>Synthetic Stripe frame</p>"});
    return route.abort();
  });
  const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
  const result=await page.goto(origin+path+"?utm_source=facebook&utm_medium=paid_social&utm_campaign=123",{timeout:90000});
  assert.equal(result.status(),200,path+" render");
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),"https://www.firmadeal.de"+path);
  assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'),"https://www.firmadeal.de"+path);
  const deny=r.country==="US"?"Necessary only":"Nur notwendige",accept=r.country==="US"?"Allow marketing":"Marketing erlauben",settings=r.country==="US"?"Cookie settings":"Cookie-Einstellungen";
  const denyButton=page.getByRole("button",{name:deny,exact:true});
  // On local dev hydration a stored choice may suppress the initial banner;
  // the guide-specific control must still be visible and allow rejection.
  await denyButton.waitFor({state:"visible",timeout:10000}).catch(async()=>{
    await page.getByRole("button",{name:settings,exact:true}).click();
  });
  await denyButton.click();
  assert.equal(signals.length,0);
  await page.getByRole("button",{name:settings,exact:true}).click();
  await page.getByRole("button",{name:accept,exact:true}).click();
  await page.waitForFunction(()=>window.pixelCalls?.some(c=>c[1]==="ViewContent"));
  await page.locator("#"+r.sample).scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>window.pixelCalls?.some(c=>c[1]==="GuideSampleViewed"));
  if(r.arm==="free"){
    const input=page.locator("main input[type=email]").first();await input.fill("synthetic@example.invalid");
    const submit=input.locator("xpath=ancestor::form").locator("button");
    await submit.click();
    await page.locator("main [role=alert]").waitFor({state:"visible"});
    assert.equal(signals.filter(e=>e.name==="Lead").length,0);
    await submit.click();
    await page.waitForFunction(()=>window.pixelCalls?.some(c=>c[1]==="Lead"));
  }else{
    await page.locator('main button[aria-haspopup="dialog"]').click();
    await page.locator("dialog [role=alert]").waitFor({state:"visible"});
    assert.equal(signals.filter(e=>e.name==="GuideTestCheckoutOpened").length,0);
    await page.getByRole("button",{name:r.country==="US"?"Try again":"Erneut versuchen",exact:true}).click();
    await page.waitForFunction(()=>window.pixelCalls?.some(c=>c[1]==="GuideTestCheckoutOpened"));
    await page.getByRole("button",{name:"Mock Stripe completion"}).click();
    await page.waitForFunction(()=>window.pixelCalls?.some(c=>c[1]==="GuideTestPaymentConfirmed"));
    const checklist=page.locator('dialog input[type=checkbox]').first();
    await checklist.check({timeout:5000});
    assert.ok(await checklist.isChecked());
    await page.getByRole("button",{name:r.country==="US"?"Calculate":"Berechnen",exact:true}).click();
    const [download]=await Promise.all([
      page.waitForEvent("download",{timeout:8000}),
      page.getByRole("button",{name:/Excel/}).click()
    ]);
    assert.equal(download.suggestedFilename(),"guide-model-"+r.market+".xlsx");
    assert.equal(await download.failure(),null);
    await page.getByRole("button",{name:r.country==="US"?"Close":"Schließen",exact:true}).click();
  }
  await page.waitForTimeout(150);
  const pixel=await page.evaluate(()=>window.pixelCalls.filter(c=>c[0]==="track"||c[0]==="trackCustom"));
  for(const e of signals){assert.ok(pixel.some(c=>c[1]===e.name&&c[3].eventID===e.id));assert.equal(e.path,path);assert.doesNotMatch(JSON.stringify(e),/example\.invalid|synthetic-receipt|Purchase/);}
  assert.equal(signals.length,pixel.length);
  await page.getByRole("button",{name:settings,exact:true}).click();
  await page.getByRole("button",{name:deny,exact:true}).click();
  assert.equal(await page.evaluate(()=>window.pixelCalls.some(c=>c[0]==="consent"&&c[1]==="revoke")),true);
  assert.equal(errors.length,0,errors.join("; "));
  console.log("PASS actual Next guide",path,signals.length,"events, canonicals, consent, failure/retry and real UI + mock I/O");
  await context.close();
}
}finally{await browser.close();await fixture.close();}
