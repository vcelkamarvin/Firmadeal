-- Keep historical batches intact. Manual releases and automation share this constraint.
create unique index blog_posts_one_berlin_day
on public.blog_posts (((published_at at time zone 'Europe/Berlin')::date))
where published and published_at >= timestamptz '2026-12-22 00:00:00+01';
alter table public.blog_posts add constraint blog_published_requires_date
  check (published is not true or published_at is not null);

create table public.blog_attempts (
  day date not null,
  slot smallint not null check (slot in (1,2)),
  topic_id text not null,
  run_url text not null,
  state text not null default 'started' check (state in ('started','review','published','error')),
  created_at timestamptz not null default now(),
  repairs smallint not null default 0 check (repairs in (0,1)),
  draft jsonb, metadata jsonb, slug text, reason text,
  primary key(day,slot), unique(day,topic_id)
);
alter table public.blog_attempts enable row level security;
revoke all on public.blog_attempts from public, anon, authenticated;
grant select,insert,update on public.blog_attempts to service_role;

create function public.blog_claim(p_day date,p_topic text,p_run text)
returns text language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  perform pg_advisory_xact_lock(457820, p_day - date '2000-01-01');
  if p_day <> (clock_timestamp() at time zone 'Europe/Berlin')::date then
    raise exception 'stale day';
  end if;
  if exists(select from public.blog_posts where published and (published_at at time zone 'Europe/Berlin')::date=p_day)
    then return 'published'; end if;
  select count(*) into n from public.blog_attempts where day=p_day;
  if n>=2 then return 'limit'; end if;
  if exists(select from public.blog_attempts where day=p_day and topic_id=p_topic)
    then return 'duplicate'; end if;
  insert into public.blog_attempts(day,slot,topic_id,run_url) values(p_day,n+1,p_topic,p_run);
  return 'claimed';
end $$;

create function public.blog_release(p_day date,p_topic text,p_post jsonb,p_metadata jsonb)
returns text language plpgsql security invoker set search_path = '' as $$
declare stamp timestamptz;
begin
  perform pg_advisory_xact_lock(457820, p_day - date '2000-01-01');
  stamp := clock_timestamp();
  if p_day <> (stamp at time zone 'Europe/Berlin')::date then raise exception 'stale day'; end if;
  if exists(select from public.blog_posts where published and (published_at at time zone 'Europe/Berlin')::date=p_day)
    then return 'published'; end if;
  if length(p_post->>'slug')>110 or (p_post->>'slug') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'invalid slug';
  end if;
  update public.blog_attempts set state='published',slug=p_post->>'slug',metadata=p_metadata,draft=null
    where day=p_day and topic_id=p_topic and state='started';
  if not found then raise exception 'no claim'; end if;
  insert into public.blog_posts(slug,title,excerpt,content,category,author,reading_time_minutes,published,published_at)
    values(p_post->>'slug',p_post->>'title',p_post->>'excerpt',p_post->>'content',
      p_post->>'category','Firmadeal Redaktion',(p_post->>'reading_time_minutes')::integer,true,stamp);
  return 'inserted';
end $$;
revoke all on function public.blog_claim(date,text,text),public.blog_release(date,text,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.blog_claim(date,text,text),public.blog_release(date,text,jsonb,jsonb) to service_role;
notify pgrst,'reload schema';
