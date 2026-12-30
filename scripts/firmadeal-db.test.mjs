import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const owner = "10000000-0000-4000-8000-000000000001";
const buyer = "10000000-0000-4000-8000-000000000002";
const other = "10000000-0000-4000-8000-000000000003";
const listing = "10000000-0000-4000-8000-000000000004";
const lead = "10000000-0000-4000-8000-000000000005";

async function setup() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create schema storage;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
    create table public.listings(id uuid primary key,user_id uuid,status text,is_example boolean,
      plan_expires_at timestamptz,title text,description text,category text,region text,country text,
      type_of_operation text,price_confidential boolean,asking_price bigint,employees integer,
      annual_revenue bigint,created_at timestamptz,updated_at timestamptz,plan text,plan_price integer,
      stripe_customer_id text, images text[], inquiries_count integer);
    create table public.buyer_leads(email text,name text,buyer_type text,branchen text[],regionen text[],
      budget_min bigint,budget_max bigint,note text,source text);
    create table public.payments(id uuid default gen_random_uuid(),user_id uuid,listing_id uuid,stripe_session_id text unique,
      stripe_payment_intent text,amount integer,plan text,status text,created_at timestamptz default now());
    create table public.inquiries(id uuid primary key default gen_random_uuid(),listing_id uuid not null references public.listings on delete cascade,
      sender_email text not null,sender_name text not null,message text not null,created_at timestamptz default now());
    create table public.profiles(id uuid,is_admin boolean,full_name text,company_name text,phone text);
    create function public.activate_listing_after_payment(uuid,text,timestamptz,text,text,boolean)
      returns integer language sql as 'select 1';
    create function public.clear_trial_after_payment(text) returns integer language sql as 'select 1';
    create function public.expire_listing_on_subscription_deleted(text) returns integer language sql as 'select 1';
    create function public.get_listing_for_webhook(text) returns integer language sql as 'select 1';
    create function public.get_listing_seller_email(uuid) returns integer language sql as 'select 1';
    create function public.get_listing_user_id(uuid) returns integer language sql as 'select 1';
    create function public.pause_listing_on_payment_failed(text) returns integer language sql as 'select 1';
    create function public.increment_listing_views(uuid) returns integer language sql as 'select 1';
    grant select on public.listings to anon; grant insert,update on public.profiles to authenticated;
    grant usage on schema auth to service_role;

  `);
  for (const name of ["20261220215738_nachfolge_release","20261220221008_lock_down_marketplace","20261220223606_business_photos","20261220232119_original_listing_archive","20261221000331_seller_media","20261221000334_archive_review","20261221000338_public_analysis_sections","20261221000759_v2_operational_funnel","20261222151100_firmadeal_listing_inquiries","20261222151200_firmadeal_inquiry_counter","20261229214500_buyer_review","20261230220000_reply_notifications"]) {
    await db.exec(await readFile(new URL(`../supabase/migrations/${name}.sql`,import.meta.url),"utf8"));
  }
  return db;
}

test("durable submissions, explicit public visibility, one paid entitlement and two-party reply",async () => {
  const db = await setup();
  const query = async (sql, params = []) => (await db.query(sql,params)).rows;
  try {
    await query("insert into auth.users values ($1,'owner@example.invalid',now()),($2,'buyer@example.invalid',now()),($3,'other@example.invalid',now())",[owner,buyer,other]);
    await query("insert into listings(id,user_id,status,is_example,title,visibility,checkout_session_id,country,region,type_of_operation,price_confidential,asking_price) values ($1,$2,'draft',false,'Synthetischer Betrieb','private','synthetic-session','DE','Bayern','unternehmensuebertragung',true,700000)",[listing,owner]);
    const leadArgs = [lead,"lead@example.invalid","Testperson","operator",["Handwerk"],["Bayern"],null,null,"Privater Test"];
    await query("select firmadeal_submit_lead($1,$2,$3,$4,$5,$6,$7,$8,$9)",leadArgs);
    await query("select firmadeal_submit_lead($1,$2,$3,$4,$5,$6,$7,$8,$9)",leadArgs);
    assert.equal((await query("select * from buyer_leads")).length,1);
    assert.equal((await query("select * from firmadeal_mail_outbox")).length,1);

    const [profile] = await query("insert into firmadeal_successors(user_id,role,sector,region,profession,currency,private_note) values ($1,'operator','Handwerk','Bayern','Fachkraft','EUR','Privater Test') returning id",[buyer]);
    await query("update listings set analysis_sections=array['questions'] where id=$1",[listing]);
    assert.equal((await query("select * from firmadeal_public_analysis_sections")).length,0);
    assert.deepEqual(await query("select * from firmadeal_public_successors"),[]);
    // A legacy submission cannot skip moderation. Editing invalidates a decision already in flight.
    const [first] = await query("update firmadeal_successors set visibility='public',confirmed_at=now(),published_at=now() where id=$1 returning *",[profile.id]);
    assert.equal(first.visibility,"pending");
    assert.equal(first.published_at,null);
    assert.deepEqual(await query("select * from firmadeal_public_successors"),[]);
    const [edited] = await query("update firmadeal_successors set months=12 where id=$1 returning review_revision",[profile.id]);
    const approve = revision => query("update firmadeal_successors set visibility='public',published_at=now() where id=$1 and review_revision=$2 and visibility='pending' returning id",[profile.id,revision]);
    assert.deepEqual(await approve(first.review_revision),[]);
    assert.deepEqual(await approve(edited.review_revision),[profile]);
    assert.deepEqual(await approve(edited.review_revision),[]);
    const [changed] = await query("update firmadeal_successors set region='Berlin' where id=$1 returning review_revision",[profile.id]);
    assert.deepEqual(await query("select * from firmadeal_public_successors"),[]);
    await query("update firmadeal_successors set visibility='private' where id=$1",[profile.id]);
    assert.deepEqual(await approve(changed.review_revision),[]);
    const [submitted] = await query("update firmadeal_successors set region='Bayern',visibility='pending' where id=$1 returning review_revision",[profile.id]);
    assert.deepEqual(await approve(submitted.review_revision),[profile]);
    assert.equal((await query("select * from firmadeal_public_successors")).length,1);
    assert.equal(Object.hasOwn((await query("select * from firmadeal_public_successors"))[0],"private_note"),false);

    const paid = [listing,"synthetic-session","synthetic-payment",null,8700,owner,false];
    assert.equal((await query("select firmadeal_fulfil_checkout($1,$2,$3,$4,$5,$6,$7) as outcome",paid))[0].outcome,"fulfilled");
    assert.equal((await query("select firmadeal_fulfil_checkout($1,$2,$3,$4,$5,$6,$7) as outcome",paid))[0].outcome,"recorded");
    assert.equal((await query("select * from payments")).length,1);
    assert.equal((await query("select * from firmadeal_public_listings")).length,0);
    const args = [owner,listing,profile.id,"Ich möchte einen Betrieb vorstellen."];
    const [started] = await query("select firmadeal_contact($1,$2,$3,$4) as thread",args);
    assert.ok(started.thread);
    assert.equal((await query("select firmadeal_contact($1,$2,$3,$4) as thread",args))[0].thread,started.thread);
    assert.equal((await query("select firmadeal_reply($1,$2,'reply','Fremde Nachricht.') as ok",[other,started.thread]))[0].ok,false);
    assert.equal((await query("select firmadeal_reply($1,$2,'reply','Vielen Dank. Gerne sprechen wir.') as ok",[buyer,started.thread]))[0].ok,true);
    assert.equal((await query("select * from firmadeal_messages")).length,2);
    assert.deepEqual(await query("select account_id from firmadeal_mail_outbox where template='thread_notice' order by dedupe_key"),[{account_id:owner},{account_id:buyer}]);
    await query("insert into firmadeal_messages(thread_id,author_id,body,created_at) select thread_id,author_id,body,created_at from firmadeal_messages where author_id=$1",[buyer]);
    assert.equal((await query("select * from firmadeal_mail_outbox where dedupe_key like 'reply:%'")).length,1);
    assert.equal((await query("select state from firmadeal_threads"))[0].state,"accepted");

    await query("update firmadeal_successors set confirmed_at=now()-interval '91 days' where id=$1",[profile.id]);
    const originalPhotos = ["https://storage.example.invalid/listing-images/betrieb.jpg"];
    await query("update listings set images=$2 where id=$1",[listing,originalPhotos]);
    assert.deepEqual(await query("select images from firmadeal_public_listings"),[]);
    await query("update listings set status='active',visibility='public',approved_at=now() where id=$1",[listing]);
    const [business] = await query("select * from firmadeal_public_listings");
    assert.equal(business.asking_price,null);
    assert.deepEqual(business.images,originalPhotos);
    assert.deepEqual((await query("select analysis_sections from firmadeal_public_analysis_sections"))[0].analysis_sections,["questions"]);
    assert.equal(Object.hasOwn(business,"user_id"),false);
    assert.equal((await query("select * from firmadeal_atlas()")).length,16);
    await query("insert into firmadeal_searches(user_id,filters,alert_frequency) values($1,'{}','daily')",[buyer]);
    assert.deepEqual((await query("select found_ids from firmadeal_due_searches()"))[0]?.found_ids,[listing]);
    await query("update firmadeal_searches set alert_matches=array[$1::uuid] where user_id=$2",[listing,buyer]);
    assert.equal((await query("select * from firmadeal_due_searches()")).length,0);
    await query("update listings set plan_expires_at=now()-interval '1 second' where id=$1",[listing]);
    assert.deepEqual(await query("select images from firmadeal_public_listings"),[]);
    await query("update listings set plan_expires_at=now()+interval '1 day' where id=$1",[listing]);
    await db.exec("set role anon");
    assert.equal((await query("select * from firmadeal_public_successors")).length,0);
    assert.equal((await query("select * from firmadeal_public_listings")).length,1);
    assert.equal((await query("select has_table_privilege('anon','public.listings','select') as ok"))[0].ok,false);
    assert.equal((await query("select has_table_privilege('anon','public.firmadeal_messages','select') as ok"))[0].ok,false);
    assert.equal((await query("select has_function_privilege('anon','public.get_listing_seller_email(uuid)','execute') as ok"))[0].ok,false);
    assert.equal((await query("select has_column_privilege('authenticated','public.profiles','is_admin','update') as ok"))[0].ok,false);
  } finally {await db.close();}
});

test("former public examples remain readable through the archive only",async()=>{
  const db = await setup();
  const id = "10000000-0000-4000-8000-000000000022";
  const draft = "10000000-0000-4000-8000-000000000023";
  const newer = "10000000-0000-4000-8000-000000000024";
  try {
    await db.query("insert into listings(id,status,visibility,created_at,is_example,category,description,price_confidential,asking_price,images) values ($1,'active','public','2026-05-01',true,'handwerk','Kontakt: help@example.invalid',true,700000,array['https://storage.example.invalid/original.jpg']),($2,'draft','public','2026-05-01',false,'Handwerk','Privat',false,700000,null),($3,'active','public','2026-12-01',true,'Handwerk','Späteres Beispiel',false,700000,null)",[id,draft,newer]);
    await db.exec("set role anon");
    const {rows:[row]} = await db.query("select * from firmadeal_public_listing_archive");
    assert.equal(row.id,id);
    assert.deepEqual(row.images,["https://storage.example.invalid/original.jpg"]);
    assert.equal(row.category,"Handwerk");
    assert.equal(row.description,null);
    assert.equal(row.asking_price,null);
    assert.equal(Object.hasOwn(row,"user_id"),false);
    assert.equal((await db.query("select * from firmadeal_public_listing_archive")).rows.length,1);
    assert.equal((await db.query("select * from firmadeal_public_listings")).rows.length,0);
    assert.equal((await db.query("select has_table_privilege('anon','public.listings','select') as ok")).rows[0].ok,false);
  } finally {await db.close();}
});

test("archive confirmation is bound to the owner, current listing version and paid entitlement", async () => {
  const db = await setup();
  const query = async (sql, params = []) => (await db.query(sql,params)).rows;
  const initial = "2026-05-01T10:00:00Z";
  const edited = "2026-05-02T10:00:00Z";
  try {
    await query("insert into auth.users values ($1,'seller@example.invalid',now()),($2,'admin@example.invalid',now()),($3,'buyer@example.invalid',now())",[owner,other,buyer]);
    await query("insert into listings(id,user_id,status,is_example,title,description,visibility,country,type_of_operation,created_at,updated_at,plan_expires_at) values ($1,$2,'active',true,'Archivtest','Synthetischer Text','public','DE','unternehmensuebertragung',$3,$3,now()+interval '1 day')",[listing,owner,initial]);
    const confirm = async (actor, version) => (await query("select firmadeal_confirm_archive($1,$2,$3) as result",[listing,actor,version]))[0].result;
    const activate = async (stamp) => (await query("select firmadeal_activate_archive($1,$2,$3) as result",[listing,other,stamp]))[0].result;
    const confirmation = async () => (await query("select confirmed_at::text from firmadeal_archive_reviews"))[0].confirmed_at;
    assert.equal(await confirm(buyer,initial),"unavailable");
    assert.equal(await confirm(owner,initial),"confirmed");
    assert.equal(await activate(await confirmation()),"entitlement");
    await query("update listings set paid_at=now(),updated_at=$2 where id=$1",[listing,edited]);
    assert.equal(await activate(await confirmation()),"unavailable");
    assert.equal(await confirm(owner,edited),"confirmed");
    const stamp = await confirmation();
    assert.equal(await activate(stamp),"activated");
    assert.equal(await activate(stamp),"activated");
    assert.equal((await query("select id from firmadeal_public_listing_archive")).length,0);
    assert.equal((await query("select id from firmadeal_public_listings")).length,1);
    const args = [buyer,listing,"Ich möchte den Betrieb übernehmen."];
    const contact = async () => (await query("select firmadeal_contact($1,$2,null,$3) as id",args))[0].id;
    const conversation = await contact();
    assert.ok(conversation);
    assert.equal(await contact(),conversation);
    assert.equal((await query("select * from firmadeal_messages")).length,1);
    await query("update firmadeal_threads set created_at=now()-interval '8 days' where id=$1",[conversation]);
    assert.equal((await query("select firmadeal_reply($1,$2,'reply','Gerne besprechen wir die Übergabe.') as ok",[owner,conversation]))[0].ok,true);
    await query("update firmadeal_messages set created_at=now()-interval '6 days' where thread_id=$1 and author_id=$2",[conversation,owner]);
    const [funnel] = await query("select * from firmadeal_operational_funnel(now()-interval '30 days',now()+interval '1 day')");
    assert.equal(Number(funnel.buyer_enquiries),1);
    assert.equal(Number(funnel.mature_buyer_enquiries),1);
    assert.equal(Number(funnel.replied_in_seven_days),1);
    assert.equal(Number(funnel.archive_reactivations),1);
    assert.equal((await query("select has_table_privilege('anon','public.firmadeal_archive_reviews','select') as ok"))[0].ok,false);
    assert.equal((await query("select has_function_privilege('authenticated','public.firmadeal_confirm_archive(uuid,uuid,timestamptz)','execute') as ok"))[0].ok,false);
  } finally { await db.close(); }
});

test("guest listing enquiries are private, idempotent and routed by listing status", async () => {
  const db = await setup();
  const query = async (sql, params = []) => (await db.query(sql,params)).rows;
  const archive = "10000000-0000-4000-8000-000000000006";
  const draft = "10000000-0000-4000-8000-000000000007";
  const key = "a".repeat(64);
  try {
    await query("insert into auth.users values ($1,'seller@example.invalid',now())",[owner]);
    await query(`insert into listings(id,user_id,status,is_example,title,visibility,approved_at,country,created_at)
      values ($1,$2,'active',false,'Aktuell','public',now(),'CH',now()),
        ($3,$2,'active',true,'Archiv','public',null,'DE','2026-05-01'),
        ($4,$2,'draft',false,'Entwurf','private',null,'DE',now())`,[listing,owner,archive,draft]);
    const submit = async (...params) => (await query("select firmadeal_submit_listing_inquiry($1,$2,$3,$4,$5,$6,$7,$8) as result",params))[0].result;
    const activeArgs = [buyer,listing,"Bieter@example.invalid",""," +41 44 555 01 23",450000,"Ist der Betrieb noch verfügbar?",key];
    assert.equal(await submit(...activeArgs),"active");
    assert.equal(await submit(...activeArgs),"active");
    assert.equal(await submit(...activeArgs.map((v,i)=>i===6 ? "Andere Anfrage" : v)),"invalid");
    assert.equal(await submit(other,draft,"Bieter@example.invalid","",null,null,"Diese Nachricht darf nicht gespeichert werden.",key),"unavailable");
    assert.equal(await submit(other,archive,"","",null,420000,"",key),"invalid");
    assert.equal(await submit(other,archive,"","","+49 30 555 0234",420000,"",key),"archive");
    assert.equal(await submit(lead,archive,"check@example.invalid","",null,null,"Ist der Betrieb verfügbar?",key),"archive");

    const saved = await query("select sender_email,sender_phone,offer_amount,offer_currency,inquiry_type from inquiries order by id");
    assert.equal(saved.length,3);
    const [counts] = await query("select (select inquiries_count from listings where id=$1) as active, (select inquiries_count from listings where id=$2) as archive",[listing,archive]);
    assert.deepEqual(counts,{active:1,archive:2});
    assert.deepEqual(saved[0],{sender_email:"Bieter@example.invalid",sender_phone:" +41 44 555 01 23",offer_amount:450000,offer_currency:"CHF",inquiry_type:"listing_contact"});
    assert.equal(saved[1].inquiry_type,"archive_interest");
    assert.equal(saved[1].offer_currency,"EUR");
    assert.equal(saved[2].offer_currency,null);
    assert.deepEqual(await query("select account_id,address,template,inquiry_id from firmadeal_mail_outbox order by inquiry_id"),[
      {account_id:owner,address:"",template:"listing_inquiry",inquiry_id:buyer},
      {account_id:null,address:"",template:"listing_inquiry",inquiry_id:other},
      {account_id:null,address:"",template:"listing_inquiry",inquiry_id:lead},
    ]);
    await query("update listings set status='expired' where id=$1",[listing]);
    assert.equal(await submit(...activeArgs),"active");
    assert.equal(await submit(owner,listing,"late@example.invalid","",null,null,"Ist der Betrieb noch verfügbar?",key),"unavailable");
    for (const role of ["anon","authenticated"]) {
      const [access] = await query(`select has_table_privilege($1,'public.inquiries','select') as read,
        has_table_privilege($1,'public.inquiries','insert') as write,
        has_function_privilege($1,'public.firmadeal_submit_listing_inquiry(uuid,uuid,text,text,text,bigint,text,text)','execute') as call`,[role]);
      assert.deepEqual(access,{read:false,write:false,call:false});
    }
  } finally {await db.close();}
});

test("guest offers go to an approved buyer's private inbox or to the team for illustrative requests", async () => {
  const db = await setup();
  const query = async (sql, params = []) => (await db.query(sql,params)).rows;
  try {
    await db.exec(await readFile(new URL("../supabase/migrations/20261230210000_successor_inquiries.sql",import.meta.url),"utf8"));
    await query("insert into auth.users values ($1,'buyer@example.invalid',now())",[buyer]);
    await query(`insert into firmadeal_successors(id,user_id,role,sector,region,profession,currency,visibility)
      values ($1,$2,'operator','Handwerk','Schweiz','Meister','CHF','pending')`,[lead,buyer]);
    const submit = async (...params) => (await query("select firmadeal_submit_successor_inquiry($1,$2,$3,$4,$5,$6,$7,$8) as result",params))[0].result;
    const args = [owner,lead,null,"","+41 00 555 0111",410000,"","a".repeat(64)];
    assert.equal(await submit(...args),"unavailable");
    await query("update firmadeal_successors set visibility='public',published_at=now() where id=$1",[lead]);
    await query("set role service_role");
    assert.equal(await submit(...args),"buyer");
    assert.equal(await submit(...args),"buyer");
    await query("reset role");
    assert.equal(await submit(...args.with(5,350000)),"invalid");
    assert.equal(await submit(...args.with(0,other).with(4,"")),"invalid");
    assert.equal(await submit(...args.with(0,other).with(2,listing)),"invalid");
    assert.equal(await submit(other,null,listing,"guest@example.invalid","",null,"Kaufinteresse","b".repeat(64)),"team");
    assert.deepEqual(await query("select recipient_id,successor_id,example_id,currency from firmadeal_successor_inquiries order by id"),[
      {recipient_id:buyer,successor_id:lead,example_id:null,currency:"CHF"},
      {recipient_id:null,successor_id:null,example_id:listing,currency:"EUR"},
    ]);
    for (let n=1;n<=5;n++) {
      const result=await submit(...args.with(0,"20000000-0000-4000-8000-00000000000"+n).with(4,"41005550111"));
      assert.equal(result,n===5?"limited":"buyer");
    }
    await query("update firmadeal_successors set visibility='private' where id=$1",[lead]);
    assert.equal(await submit(...args.with(0,listing)),"unavailable");
    for (const role of ["anon","authenticated"]) {
      assert.equal((await query("select has_table_privilege($1,'public.firmadeal_successor_inquiries','select,insert,update,delete') as ok",[role]))[0].ok,false);
      assert.equal((await query("select has_function_privilege($1,'public.firmadeal_submit_successor_inquiry(uuid,uuid,uuid,text,text,bigint,text,text)','execute') as ok",[role]))[0].ok,false);
    }
    await query("delete from firmadeal_successors where id=$1",[lead]);
    assert.equal((await query("select id from firmadeal_successor_inquiries")).length,1);
  } finally { await db.close(); }
});
