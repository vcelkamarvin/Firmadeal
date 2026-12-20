begin;
-- Existing deployments may grant column access in addition to table privileges.
do $$
declare cols text;
begin
 if to_regclass('public.buyer_leads') is not null then
  select string_agg(quote_ident(attname),',') into cols from pg_attribute
   where attrelid='public.buyer_leads'::regclass and attnum>0 and not attisdropped;
  alter table public.buyer_leads enable row level security;
  revoke all on public.buyer_leads from public,anon,authenticated;
  execute format('revoke all (%s) on public.buyer_leads from public,anon,authenticated',cols);
  grant insert on public.buyer_leads to service_role;
 end if;
end $$;

-- A legacy signed event is evidence for reconciliation only. No listing mutation.
create table public.checkout_review(
 event_id text primary key, session_id text not null, kind text not null,
 live boolean not null, payment_status text not null, amount_total bigint, currency text,
 received_at timestamptz not null default now(), resolved_at timestamptz
);
create index checkout_review_open on public.checkout_review(received_at) where resolved_at is null;
-- One durable local settlement record per order/session. No user/contact payload.
create table public.seller_receipts(
 order_id uuid primary key, session_id text unique not null,
 amount_cents integer not null, currency text not null, settled_at timestamptz not null,
 test_mode boolean not null
);
alter table public.checkout_review enable row level security;
alter table public.seller_receipts enable row level security;
revoke all on public.checkout_review,public.seller_receipts from public,anon,authenticated;
grant select,insert on public.checkout_review,public.seller_receipts to service_role;
create function public.record_seller_receipt() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 -- The only permitted v2 flow is test mode, fixed at 8700 EUR cents.
 insert into public.seller_receipts values(new.id,new.session_id,8700,'eur',new.paid_at,true);
 return new;
end $$;
revoke all on function public.record_seller_receipt() from public,anon,authenticated;
grant execute on function public.record_seller_receipt() to service_role;
create trigger seller_receipt after update of state on public.seller_orders
 for each row when (new.state='paid' and old.state='checkout') execute function public.record_seller_receipt();
-- Abort if this isn't a clean staging database. Do not guess historical receipts.
do $$begin
 if exists(select 1 from public.seller_orders where state='paid') then
 raise exception 'Reconcile existing receipts before migration'; end if;
end$$;

-- Old private bookmarks never become visible to another account by migration.
alter table public.contact_intents add column ticket uuid not null unique default gen_random_uuid(),
 add column requested_at timestamptz,
 add column decision text not null default 'pending' check(decision in ('pending','accepted','declined'));
create index contact_target on public.contact_intents(target,requested_at desc);
create or replace function public.request_contact(who uuid,profile uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(who::text,0));
 perform 1 from public.successors where id=profile and owner<>who and state='published' and consent_at is not null for update;
 if not found then return false; end if;
 if exists(select 1 from public.contact_intents where requester=who and target=profile and requested_at is not null) then return true; end if;
 if (select count(*) from public.contact_intents where requester=who and requested_at is not null)>=10 then return false; end if;
 insert into public.contact_intents(requester,target,requested_at) values(who,profile,now())
 on conflict(requester,target) do update set requested_at=now() where public.contact_intents.requested_at is null;
 return true;
end $$;
create function public.contact_box(actor uuid,pg integer)
returns table(ticket uuid,incoming boolean,sector text,country text,region text,requested_at timestamptz,decision text)
language sql stable security invoker set search_path='' as $$
 select i.ticket,s.owner=actor,s.sector,s.country,s.region,i.requested_at,i.decision
 from public.contact_intents i join public.successors s on s.id=i.target
 where (s.owner=actor or i.requester=actor) and i.requested_at is not null
 and s.state='published' and s.consent_at is not null
 order by i.requested_at desc,i.ticket limit 21 offset least(10000,greatest(pg,0))*20
$$;
create function public.decide_contact(actor uuid,request_id uuid,answer text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if answer='withdraw' then
 delete from public.contact_intents where ticket=request_id and requester=actor;
 return found;
 end if;
 if answer not in ('accepted','declined') or answer is null then return false; end if;
 update public.contact_intents i set decision=answer from public.successors s
 where i.ticket=request_id and i.target=s.id and s.owner=actor and s.state='published'
 and s.consent_at is not null and i.requested_at is not null and i.decision='pending';
 return found;
end $$;
revoke all on function public.contact_box(uuid,integer),public.decide_contact(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.contact_box(uuid,integer),public.decide_contact(uuid,uuid,text) to service_role;
commit;
