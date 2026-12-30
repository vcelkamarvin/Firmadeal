import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { posix } from "node:path";
import { test } from "node:test";
import Stripe from "stripe";
import sharp from "sharp";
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
  let user = owner;
  let admin = false;
  const files = new Map();
  row.images = [];
  row.visibility = "private";
  const payments = [];
  const fulfillment = [];
  const db = {
    from(table) {
      let matches = table === "firmadeal_public_listings"
        ? record => record.status === "active" && record.visibility === "public" && record.approved_at
        : () => true;
      let values = null;
      function predicate(fn) {const previous=matches; matches=record => previous(record)&&fn(record);return query;}
      function read() {
        const rows = table === "payments" ? payments : [row];
        return rows.filter(matches).map(record => {if (values) Object.assign(record,values);return {...record};});
      }
      const query = {select:() => query,update(value) {values=value;return query;},
        eq:(name,value) => predicate(record => record[name]===value),
        contains:(name,values) => predicate(record => values.every(value => record[name].includes(value))),
        is:(name,value) => predicate(record => record[name]===value),
        not:(name,operator,value) => {assert.equal(operator,"is");return predicate(record => record[name]!==value);},
        gt:(name,value) => predicate(record => record[name]>value),
        in:(name,values) => predicate(record => values.includes(record[name])),
        maybeSingle:async () => ({data:read()[0]??null}),limit:async () => ({data:read()}),
        then:resolve => resolve({data:read()}),
      };
      return query;
    },
    storage:{from:() => ({
      async list(folder) {return {data:[...files.keys()].filter(path => path.startsWith(`${folder}/`)).map(path => ({name:path.split("/")[1],created_at:new Date().toISOString()}))};},
      async upload(path,data) {files.set(path,data);return {};},
      async download(path) {return files.has(path) ? {data:new Blob([files.get(path)])} : {error:true};},
      async exists(path) {return {data:files.has(path)};},
      async remove(paths) {paths.forEach(path => files.delete(path));return {};},
    })},
    async rpc(name,input) {fulfillment.push({name,input});return {data:"fulfilled"};},
  };
  const sdk = new Stripe(key,{apiVersion:"2025-02-24.acacia"});
  const sessions = new Map();
  const requests = [];
  const stripeLookups = [];
  const stripe = {webhooks:sdk.webhooks,checkout:{sessions:{
    async retrieve(id) {stripeLookups.push(id);return sessions.get(id);},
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
    const substitutions={"@/lib/stripe":{stripe},"@/lib/firmadeal-db":{confirmedUser:async () => user ? {id:user} : null,privateDatabase:() => db,publicDatabase:() => db},"@/lib/adminAuth":{requireAdmin:async () => ({ok:admin,status:403})}};
    const source=readFileSync(new URL(`../src/${path}.ts`,import.meta.url),"utf8");
    const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
    const module={exports:{}};
    const imports = name => substitutions[name] ?? (name.startsWith("@/") ? load(name.slice(2))
      : name.startsWith(".") ? load(posix.join(posix.dirname(path),name)) : requireModule(name));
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
  return {row,sessions,requests,stripeLookups,payments,fulfillment,checkout,webhook,load,
    setUser:next => {user=next;},setAdmin:next => {admin=next;}};
}

test("inline checkout requires a signed-in owner and can switch to a single hosted fallback",async () => {
  const app=fixture();
  app.setUser(null);
  assert.equal((await app.checkout({mode:"embedded"})).status,401);
  app.setUser("10000000-0000-4000-8000-000000000005");
  assert.equal((await app.checkout({mode:"hosted"})).status,404);
  assert.equal((await app.checkout({statusOnly:true})).status,404);
  assert.equal(app.requests.length,0);
  app.setUser(owner);
  assert.equal((await app.checkout({mode:"embedded"})).status,200);
  const embedded=app.row.checkout_session_id;
  const fallback=await app.checkout({mode:"hosted"});
  assert.equal(app.sessions.get(embedded).status,"expired");
  assert.match(fallback.body.url,/^https:\/\/checkout\.stripe\.com\//);
  assert.equal(app.requests[1].params.line_items[0].price_data.unit_amount,8700);
  assert.equal(app.requests[1].params.line_items[0].price_data.currency,"eur");
  assert.deepEqual(await app.checkout({mode:"hosted"}),fallback);
  assert.equal(app.requests.length,2);
  assert.equal([...app.sessions.values()].filter(session=>session.status==="open").length,1);
});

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

test("seller photos are private, validated and linked by version, and immediately stop resolving after unpublishing",async () => {
  const app=fixture();
  const photo="10000000-0000-4000-8000-000000000004";
  const stranger="10000000-0000-4000-8000-000000000005";
  const path=`/api/listing-photos/${listing}`;
  const asset=`${path}/${photo}`;
  const context={params:Promise.resolve({listing})};
  const upload=app.load("app/api/listing-photos/[listing]/route");
  const view=app.load("app/api/listing-photos/[listing]/[image]/route");
  const uploadPhoto=(data) => upload.POST(new Request(`https://firmadeal.test${path}?image=${photo}&revision=${app.row.seller_revision}`,{method:"POST",body:data}),context);
  const commit=(images) => upload.PUT(new Request(`https://firmadeal.test${path}`,
    {method:"PUT",body:JSON.stringify({revision:app.row.seller_revision,images})}),context);
  const read=() => view.GET(new Request(`https://firmadeal.test${asset}`),{params:Promise.resolve({listing,image:photo})});
  const jpg=await sharp({create:{width:70,height:60,channels:3,background:"white"}}).jpeg().withMetadata({orientation:6}).toBuffer();
  app.row.seller_photos_pending=true;
  app.setUser(stranger);
  assert.equal((await uploadPhoto(jpg)).status,404);
  app.setUser(owner);
  assert.equal((await uploadPhoto("not a photograph")).status,415);
  assert.equal((await uploadPhoto(jpg)).status,200);
  await assert.rejects(read,/NEXT_HTTP_ERROR_FALLBACK;404/);
  assert.equal((await commit([`/api/listing-photos/${stranger}/${photo}`])).status,400);
  const ordered=await commit([asset]);
  assert.equal(ordered.status,200);
  const {revision:photoRevision}=await ordered.json();
  assert.equal(photoRevision,app.row.seller_revision);
  assert.equal((await app.checkout({mode:"embedded",revision})).status,409);
  assert.equal((await app.checkout({mode:"embedded",revision:photoRevision})).status,200);
  assert.equal(app.row.seller_photos_pending,false);
  assert.notEqual(app.row.seller_revision,revision);
  const file=await read();
  assert.equal(file.headers.get("Content-Type"),"image/webp");
  assert.match(file.headers.get("Cache-Control"),/no-store/);
  const meta=await sharp(Buffer.from(await file.arrayBuffer())).metadata();
  assert.equal(meta.orientation,undefined);
  assert.equal(meta.width,60);
  app.setUser(null);
  await assert.rejects(read,/NEXT_HTTP_ERROR_FALLBACK;404/);
  Object.assign(app.row,{status:"active",visibility:"public",approved_at:"2026-12-20"});
  assert.equal((await read()).status,200);
  app.row.visibility="private";
  await assert.rejects(read,/NEXT_HTTP_ERROR_FALLBACK;404/);
});

test("paid public edits preserve entitlement and suspend approval until the newest staged photos are reviewed",async () => {
  const app = fixture();
  const expiry = new Date(Date.now()+86_400_000).toISOString();
  const approval = "2026-01-05T00:00:00.000Z";
  const purchase = {paid_at:"2026-01-01T00:00:00.000Z",plan:"test",plan_expires_at:expiry,
    checkout_session_id:"cs_test_existing_paid",stripe_customer_id:"cus_test_existing",stripe_subscription_id:null,
    user_id:owner,successor_id:null,asking_price:500_000};
  Object.assign(app.row,purchase,{status:"active",visibility:"public",approved_at:approval,updated_at:approval,
    title:"Früherer Titel",description:"Frühere Beschreibung",analysis_sections:[]});
  const listingRoute = app.load("app/api/listings/route");
  const review = app.load("app/api/admin/freigaben/route");
  const photoRoute = app.load("app/api/listing-photos/[listing]/route");
  const params = {params:Promise.resolve({listing})};
  const edit = changes => listingRoute.POST(new Request("https://firmadeal.test/api/listings",{
    method:"POST",body:JSON.stringify({edit_mode:"paid",listing_id:listing,seller_revision:revision,title:"Neuer Titel",
      description:"Neue Beschreibung",analysis_sections:["summary","unsupported"],photos_pending:true,...changes}),
  }));
  const approve = (revision,updatedAt) => review.POST(new Request("https://firmadeal.test/api/admin/freigaben",{
    method:"POST",body:JSON.stringify({id:listing,revision,updatedAt}),
  }));
  app.setUser("10000000-0000-4000-8000-000000000005");
  assert.equal((await edit({confirm_public_edit:true})).status,404);
  app.setUser(owner);
  assert.equal((await edit({})).status,400);
  assert.equal(app.row.approved_at,approval);
  const noChanges = await edit({title:app.row.title,description:app.row.description,analysis_sections:[],photos_pending:false});
  assert.equal(noChanges.status,200);
  assert.equal(app.row.approved_at,approval);
  const saved = await edit({confirm_public_edit:true,user_id:"foreign-owner",paid_at:null,plan:"free",visibility:"private",asking_price:1});
  assert.equal(saved.status,200);
  assert.equal(app.row.status,"draft");
  assert.equal(app.row.visibility,"public");
  assert.equal(app.row.approved_at,null);
  assert.deepEqual(app.row.analysis_sections,["summary"]);
  assert.deepEqual(Object.fromEntries(Object.keys(purchase).map(field => [field,app.row[field]])),purchase);
  assert.equal(app.stripeLookups.length,0);
  assert.equal(app.requests.length,0);
  assert.equal((await app.checkout({mode:"embedded",revision:app.row.seller_revision})).status,409);
  assert.equal((await edit({confirm_public_edit:true})).status,409);

  app.setAdmin(true);
  const staged = {revision:app.row.seller_revision,updatedAt:app.row.updated_at};
  assert.equal((await approve(staged.revision,staged.updatedAt)).status,409);
  const photo = "10000000-0000-4000-8000-000000000004";
  const imageURL = `/api/listing-photos/${listing}/${photo}`;
  const jpg = await sharp({create:{width:50,height:50,channels:3,background:"white"}}).jpeg().toBuffer();
  const photoURL = `https://firmadeal.test/api/listing-photos/${listing}?image=${photo}&revision=${staged.revision}`;
  const upload = mode => photoRoute.POST(new Request(`${photoURL}&mode=${mode}`,{method:"POST",body:jpg}),params);
  assert.equal((await upload("draft")).status,409);
  assert.equal((await upload("paid")).status,200);
  const finish = await photoRoute.PUT(new Request(`https://firmadeal.test/api/listing-photos/${listing}`,{method:"PUT",
    body:JSON.stringify({images:[imageURL],revision:staged.revision,mode:"paid"})}),params);
  assert.equal(finish.status,200);
  assert.equal(app.row.seller_photos_pending,false);
  assert.deepEqual(app.row.images,[imageURL]);
  assert.equal((await approve(staged.revision,staged.updatedAt)).status,409);
  assert.equal((await approve(app.row.seller_revision,app.row.updated_at)).status,200);
  assert.equal(app.row.status,"active");
  assert.deepEqual(Object.fromEntries(Object.keys(purchase).map(field => [field,app.row[field]])),purchase);
  assert.equal(app.stripeLookups.length,0);
  assert.equal(app.requests.length,0);

  app.row.plan_expires_at = "2000-01-01T00:00:00Z";
  assert.equal((await edit({confirm_public_edit:true,seller_revision:app.row.seller_revision})).status,409);
});

test("paid private edits preserve visibility and never create a public moderation entry",async () => {
  const app = fixture();
  const expiry = new Date(Date.now()+86_400_000).toISOString();
  Object.assign(app.row,{title:"Privates Inserat",description:"Bisheriger Text",analysis_sections:["summary"],
    approved_at:null,updated_at:null,paid_at:"2026-01-01T00:00:00.000Z",plan_expires_at:expiry});
  const listingRoute = app.load("app/api/listings/route");
  const response = await listingRoute.POST(new Request("https://firmadeal.test/api/listings",{
    method:"POST",body:JSON.stringify({edit_mode:"paid",listing_id:listing,seller_revision:revision,title:app.row.title,
      description:"Überarbeiteter Text",analysis_sections:[],visibility:"public",confirm_public:true}),
  }));
  assert.equal(response.status,200);
  assert.equal(app.row.visibility,"private");
  assert.equal(app.row.approved_at,null);
  assert.equal(app.row.plan_expires_at,expiry);
  assert.deepEqual(app.row.analysis_sections,[]);
  assert.equal(app.requests.length,0);
  assert.equal(app.stripeLookups.length,0);
});

test("seller drafts keep private contacts out of public contact settings and validate inputs", async () => {
  const app = fixture();
  app.row.draft_key = listing;
  const save = data => app.load("app/api/listings/route").POST(new Request("https://www.firmadeal.test/api/listings", {
    method: "POST",
    body: JSON.stringify({
      listing_id: listing, draft_key: listing, seller_revision: revision,
      category: "Produktion", country: "DE", region: "Bayern", title: "Testbetrieb",
      type_of_operation: "unternehmensuebertragung", description: "Betrieb mit laufenden Aufträgen.",
      asking_price: "495000", visibility: "public", confirm_public: true,
      ...data,
    }),
  }));
  assert.equal((await save({contact_email:"invalid"})).status,400);
  assert.equal(app.row.contact_email,undefined);
  assert.equal((await save({phone:"keine Nummer"})).status,400);
  assert.equal(app.row.phone,undefined);
  assert.equal((await save({
    contact_email:" qa@firmadeal.example ", phone:"+49 30 555 0100", show_phone:true,
    asking_price_note:" Maschinen sind enthalten. ", operating_summary:" Wartungsverträge mit Stammkunden. ",
  })).status,200);
  assert.equal(app.row.contact_email,"qa@firmadeal.example");
  assert.equal(app.row.phone,"+49 30 555 0100");
  assert.equal(app.row.asking_price_note,"Maschinen sind enthalten.");
  assert.equal(app.row.operating_summary,"Wartungsverträge mit Stammkunden.");
  assert.equal(app.row.show_phone,false);
  assert.equal(app.row.status,"draft");
});
