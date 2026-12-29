import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PGlite} from "@electric-sql/pglite";
import {recordSellerFunnel,flushSellerFunnel} from "../src/lib/seller-funnel.ts";
test("seller funnel opt-in, retries, revocation and no identity in events",async()=>{
  const storage=new Map(),requests=[];
  const oldFetch=globalThis.fetch;
  const oldLocal=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{
    get length(){return storage.size;},key:i=>[...storage.keys()][i],getItem:k=>storage.get(k)??null,
    setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)
  }});
  let fail=true;
  globalThis.fetch=async (url,options)=>{
    assert.equal(url,"/api/seller-funnel");assert.equal(options.credentials,"omit");assert.equal(options.referrerPolicy,"no-referrer");
    requests.push(JSON.parse(options.body));
    return {ok:!fail};
  };
  try{
    await recordSellerFunnel("draft-private-key","started");assert.equal(requests.length,0);
    storage.set("cookie_consent","necessary");await recordSellerFunnel("draft-private-key","completed");assert.equal(requests.length,0);
    storage.set("cookie_consent","all");
    await recordSellerFunnel("draft-without-start","completed");assert.equal(requests.length,0);
    await recordSellerFunnel("draft-private-key","started");assert.equal(requests.length,1);
    fail=false;await flushSellerFunnel();assert.equal(requests.length,2);assert.equal(requests[0].token,requests[1].token);
    await Promise.all([recordSellerFunnel("draft-private-key","started"),recordSellerFunnel("draft-private-key","completed"),recordSellerFunnel("draft-private-key","completed")]);
    assert.equal(requests.length,3);assert.notEqual(requests[0].token,requests[2].token);
    for(const request of requests){assert.deepEqual(Object.keys(request).sort(),["consent","event","token"]);assert(!JSON.stringify(request).includes("draft-private-key"));}
    storage.set("cookie_consent","necessary");await flushSellerFunnel();assert.equal(storage.size,1);
    await recordSellerFunnel("draft-private-key","completed");assert.equal(requests.length,3);
  }finally{globalThis.fetch=oldFetch;if(oldLocal)Object.defineProperty(globalThis,"localStorage",oldLocal);else delete globalThis.localStorage;}
});
test("migration rejects invalid events, anonymizes and deduplicates receipts, denies public access",async()=>{
  const db=new PGlite();
  try{
    await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
    await db.exec(readFileSync(new URL("../supabase/migrations/20261229110000_firmadeal_seller_funnel.sql",import.meta.url),"utf8"));
    await db.exec("set role service_role;");
    const a=crypto.randomUUID(),b=crypto.randomUUID();
    await db.query("insert into public.firmadeal_seller_funnel(token,event) values ($1,'started'),($2,'completed') on conflict(token) do nothing",[a,b]);
    await db.query("insert into public.firmadeal_seller_funnel(token,event) values ($1,'started') on conflict(token) do nothing",[a]);
    assert.equal((await db.query("select count(*)::int as n from public.firmadeal_seller_funnel")).rows[0].n,2);
    await assert.rejects(db.query("insert into public.firmadeal_seller_funnel(token,event) values ($1,'other')",[crypto.randomUUID()]));
    await db.exec("reset role; set role anon;");
    await assert.rejects(db.query("select * from public.firmadeal_seller_funnel"));
    await assert.rejects(db.query("insert into public.firmadeal_seller_funnel(token,event) values ($1,'started')",[crypto.randomUUID()]));
  }finally{await db.close();}
});
