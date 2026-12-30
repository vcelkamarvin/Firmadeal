import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import ts from "typescript";

const requireModule = createRequire(import.meta.url);
const profile = "10000000-0000-4000-8000-000000000022";
const example = "dccb8115-130a-42e5-b517-000000000001";
const message = {sender_email:"owner@example.invalid",message:"Mein vertraulicher Betrieb",offer_amount:"900000"};

// Route + notification handler under test. Isolate all external writes and sends.
function fixture() {
  const calls = [], sent = [], tasks = [];
  let row, verified = true, outcome;
  const db = {
    async rpc(name,input) {
      assert.equal(name,"firmadeal_submit_successor_inquiry");
      calls.push(input);
      row = {recipient_id:input.p_successor?"account":null,example_id:input.p_example,
        sender_email:input.p_email,message:input.p_message,offer_amount:input.p_offer,currency:"EUR"};
      return {data:outcome ?? (row.recipient_id?"buyer":"team")};
    },
    from(name) {
      assert.equal(name,"firmadeal_successor_inquiries");
      const chain = {select:()=>chain,eq:()=>chain,is:()=>chain,
        maybeSingle:async()=>({data:row}),update:values=>{Object.assign(row,values);return chain;}};
      return chain;
    },
    auth:{admin:{async getUserById(id) {
      assert.equal(id,"account");
      return {data:{user:{email:"buyer@example.invalid",email_confirmed_at:verified?new Date():null}}};
    }}},
  };
  const stubs = {
    "next/server":{NextResponse:Response,after:fn=>tasks.push(fn)},
    "@/lib/firmadeal-db":{privateDatabase:()=>db},
    "@/lib/firmadeal-inquiry-mail":{},
    "@/lib/firmadeal-capi":{confirmedReceipt:async()=>undefined},
    resend:{Resend:class {emails={send:async (email,options)=>{sent.push({email,options});return {};}};}},
  };
  function load(path) {
    const source=readFileSync(new URL("../src/"+path+".ts",import.meta.url),"utf8");
    const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
    const value={};
    const imports=name=>stubs[name] ?? (name.startsWith("@/")?load(name.slice(2)):requireModule(name));
    new Function("require","exports","process",code)(imports,value,{env:{
      SUPABASE_SERVICE_ROLE_KEY:"test-only",VERCEL_ENV:"production",RESEND_API_KEY:"test-only",
    }});
    return value;
  }
  const {POST} = load("app/api/inquiries/route");
  const submit = body => POST(new Request("https://firmadeal.test/api/inquiries",{
    method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body),
  }));
  return {calls,sent,submit,finish:()=>tasks.shift()(),unverify:()=>{verified=false;},
    marked:()=>Boolean(row.sent_at),respond:v=>{outcome=v;}};
}

test("a buyer notification links to the private inbox and contains no sender data",async()=>{
  const f=fixture();
  const response=await f.submit({...message,successor_id:profile,recipient_id:"ignored"});
  assert.deepEqual(await response.json(),{ok:true,delivery:"buyer"});
  assert.equal(f.calls[0].p_successor,profile);
  assert.equal(f.calls[0].p_example,null);
  assert.equal(f.calls[0].p_offer,900000);
  await f.finish();
  assert.equal(f.sent[0].email.to,"buyer@example.invalid");
  assert.doesNotMatch(JSON.stringify(f.sent[0].email),/owner@|900000|vertraulicher/);
  assert.match(f.sent[0].email.text,/konto\?bereich=nachrichten/);
  assert.ok(f.marked());
  f.unverify();
  await f.submit({...message,successor_id:profile});
  await f.finish();
  assert.equal(f.sent.length,1);
  assert.equal(f.marked(),false);
});

test("only known illustrative profiles are routed to Firmadeal and destinations cannot be combined",async()=>{
  const f=fixture();
  for(const payload of [
    {example_id:profile},{example_id:example,successor_id:profile},{listing_id:profile,successor_id:profile},
    {successor_id:profile,website:"spam"},{successor_id:profile,offer_amount:"-100"},
    {successor_id:profile,sender_email:""},{successor_id:profile,sender_phone:"abcde12345"},
  ]) assert.equal((await f.submit({...message,...payload})).status,400);
  assert.equal(f.calls.length,0);
  assert.deepEqual(await (await f.submit({...message,example_id:example})).json(),{ok:true,delivery:"team"});
  await f.finish();
  assert.equal(f.sent[0].email.to,"info@firmadeal.de");
  assert.equal(f.sent[0].email.replyTo,message.sender_email);
  assert.match(f.sent[0].email.text,/Mein vertraulicher Betrieb/);
  assert.match(f.sent[0].email.text,/kaufgesuche\/beispiele\//);
  for (const [result,code] of [["limited",429],["unavailable",404],["invalid",400],["team",503]]) {
    f.respond(result);
    assert.equal((await f.submit({...message,successor_id:profile})).status,code);
  }
  assert.equal(f.sent.length,1);
});
