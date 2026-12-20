begin;
-- Local candidate only. Keep the prior RPC available through rollback.
create function public.filter_successors(timing text,plan_type text,leadership text,s text,c text,r text,low_eur bigint,high_eur bigint,unknown_ok boolean,pg integer)
returns table(id uuid,sector text,country text,region text,lo bigint,hi bigint,experience text,horizon text,intent text,preserve text,management text)
language sql stable security invoker set search_path='' as $$
 select a.id,a.sector,a.country,a.region,a.lo,a.hi,a.experience,a.horizon,a.intent,a.preserve,a.management
 from public.successors a
 where a.state='published' and a.consent_at is not null
 and (timing='' or timing=a.horizon) and (plan_type='' or plan_type=a.intent)
 and (leadership='' or leadership=a.management)
 and (s='' or s=a.sector) and (c='' or c=a.country)
 and (r='' or (c=a.country and a.region in ('',r)))
 and ((low_eur is null and high_eur is null)
 or (a.lo is null and a.hi is null and unknown_ok)
 or ((a.lo is not null or a.hi is not null) and (high_eur is null or a.lo is null or a.lo<=high_eur)
 and (low_eur is null or a.hi is null or a.hi>=low_eur)))
 order by a.consent_at desc,a.id limit 13 offset least(10000,greatest(pg,0))*12
$$;
revoke all on function public.filter_successors(text,text,text,text,text,text,bigint,bigint,boolean,integer) from public,anon,authenticated;
grant execute on function public.filter_successors(text,text,text,text,text,text,bigint,bigint,boolean,integer) to service_role;

-- No payment authority on return. The signed retry branch clears the session.
alter table public.seller_orders add column retry_needed boolean not null default false;
create function public.retry_notice() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 new.retry_needed := old.state='checkout' and new.state='draft';
 return new;
end $$;
revoke all on function public.retry_notice() from public,anon,authenticated;
create trigger retry_notice before update on public.seller_orders for each row execute function public.retry_notice();

-- No user keys, values or request data. Test receipts stay separate from live revenue.
create view public.preview_metrics with (security_invoker=true) as
 select 'verified_paid' as metric,count(*) as total from public.seller_receipts where test_mode
 union all select 'successor_published',count(*) from public.successors where state='published' and consent_at is not null
 union all select 'successor_match',count(*) from public.contact_intents where decision='accepted' and requested_at is not null;
revoke all on public.preview_metrics from public,anon,authenticated;
grant select on public.preview_metrics to service_role;
commit;
