-- Only server-side service_role may access this funnel. No newsletter or seller-account writes.
create table public.fd_book_leads (
  id uuid primary key default gen_random_uuid(),
  variant text not null check(variant in ('free','paid')),
  email text not null,
  seller boolean not null,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  token_hash text unique,
  confirmed_at timestamptz,
  consent_version text not null default 'de-v1'
);
create index fd_book_date on public.fd_book_leads(created_at);
create table public.fd_book_hits (
 day date not null default ((now() at time zone 'Europe/Berlin')::date),
 variant text not null check(variant in ('free','paid')),
 views bigint not null default 1,
 primary key(day,variant)
);
create table public.fd_book_limits (
 bucket text primary key, until_at timestamptz not null, hits integer not null
);
alter table public.fd_book_hits enable row level security;
alter table public.fd_book_leads enable row level security;
alter table public.fd_book_limits enable row level security;
revoke all on public.fd_book_hits,public.fd_book_leads,public.fd_book_limits from public,anon,authenticated;
grant select,insert,update,delete on public.fd_book_hits,public.fd_book_leads,public.fd_book_limits to service_role;
create function public.fd_book_visit(v text) returns void language sql set search_path = '' as $$
 insert into public.fd_book_hits(variant) values(v) on conflict(day,variant)
 do update set views=public.fd_book_hits.views+1;
$$;
create function public.fd_book_allow(ip_key text,email_key text) returns boolean language plpgsql set search_path = '' as $$
declare n int;
begin
 delete from public.fd_book_limits where until_at < now();
 delete from public.fd_book_leads where (created_at < now()-interval '2 days' and variant='paid' and confirmed_at is null)
 or (created_at < now()-interval '30 days' and variant='free');
 insert into public.fd_book_limits values('ip-'||ip_key,now()+interval '1 hour',1)
 on conflict(bucket) do update set hits=public.fd_book_limits.hits+1 returning hits into n;
 if n>6 then return false; end if;
 insert into public.fd_book_limits values('email-'||email_key,now()+interval '1 hour',1)
 on conflict(bucket) do update set hits=public.fd_book_limits.hits+1 returning hits into n;
 return n<=3;
end;$$;
revoke all on function public.fd_book_allow(text,text),public.fd_book_visit(text) from public,anon,authenticated;
grant execute on function public.fd_book_allow(text,text),public.fd_book_visit(text) to service_role;
