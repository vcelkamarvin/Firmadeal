-- DACH anonymous event receipts, independent tokens, no user/listing identifiers.
-- Apply only after review. Count daily events, not unique people.
create table public.firmadeal_seller_funnel (
  token uuid primary key,
  event text not null check (event in ('started','completed')),
  day date not null default (timezone('utc',now())::date)
);
alter table public.firmadeal_seller_funnel enable row level security;
revoke all on public.firmadeal_seller_funnel from public, anon, authenticated;
grant select,insert on public.firmadeal_seller_funnel to service_role;
create index firmadeal_seller_funnel_day_idx on public.firmadeal_seller_funnel(day,event);
-- Operator query (use aligned reporting windows; events can span days):
-- select day, count(*) filter (where event='started') as started,
-- count(*) filter (where event='completed') as completed
-- from public.firmadeal_seller_funnel group by day order by day;
-- No automated cleanup/deployment in this patch. Review retention before release.
