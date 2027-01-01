-- US seller guide only: aggregate counts of actions, not unique visitors or conversion attribution.
create table public.fd_us_guide_events (
  day date not null default ((now() at time zone 'UTC')::date),
  variant text not null check (variant in ('paid','free')),
  event text not null check (event = 'page_view' or (variant='paid' and event='checkout_open') or (variant='free' and event='free_request')),
  hits bigint not null default 1,
  primary key (day,variant,event)
);
alter table public.fd_us_guide_events enable row level security;
revoke all on public.fd_us_guide_events from public,anon,authenticated;
grant select,insert,update on public.fd_us_guide_events to service_role;
create function public.fd_us_guide_event(v text,e text) returns void language sql set search_path = '' as $$
  insert into public.fd_us_guide_events(variant,event) values (v,e)
  on conflict(day,variant,event) do update set hits=public.fd_us_guide_events.hits+1;
$$;
revoke all on function public.fd_us_guide_event(text,text) from public,anon,authenticated;
grant execute on function public.fd_us_guide_event(text,text) to service_role;
