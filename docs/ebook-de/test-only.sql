-- Apply only to an isolated Supabase test project. No scheduled jobs.
begin;
create schema fd_book;
revoke all on schema fd_book from public, anon, authenticated;
create table fd_book.orders (
  id text primary key check (id ~ '^[0-9a-f]{64}$'),
  session text unique not null check (session like 'cs_test_%'),
  cents integer not null check (cents>0),
  intent text unique,
  state text not null default 'pending' check (state in ('pending','failed','paid','revoked','used')),
  deadline timestamptz,
  created_at timestamptz default now()
);
create table fd_book.processed(event text primary key, created_at timestamptz default now());
create table fd_book.counts (
  day date default (now() at time zone 'Europe/Berlin')::date,
  stage text check (stage in ('visit','sample','checkout','purchase')),
  total bigint not null default 1,primary key(day,stage)
);
alter table fd_book.orders enable row level security;
alter table fd_book.processed enable row level security;
alter table fd_book.counts enable row level security;

create function public.fd_book_test(action text, payload jsonb)
returns text language plpgsql security definer set search_path = '' as $$
declare
  target text:=payload->>'id';
  rec fd_book.orders%rowtype;
  metric text;
begin
  if action='version' then
    return 'fd-de-test.3';
  elsif action in ('visit','sample') then
    metric:=action;
  elsif action='open' then
    insert into fd_book.orders(id,session,cents)
      values(target,payload->>'session',(payload->>'cents')::integer)
      on conflict (id) do nothing;
    if not found then
      if not exists(select 1 from fd_book.orders where id=target and session=payload->>'session'
          and cents=(payload->>'cents')::integer and state in ('pending','failed')) then
        raise exception 'checkout conflict';
      end if;
      return 'duplicate';
    end if;
    metric:='checkout';
  else
    select * into rec from fd_book.orders where id=target for update;
    if not found then return 'missing'; end if;
    if action in ('read','claim','intent') then
      if rec.state<>'paid' then return rec.state; end if;
      if rec.deadline is null or rec.deadline<=clock_timestamp() then return 'expired'; end if;
      if action='claim' then
        update fd_book.orders set state='used' where id=target;
        return 'granted';
      end if;
      if action='intent' then return rec.intent; end if;
      return 'paid';
    end if;
    if action not in ('pay','fail','revoke','decline') or
       ((action not in ('revoke','decline') or payload ? 'session') and
         rec.session is distinct from payload->>'session') or
       (action='pay' and rec.cents is distinct from (payload->>'cents')::integer) or
       (action<>'fail' and (payload->>'intent' is null or
         (rec.intent is not null and rec.intent<>payload->>'intent'))) then
      raise exception 'invalid event';
    end if;
    insert into fd_book.processed(event) values(payload->>'event') on conflict do nothing;
    if not found then return 'duplicate'; end if;
    -- Refund/dispute wins, even before a delayed completion or after consumption.
    if action='revoke' then
      update fd_book.orders set state='revoked', intent=payload->>'intent',deadline=null where id=target;
    elsif action in ('fail','decline') and rec.state='pending' then
      update fd_book.orders set state='failed' where id=target;
    elsif action='pay' and rec.state in ('pending','failed') then
      update fd_book.orders set state='paid',intent=payload->>'intent',deadline=now()+interval '24 hours' where id=target;
      metric:='purchase';
    end if;
  end if;
  if metric is not null then
    insert into fd_book.counts(stage) values(metric)
      on conflict(day,stage) do update set total=fd_book.counts.total+1;
  end if;
  return 'ok';
end $$;
revoke all on function public.fd_book_test(text,jsonb) from public,anon,authenticated;
grant execute on function public.fd_book_test(text,jsonb) to service_role;
commit;
