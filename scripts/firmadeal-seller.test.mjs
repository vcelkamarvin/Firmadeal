import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import Stripe from "stripe";
import ts from "typescript";

// Exercise the actual route modules with an isolated, in-memory database and Stripe API double.
const requireModule = createRequire(import.meta.url);
const owner = "10000000-0000-4000-8000-000000000001";
const listing = "10000000-0000-4000-8000-000000000002";
const revision = "10000000-0000-4000-8000-000000000003";
const endpoint = "https://checkout.firmadeal.test/api/create-checkout-session";
const signingSecret = "whsec_fixture_only";
const key = "sk_test_isolated";

function fixture() {
  const row = {id:listing,user_id:owner,status:"draft",paid_at:null,is_example:false,
    seller_revision:revision,seller_photos_pending:false,checkout_session_id:null};
  const payments = [];
  const fulfillment = [];
  const db = {
    from(table) {
      let matches = () => true;
      let values = null;
      function predicate(fn) {const previous=matches; matches=record => previous(record)&&fn(record);return query;}
      function read() {
        const rows = table === "listings" ? [row] : payments;
        return rows.filter(matches).map(record => {if (values) Object.assign(record,values);return {...record};});
      }
      const query = {select:() => query,update(value) {values=value;return query;},
        eq:(name,value) => predicate(record => record[name]===value),
        is:(name,value) => predicate(record => record[name]===value),
        in:(name,values) => predicate(record => values.includes(record[name])),
        maybeSingle:async () => ({data:read()[0]??null}),limit:async () => ({data:read()}),
        then:resolve => resolve({data:read()}),
      };
      return query;
    },
    async rpc(name,input) {fulfillment.push({name,input});return {data:"fulfilled"};},
  };
  const sdk = new Stripe(key,{apiVersion:"2025-02-24.acacia"});
  const sessions = new Map();
  const requests = [];
  const stripe = {webhooks:sdk.webhooks,checkout:{sessions:{
    async retrieve(id) { return sessions.get(id); },
    async create(params,options) {
      const id=`cs_test_${requests.length+1}`;
      const session={id,status:"open",payment_status:"unpaid",livemode:false,...params,
        url:params.ui_mode ? null : `https://checkout.stripe.com/c/pay/${id}`,
        client_secret:params.ui_mode ? `${id}_secret` : null};
      requests.push({params,options});
      sessions.set(id,session);
      return session;
    },
    async expire(id) {sessions.get(id).status="expired";},
    async listLineItems() {return {has_more:false,data:[{quantity:1,price:{unit_amount:8700}}]};},
  }}};
  const modules = new Map();
  function load(path) {
    if (modules.has(path)) return modules.get(path);
    const substitutions={"@/lib/stripe":{stripe},"@/lib/firmadeal-db":{confirmedUser:async () => ({id:owner}),privateDatabase:() => db}};
    const source=readFileSync(new URL(`../src/${path}.ts`,import.meta.url),"utf8");
    const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
    const module={exports:{}};
    const imports = name => substitutions[name] ?? (name.startsWith("@/") ? load(name.slice(2)) : requireModule(name));
    new Function("require","module","exports","process",compiled)(imports,module,module.exports,{env:{STRIPE_SECRET_KEY:key,STRIPE_WEBHOOK_SECRET:signingSecret}});
    modules.set(path,module.exports);
    return module.exports;
  }
  async function checkout(params={}) {
    const req=new Request(endpoint,{method:"POST",body:JSON.stringify({listingId:listing,revision,...params})});
    const response=await load("app/api/create-checkout-session/route").POST(req);
    return {status:response.status,body:await response.json()};
  }
  async function webhook(type,session,valid=true) {
    const payload=JSON.stringify({id:"evt_test",type,livemode:false,data:{object:session}});
    const signature=sdk.webhooks.generateTestHeaderString({payload,secret:valid ? signingSecret : "whsec_wrong"});
    const request=new Request(`${endpoint}/webhook`,{method:"POST",headers:{"stripe-signature":signature},body:payload});
    return load("app/api/stripe-webhook/route").POST(request);
  }
  return {row,sessions,requests,payments,fulfillment,checkout,webhook};
}

test("seller checkout mounts embedded sessions, reuses open sessions and expires a legacy hosted session before switching",async () => {
  const app=fixture();
  const original=await app.checkout({mode:"hosted"});
  assert.match(original.body.url,/^https:\/\/checkout.stripe.com\//);
  assert.equal(app.requests[0].params.line_items[0].price_data.unit_amount,8700);
  const opened=await app.checkout({mode:"embedded"});
  assert.deepEqual(opened,{status:200,body:{clientSecret:"cs_test_2_secret"}});
  assert.equal(app.requests[1].params.ui_mode,"embedded");
  assert.equal(app.requests[1].params.redirect_on_completion,"if_required");
  assert.equal(app.requests[1].params.allow_promotion_codes,true);
  assert.deepEqual(app.requests[1].params.payment_method_types,["card"]);
  assert.equal(app.requests[1].params.client_reference_id,listing);
  assert.equal(app.requests[1].params.metadata.firmadeal_version,"2");
  assert.match(app.requests[1].params.return_url,/\?zahlung=zurueck$/);
  assert.equal(app.sessions.get("cs_test_1").status,"expired");
  assert.deepEqual(await app.checkout({mode:"embedded"}),opened);
  assert.equal(app.requests.length,2);
});

test("payment state stays authoritative after return, rejects stale drafts and leaves completed sessions pending until a signed payment outcome",async () => {
  const app=fixture();
  assert.equal((await app.checkout({mode:"embedded",revision:"stale"})).status,409);
  app.row.seller_photos_pending=true;
  assert.equal((await app.checkout({mode:"embedded"})).status,409);
  app.row.seller_photos_pending=false;
  await app.checkout({mode:"embedded"});
  const original=app.sessions.get(app.row.checkout_session_id);
  original.status="complete";
  assert.equal((await app.checkout({statusOnly:true})).body.state,"processing");
  assert.equal((await app.checkout({mode:"embedded"})).status,409);
  const next=original;
  Object.assign(next,{payment_status:"no_payment_required",amount_subtotal:8700,amount_total:0,currency:"eur"});
  assert.equal((await app.webhook("checkout.session.completed",next,false)).status,400);
  assert.equal((await app.checkout({statusOnly:true})).body.state,"processing");
  assert.equal((await app.webhook("checkout.session.completed",next)).status,200);
  assert.equal(app.fulfillment[0].input.p_amount,0);
  assert.equal(app.fulfillment[0].input.p_session,next.id);
  app.row.paid_at="2026-12-20T00:00:00Z";
  assert.equal((await app.checkout({statusOnly:true})).body.state,"paid");
  assert.equal((await app.checkout({mode:"hosted"})).status,409);
  assert.equal(app.requests.length,1);
});
