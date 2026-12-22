-- For a separate, empty US Supabase project only. Never run on DACH.
begin;
create table public.dealovr_draft (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users,
 market text not null default 'US' check (market='US'),
 body jsonb not null check(jsonb_typeof(body)='object'),
 price_cents bigint check(price_cents>0)
);
alter table public.dealovr_draft enable row level security;
create policy manage_own on public.dealovr_draft for all to authenticated
 using (owner_id=auth.uid()) with check(owner_id=auth.uid());
create table public.dealovr_document (
 id uuid primary key default gen_random_uuid(),
 draft_id uuid not null references public.dealovr_draft,
 owner_id uuid not null default auth.uid() references auth.users,
 object_key text not null unique check(split_part(object_key,'/',1)=owner_id::text)
);
alter table public.dealovr_document enable row level security;
create policy register_document on public.dealovr_document for insert to authenticated
 with check(owner_id=auth.uid() and exists(select from public.dealovr_draft d where d.id=draft_id and d.owner_id=auth.uid()));
create policy read_own on public.dealovr_document for select to authenticated using(owner_id=auth.uid());
create table public.dealovr_grant (
 document_id uuid not null references public.dealovr_document,
 buyer_id uuid not null references auth.users,
 nda_signed_at timestamptz not null,
 approved_at timestamptz not null,
 revoked_at timestamptz,
 primary key(document_id,buyer_id)
);
alter table public.dealovr_grant enable row level security;
-- Only a trusted backend after verifying both NDA evidence and owner action can write grants.
revoke all on public.dealovr_grant from anon, authenticated;
insert into storage.buckets(id,name,public) values ('dealovr-private','dealovr-private',false);
create policy upload_private on storage.objects for insert to authenticated
 with check(bucket_id='dealovr-private' and (storage.foldername(name))[1]=auth.uid()::text);
-- Reads use the trusted server only. Never grant public object access.
commit;
