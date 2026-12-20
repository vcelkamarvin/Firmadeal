begin;
-- V2 only. The paid marker and first publication are written in one transaction.
create function public.recent_offers()
returns table(id uuid, category text, region text, country text, published_at timestamptz, asking_price bigint)
language sql stable security invoker set search_path='' as $$
 select l.id,l.category,l.region,l.country,o.paid_at,
 case when l.price_confidential=false and o.public_data->>'price_confidential'='false'
 and l.asking_price::text=o.public_data->>'asking_price' then l.asking_price::bigint end
 from public.listings l
 join public.seller_orders o on o.id=l.id and o.owner=l.user_id
 join public.seller_receipts r on r.order_id=o.id and r.session_id=o.session_id
 where l.status='active' and l.plan_expires_at>now()
 and coalesce(to_jsonb(l)->>'is_example','false')='false'
 and coalesce(to_jsonb(l)->>'is_demo','false')='false'
 and to_jsonb(l)->>'archived_at' is null
 and o.state='paid' and o.approved_at<=o.paid_at and o.paid_at<=now()
 and l.created_at=o.paid_at and r.settled_at=o.paid_at and not r.test_mode
 and r.amount_cents>0 and r.currency='eur'
 and l.category=o.public_data->>'category' and l.region=o.public_data->>'region'
 and l.country=o.public_data->>'country'
 order by o.paid_at desc,l.id limit 3
$$;
revoke all on function public.recent_offers() from public,anon,authenticated;
grant execute on function public.recent_offers() to service_role;
commit;
