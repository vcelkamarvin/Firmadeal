begin;
create table public.successors (
 id uuid primary key default gen_random_uuid(),
 owner uuid unique not null references auth.users on delete cascade,
 revision uuid not null default gen_random_uuid(),
 state text not null default 'draft' check(state in ('draft','published','hidden')),
 consent_at timestamptz,
 sector text not null, country text not null check(country in ('DE','AT','CH')),
 region text not null, lo bigint check(lo>0), hi bigint check(hi>0),
 experience text not null, horizon text not null, intent text not null,
 preserve text not null, management text not null,
 check(lo<=hi), check((state='published')=(consent_at is not null))
);
create index successors_visible on public.successors(consent_at desc,id) where state='published';
create table public.contact_intents(
 requester uuid not null references auth.users on delete cascade,
 target uuid not null references public.successors on delete cascade,
 created_at timestamptz default now(), primary key(requester,target)
);
alter table public.successors enable row level security;
alter table public.contact_intents enable row level security;
revoke all on public.successors,public.contact_intents from public,anon,authenticated;
grant select,insert,update,delete on public.successors,public.contact_intents to service_role;
-- Do not infer consent from old leads. No import.
do $$begin
 if to_regclass('public.buyer_leads') is not null then
 revoke select on public.buyer_leads from public,anon,authenticated;
 end if;
end$$;

create function public.find_successors(s text,c text,r text,low_eur bigint,high_eur bigint,unknown_ok boolean,pg integer)
returns table(id uuid,sector text,country text,region text,lo bigint,hi bigint,experience text,horizon text,intent text,preserve text,management text)
language sql stable security invoker set search_path='' as $$
 select a.id,a.sector,a.country,a.region,a.lo,a.hi,a.experience,a.horizon,a.intent,a.preserve,a.management
 from public.successors a
 where a.state='published' and a.consent_at is not null
 and (s='' or s=a.sector) and (c='' or c=a.country)
 and (r='' or (c=a.country and a.region in ('',r)))
 and ((low_eur is null and high_eur is null)
 or (a.lo is null and a.hi is null and unknown_ok)
 or ((a.lo is not null or a.hi is not null) and (high_eur is null or a.lo is null or a.lo<=high_eur)
 and (low_eur is null or a.hi is null or a.hi>=low_eur)))
 order by a.consent_at desc,a.id limit 13 offset least(10000,greatest(pg,0))*12
$$;
create function public.request_contact(who uuid,profile uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from public.successors where id=profile and owner<>who and state='published' and consent_at is not null for update;
 if not found then return false; end if;
 if (select count(*) from public.contact_intents where requester=who)>=10 then return false; end if;
 insert into public.contact_intents(requester,target) values(who,profile) on conflict do nothing;
 return true;
end $$;
create function public.clear_intents() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.state<>'published' then delete from public.contact_intents where target=old.id; end if;
 return new;
end $$;
create trigger clear_hidden after update on public.successors for each row execute function public.clear_intents();
revoke all on function public.clear_intents(),public.request_contact(uuid,uuid),public.find_successors(text,text,text,bigint,bigint,boolean,integer) from public,anon,authenticated;
grant execute on function public.clear_intents(),public.request_contact(uuid,uuid),public.find_successors(text,text,text,bigint,bigint,boolean,integer) to service_role;
commit;
