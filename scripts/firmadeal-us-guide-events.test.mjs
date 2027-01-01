import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUSGuideEvent } from '../src/lib/us-guide-events.ts';
test('US funnel accepts only allowed variant/action pairs and rejects all extra data',()=>{
 for(const [variant,event] of [['paid','page_view'],['free','page_view'],['paid','checkout_open'],['free','free_request']]) assert.deepEqual(parseUSGuideEvent({variant,event}),{variant,event});
 for(const x of [null,[],{variant:'free',event:'checkout_open'},{variant:'paid',event:'free_request'},{variant:'paid',event:'page_view',email:'synthetic@example.invalid'},{variant:'paid',event:'page_view',id:'identifier'},{variant:'de',event:'page_view'}]) assert.equal(parseUSGuideEvent(x),null);
});

test('US aggregate migration increments only day/variant/event and denies anonymous writes',async()=>{
 const {PGlite}=await import('@electric-sql/pglite');const {readFile}=await import('node:fs/promises');
 const db=new PGlite();
 try {
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  await db.exec(await readFile('supabase/migrations/20261229101500_fd_us_guide_events.sql','utf8'));
  await db.exec("set role service_role; select public.fd_us_guide_event('paid','page_view'); select public.fd_us_guide_event('paid','page_view'); select public.fd_us_guide_event('free','page_view'); select public.fd_us_guide_event('free','free_request'); reset role;");
  const {rows}=await db.query('select variant,event,hits::int from public.fd_us_guide_events order by variant,event');
  assert.deepEqual(rows,[{variant:'free',event:'free_request',hits:1},{variant:'free',event:'page_view',hits:1},{variant:'paid',event:'page_view',hits:2}]);
  const cols=await db.query("select column_name from information_schema.columns where table_schema='public' and table_name='fd_us_guide_events' order by column_name");
  assert.deepEqual(cols.rows.map(r=>r.column_name),['day','event','hits','variant']);
  await db.exec('set role anon');await assert.rejects(db.exec("select public.fd_us_guide_event('paid','page_view')"),/permission denied/i);
 } finally {await db.close();}
});
