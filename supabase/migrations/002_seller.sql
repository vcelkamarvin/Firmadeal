begin;
create table public.seller_orders(
 id uuid primary key default gen_random_uuid(),
 owner uuid not null references auth.users on delete cascade,
 revision uuid not null unique default gen_random_uuid(),
 fields jsonb not null, public_data jsonb,
 state text not null default 'draft' check(state in ('draft','checkout','paid')),
 session_id text unique, approved_at timestamptz, paid_at timestamptz,
 created_at timestamptz not null default now()
);
create unique index seller_open on public.seller_orders(owner) where state <> 'paid';
alter table public.seller_orders enable row level security;
revoke all on public.seller_orders from public,anon,authenticated;
grant select,insert,update on public.seller_orders to service_role;

-- Idempotent receipt and publication in one transaction. No browser RPC.
create function public.settle_seller_order(order_key uuid,account_key uuid,version_key uuid,session_key text,result text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare r public.seller_orders; p jsonb;
begin
 select * into r from public.seller_orders where id=order_key and owner=account_key for update;
 if not found then return false; end if;
 if r.revision<>version_key then return result='retry'; end if;
 if r.session_id is distinct from session_key or session_key is null or r.approved_at is null then return false; end if;
 if r.state='paid' then return true; end if;
 if r.state<>'checkout' or r.public_data is null then return false; end if;
 if result='retry' then
 update public.seller_orders set state='draft',session_id=null,approved_at=null,revision=gen_random_uuid() where id=r.id;
 return true;
 end if;
 if result is distinct from 'paid' then return false; end if;
 p:=r.public_data;
 update public.seller_orders set state='paid',paid_at=now() where id=r.id;
 insert into public.listings(id,user_id,status,type_of_operation,category,city,region,country,title,description,employees,asking_price,price_confidential,plan_expires_at)
 values(r.id,r.owner,'active','unternehmensuebertragung',p->>'category',p->>'city',p->>'region',p->>'country',p->>'title',p->>'description',(p->>'employees')::integer,(p->>'asking_price')::bigint,(p->>'price_confidential')::boolean,now()+interval '365 days');
 return true;
end $$;
revoke all on function public.settle_seller_order(uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.settle_seller_order(uuid,uuid,uuid,text,text) to service_role;
grant select,insert,update on public.listings to service_role;

-- Private base rows. Restrictive policy also handles additional permissive policies.
drop policy if exists "Anyone can read active listings" on public.listings;
create policy seller_private on public.listings as restrictive for select to authenticated using(auth.uid()=user_id);
revoke all on public.listings from public,anon,authenticated;
grant select,delete,update(status) on public.listings to authenticated;
create policy seller_toggle on public.listings as restrictive for update to authenticated
 using (auth.uid()=user_id and status in ('active','paused') and (plan_expires_at is null or plan_expires_at>now()))
 with check(auth.uid()=user_id and status in ('active','paused'));
-- Intentionally owner-executed: expose ONLY these columns of active listings.
create view public.public_listings with (security_barrier=true) as
 select id,status,type_of_operation,category,city,region,country,title,description,
 case when price_confidential=false then asking_price end as asking_price,price_confidential,
 annual_revenue,ebitda,employees,founded_year,business_model,competition,assets_included,reason_for_sale,
 status_business,show_phone,images,featured,views_count,created_at,updated_at,
 (to_jsonb(l)->>'is_example')::boolean as is_example,
 (to_jsonb(l)->>'transferability_score')::integer as transferability_score
 from public.listings l where status='active';
revoke all on public.public_listings from public,anon,authenticated;
grant select on public.public_listings to anon,authenticated,service_role;

do $$
declare f regprocedure;
begin
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname in ('activate_listing_after_payment','get_listing_seller_email','get_listing_for_webhook','clear_trial_after_payment','expire_listing_on_subscription_deleted','pause_listing_on_payment_failed')
 loop
 execute format('revoke execute on function %s from public,anon,authenticated',f);
 execute format('grant execute on function %s to service_role',f);
 end loop;
end $$;
commit;
