-- Additive tables for explicitly published search profiles and verified account activity.
alter table public.buyer_leads add column if not exists request_id uuid unique;

create table public.firmadeal_successors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users on delete cascade,
  role text not null check (role in ('operator','strategic','investor','lease')),
  sector text not null,
  region text not null,
  profession text not null,
  years integer check (years between 0 and 80),
  months integer check (months between 1 and 120),
  budget_min bigint check (budget_min > 0),
  budget_max bigint check (budget_max > 0),
  currency text not null check (currency in ('EUR','CHF')),
  private_note text not null default '' check (char_length(private_note) <= 2000),
  visibility text not null default 'private' check (visibility in ('private','public')),
  published_at timestamptz,
  confirmed_at timestamptz not null default now(),
  check (budget_max is null or budget_min is null or budget_max >= budget_min),
  check (visibility <> 'public' or published_at is not null)
);

create view public.firmadeal_public_successors with (security_barrier = true) as
select id, role, sector, region, profession, years, months, budget_min, budget_max, currency, confirmed_at
from public.firmadeal_successors
where visibility = 'public' and published_at is not null
  and confirmed_at > now() - interval '90 days';

alter table public.firmadeal_successors enable row level security;
revoke all on public.firmadeal_successors from public, anon, authenticated;
grant select,insert,update,delete on public.firmadeal_successors to service_role;
revoke all on public.firmadeal_public_successors from public, anon, authenticated;
grant select on public.firmadeal_public_successors to anon, authenticated, service_role;
create index firmadeal_successor_search on public.firmadeal_successors (confirmed_at desc, id) where visibility = 'public';

alter table public.listings add column if not exists visibility text not null default 'public'
  check (visibility in ('private','public'));
alter table public.listings add column if not exists approved_at timestamptz;
alter table public.listings add column if not exists draft_key uuid;
create unique index firmadeal_listing_draft_key on public.listings(user_id, draft_key) where draft_key is not null;
alter table public.listings add column if not exists successor_id uuid references public.firmadeal_successors on delete set null;
alter table public.listings add column if not exists checkout_session_id text;
alter table public.listings add column if not exists paid_at timestamptz;
alter table public.listings add column if not exists revenue_range text;
alter table public.listings add column if not exists employees_range text;
alter table public.listings add column if not exists ebitda_range text;

create view public.firmadeal_public_listings with (security_barrier = true) as
select id, title, description, category, region, country, type_of_operation,
  case when price_confidential is not true then asking_price end as asking_price,
  employees_range, revenue_range, created_at, updated_at
from public.listings where status = 'active' and visibility = 'public'
  and approved_at is not null and is_example is not true
  and (plan_expires_at is null or plan_expires_at > now());

revoke all on public.firmadeal_public_listings from public, anon, authenticated;
grant select on public.firmadeal_public_listings to anon, authenticated, service_role;

create table public.firmadeal_favourites (
  user_id uuid not null references auth.users on delete cascade,
  listing_id uuid not null references public.listings on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, listing_id)
);
create table public.firmadeal_searches (
  user_id uuid not null references auth.users on delete cascade,
  filters jsonb not null,
  created_at timestamptz not null default now(),
  primary key(user_id, filters)
);
create table public.firmadeal_threads (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings on delete cascade,
  owner_id uuid not null references auth.users on delete cascade,
  buyer_id uuid not null references auth.users on delete cascade,
  initiator_id uuid not null references auth.users on delete cascade,
  state text not null default 'pending' check (state in ('pending','accepted','declined','blocked')),
  shared_title text not null,
  created_at timestamptz not null default now(),
  unique(listing_id,buyer_id),
  check (buyer_id <> owner_id and initiator_id in (owner_id,buyer_id))
);
create table public.firmadeal_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.firmadeal_threads on delete cascade,
  author_id uuid not null references auth.users on delete cascade,
  body text not null check (char_length(body) between 10 and 2000),
  created_at timestamptz not null default now()
);
create index firmadeal_messages_thread on public.firmadeal_messages(thread_id,created_at,id);
create index firmadeal_threads_owner on public.firmadeal_threads(owner_id,created_at desc);
create index firmadeal_threads_buyer on public.firmadeal_threads(buyer_id,created_at desc);

create table public.firmadeal_mail_outbox (
  id uuid primary key default gen_random_uuid(),
  dedupe_key text not null unique,
  account_id uuid references auth.users on delete cascade,
  address text not null,
  template text not null check (template in ('buyer_receipt','thread_notice')),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

alter table public.firmadeal_favourites enable row level security;
alter table public.firmadeal_searches enable row level security;
alter table public.firmadeal_threads enable row level security;
alter table public.firmadeal_messages enable row level security;
alter table public.firmadeal_mail_outbox enable row level security;
revoke all on public.firmadeal_favourites, public.firmadeal_searches,
  public.firmadeal_threads, public.firmadeal_messages, public.firmadeal_mail_outbox
  from public, anon, authenticated;
grant select,insert,update,delete on public.firmadeal_favourites, public.firmadeal_searches,
  public.firmadeal_threads, public.firmadeal_messages, public.firmadeal_mail_outbox to service_role;

create function public.firmadeal_submit_lead(p_request uuid, p_email text, p_name text,
  p_role text, p_sectors text[], p_regions text[], p_min bigint, p_max bigint, p_note text)
returns void language plpgsql set search_path = '' as $$
begin
  insert into public.buyer_leads(request_id,email,name,buyer_type,branchen,regionen,budget_min,budget_max,note,source)
  values(p_request,p_email,p_name,p_role,p_sectors,p_regions,p_min,p_max,p_note,'kaeufer')
  on conflict(request_id) do nothing;
  if found then
    insert into public.firmadeal_mail_outbox(dedupe_key,address,template)
    values('buyer:' || p_request,p_email,'buyer_receipt');
  end if;
end $$;

create function public.firmadeal_contact(p_actor uuid, p_listing uuid, p_successor uuid, p_body text)
returns uuid language plpgsql set search_path = '' as $$
declare
  l public.listings;
  buyer uuid;
  thread uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_actor::text, 0));
  select * into l from public.listings where id = p_listing and is_example is not true;
  if not found then return null; end if;
  if p_successor is not null then
    if l.user_id <> p_actor or l.paid_at is null or l.plan_expires_at <= now() then return null; end if;
    select user_id into buyer from public.firmadeal_successors s
    join public.firmadeal_public_successors v on v.id = s.id where s.id = p_successor;
  else
    if not exists(select 1 from public.firmadeal_public_listings where id=p_listing) then return null; end if;
    buyer := p_actor;
  end if;
  if buyer is null or buyer = l.user_id then return null; end if;
  select id into thread from public.firmadeal_threads where listing_id = p_listing and buyer_id = buyer;
  if found then return thread; end if;
  if (select count(*) from public.firmadeal_threads where initiator_id = p_actor
      and created_at > now() - interval '24 hours') >= 10 then return null; end if;
  insert into public.firmadeal_threads(listing_id,owner_id,buyer_id,initiator_id,shared_title)
  values(p_listing,l.user_id,buyer,p_actor,case when l.visibility = 'public' and l.approved_at is not null
    then l.title else 'Vertraulicher Betrieb' end)
  on conflict(listing_id,buyer_id) do nothing returning id into thread;
  if thread is null then
    select id into thread from public.firmadeal_threads where listing_id = p_listing and buyer_id = buyer;
  else
    insert into public.firmadeal_messages(thread_id,author_id,body) values(thread,p_actor,p_body);
    insert into public.firmadeal_mail_outbox(dedupe_key,account_id,address,template)
    values('thread:' || thread, case when p_actor = buyer then l.user_id else buyer end,'','thread_notice');
  end if;
  return thread;
end $$;

create function public.firmadeal_reply(p_actor uuid, p_thread uuid, p_action text, p_body text)
returns boolean language plpgsql set search_path = '' as $$
declare t public.firmadeal_threads;
begin
  select * into t from public.firmadeal_threads
    where id = p_thread and p_actor in (owner_id,buyer_id) for update;
  if not found or t.state in ('blocked','declined') then return false; end if;
  if p_action = 'block' then
    update public.firmadeal_threads set state='blocked' where id=p_thread;
    return true;
  end if;
  if t.state = 'pending' and p_actor = t.initiator_id then return false; end if;
  if p_action = 'decline' and t.state = 'pending' then
    update public.firmadeal_threads set state='declined' where id=p_thread;
    return true;
  end if;
  if p_action <> 'reply' then return false; end if;
  if (select count(*) from public.firmadeal_messages where thread_id = p_thread
      and author_id = p_actor and created_at > now() - interval '1 minute') >= 5 then return false; end if;
  if t.state = 'pending' then
    update public.firmadeal_threads set state='accepted' where id=p_thread;
  end if;
  insert into public.firmadeal_messages(thread_id,author_id,body) values(p_thread,p_actor,p_body);
  return true;
end $$;

revoke all on function public.firmadeal_submit_lead(uuid,text,text,text,text[],text[],bigint,bigint,text),
  public.firmadeal_contact(uuid,uuid,uuid,text), public.firmadeal_reply(uuid,uuid,text,text)
  from public, anon, authenticated;
grant execute on function public.firmadeal_submit_lead(uuid,text,text,text,text[],text[],bigint,bigint,text),
  public.firmadeal_contact(uuid,uuid,uuid,text), public.firmadeal_reply(uuid,uuid,text,text) to service_role;

-- Record payment and grant entitlement in a single transaction.
create function public.firmadeal_fulfil_checkout(p_listing uuid, p_session text,
  p_intent text, p_customer text, p_amount integer, p_user uuid, p_legacy boolean)
returns text language plpgsql set search_path = '' as $$
declare l public.listings;
begin
  select * into l from public.listings where id = p_listing for update;
  if not found or p_amount < 0 or p_amount > 8700 or not p_legacy and
      (p_user is distinct from l.user_id or p_session is distinct from l.checkout_session_id) then return 'invalid'; end if;
  if exists(select 1 from public.payments where stripe_session_id = p_session and listing_id = p_listing) then return 'recorded'; end if;
  if l.paid_at is not null then return 'duplicate'; end if;
  insert into public.payments(user_id,listing_id,stripe_session_id,stripe_payment_intent,amount,plan,status)
  values(l.user_id,p_listing,p_session,p_intent,p_amount,'test','completed');
  update public.listings set paid_at=now(), plan='test', plan_price=p_amount, stripe_customer_id=p_customer,
    status=case when p_legacy and draft_key is null then 'active' else status end,
    plan_expires_at=now()+interval '365 days'
  where id=p_listing;
  return 'fulfilled';
end $$;

revoke all on function public.firmadeal_fulfil_checkout(uuid,text,text,text,integer,uuid,boolean)
  from public, anon, authenticated;
grant execute on function public.firmadeal_fulfil_checkout(uuid,text,text,text,integer,uuid,boolean) to service_role;

create function public.firmadeal_atlas()
returns table(region text, businesses bigint, successors bigint, median bigint, priced bigint)
language sql stable set search_path = '' as $$
  with regions(region) as (values ('Schleswig-Holstein'),('Hamburg'),('Niedersachsen'),('Bremen'),('Nordrhein-Westfalen'),
    ('Hessen'),('Rheinland-Pfalz'),('Baden-Württemberg'),('Bayern'),('Saarland'),('Berlin'),('Brandenburg'),
    ('Mecklenburg-Vorpommern'),('Sachsen'),('Sachsen-Anhalt'),('Thüringen')),
  offers as (
    select l.region, count(*) as n,
      count(l.asking_price) filter(where l.type_of_operation in ('vollstaendige_uebertragung','unternehmensuebertragung')) as prices,
      (percentile_disc(0.5) within group (order by l.asking_price)
        filter(where l.type_of_operation in ('vollstaendige_uebertragung','unternehmensuebertragung')))::bigint as mid
    from public.firmadeal_public_listings l where l.country='DE'
      and l.type_of_operation in ('vollstaendige_uebertragung','unternehmensuebertragung','anteilsuebertragung','unternehmensverpachtung')
    group by l.region
  ), searches as (select s.region,count(*) as n from public.firmadeal_public_successors s group by s.region)
  select r.region,coalesce(o.n,0),coalesce(s.n,0),case when o.prices >= 10 then o.mid end,coalesce(o.prices,0)
  from regions r left join offers o on r.region=o.region left join searches s on r.region=s.region
$$;

revoke all on function public.firmadeal_atlas() from public;
grant execute on function public.firmadeal_atlas() to anon,authenticated,service_role;

alter table public.firmadeal_searches add column alert_frequency text not null default 'off'
  check (alert_frequency in ('off','daily','weekly'));
alter table public.firmadeal_searches add column last_alert_at timestamptz;
alter table public.firmadeal_searches add column alert_matches uuid[] not null default '{}';

create function public.firmadeal_due_searches()
returns table(user_id uuid, filters jsonb, found_ids uuid[])
language sql stable set search_path = '' as $$
  select s.user_id,s.filters,matched.ids
  from public.firmadeal_searches s
  cross join lateral (
    select array_agg(item.id order by item.id) ids from (
      select l.id from public.firmadeal_public_listings l
      where l.type_of_operation in ('vollstaendige_uebertragung','unternehmensuebertragung','anteilsuebertragung','unternehmensverpachtung')
        and not(l.id=any(s.alert_matches))
        and (nullif(s.filters->>'q','') is null or l.title ilike '%' || (s.filters->>'q') || '%'
          or l.description ilike '%' || (s.filters->>'q') || '%')
        and (nullif(s.filters->>'sector','') is null or l.category=s.filters->>'sector')
        and (nullif(s.filters->>'region','') is null or
          (case s.filters->>'region' when 'Ganz Deutschland' then l.country='DE'
            when 'Österreich' then l.country='AT' when 'Schweiz' then l.country='CH'
            else l.country='DE' and l.region=s.filters->>'region' end))
        and (s.filters->>'max' is null or nullif(s.filters->>'region','') is null or
          (l.asking_price <= (s.filters->>'max')::bigint and l.type_of_operation in ('vollstaendige_uebertragung','unternehmensuebertragung')))
      order by l.updated_at desc,l.id
      limit 25
    ) item
  ) matched
  where matched.ids is not null and s.alert_frequency in ('daily','weekly')
    and (s.last_alert_at is null or s.last_alert_at <= now() -
      (case s.alert_frequency when 'weekly' then interval '7 days' else interval '24 hours' end))
  order by coalesce(s.last_alert_at,s.created_at)
  limit 15
$$;

revoke all on function public.firmadeal_due_searches() from public, anon, authenticated;
grant execute on function public.firmadeal_due_searches() to service_role;

create function public.firmadeal_monthly_report(p_begin timestamptz, p_end timestamptz)
returns table(paid bigint, gross bigint, partial_refunds bigint, full_refunds bigint,
  published bigint, introductions bigint, conversations bigint, mature_paid bigint, mature_converted bigint)
language sql stable set search_path = '' as $$
  with orders as (
    select p.listing_id,p.amount,p.status,p.created_at
    from public.payments p where p.created_at >= p_begin and p.created_at < p_end
  ), matured as (
    select o.*
    from orders o where o.created_at <= now()-interval '30 days' and o.amount > 0 and o.status='completed'
  )
  select
    (select count(distinct listing_id) from orders where amount > 0 and status='completed'),
    (select coalesce(sum(amount),0) from orders where status in ('completed','partially_refunded','refunded')),
    (select count(*) from orders where status='partially_refunded'),
    (select count(*) from orders where status='refunded'),
    (select count(*) from public.listings where approved_at >= p_begin and approved_at < p_end),
    (select count(*) from public.firmadeal_threads where created_at >= p_begin and created_at < p_end),
    (select count(*) from public.firmadeal_threads t where t.created_at >= p_begin and t.created_at < p_end
      and exists(select 1 from public.firmadeal_messages m where m.thread_id=t.id and m.author_id<>t.initiator_id)),
    (select count(distinct listing_id) from matured),
    (select count(distinct listing_id) from matured o where exists (
      select 1 from public.firmadeal_threads t
      join public.firmadeal_messages m on t.id=m.thread_id and m.author_id<>t.initiator_id
      where t.listing_id=o.listing_id and t.created_at >= o.created_at and m.created_at <= o.created_at+interval '30 days'
    ))
$$;

revoke all on function public.firmadeal_monthly_report(timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.firmadeal_monthly_report(timestamptz,timestamptz) to service_role;
