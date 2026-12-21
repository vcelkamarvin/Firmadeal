create table public.firmadeal_archive_reviews (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  listing_version timestamptz not null,
  confirmed_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id) on delete set null,
  activated_at timestamptz
);
alter table public.firmadeal_archive_reviews enable row level security;
revoke all on public.firmadeal_archive_reviews from public, anon, authenticated;
grant select on public.firmadeal_archive_reviews to service_role;

create function public.firmadeal_confirm_archive(p_listing uuid, p_owner uuid, p_version timestamptz)
returns text language plpgsql security definer set search_path = '' as $$
declare
  l public.listings;
begin
  select * into l from public.listings where id = p_listing and user_id = p_owner for update;
  if not found or l.updated_at is distinct from p_version
     or not exists (select 1 from public.firmadeal_public_listing_archive where id = p_listing)
     or not exists (select 1 from auth.users where id = p_owner and email_confirmed_at is not null) then
    return 'unavailable';
  end if;
  insert into public.firmadeal_archive_reviews(listing_id, owner_id, listing_version)
    values (p_listing, p_owner, p_version)
    on conflict (listing_id) do update set owner_id = excluded.owner_id,
      listing_version = excluded.listing_version, confirmed_at = excluded.confirmed_at, reviewed_by = null
    where public.firmadeal_archive_reviews.activated_at is null;
  return 'confirmed';
end $$;

create function public.firmadeal_activate_archive(p_listing uuid, p_admin uuid, p_confirmed_at timestamptz)
returns text language plpgsql security definer set search_path = '' as $$
declare
  l public.listings;
  r public.firmadeal_archive_reviews;
begin
  select * into l from public.listings where id = p_listing for update;
  if not found then return 'unavailable'; end if;
  select * into r from public.firmadeal_archive_reviews where listing_id = p_listing for update;
  if not found then return 'owner'; end if;
  if r.activated_at is not null then return 'activated'; end if;
  if p_admin is null or not exists (select 1 from auth.users where id = p_admin and email_confirmed_at is not null)
     or r.owner_id is distinct from l.user_id or r.listing_version is distinct from l.updated_at
     or r.confirmed_at is distinct from p_confirmed_at or r.confirmed_at < now() - interval '30 days'
     or not exists (select 1 from auth.users where id = l.user_id and email_confirmed_at is not null)
     or not exists (select 1 from public.firmadeal_public_listing_archive where id = p_listing and description is not null)
  then return 'unavailable'; end if;
  if l.paid_at is null or l.plan_expires_at is null or l.plan_expires_at <= now() then
    return 'entitlement';
  end if;
  if l.type_of_operation is null or l.type_of_operation not in
    ('vollstaendige_uebertragung','unternehmensuebertragung','anteilsuebertragung','unternehmensverpachtung')
  then return 'operation'; end if;

  update public.listings set is_example = false, approved_at = now(), updated_at = now() where id = p_listing;
  update public.firmadeal_archive_reviews set activated_at = now(), reviewed_by = p_admin where listing_id = p_listing;
  return 'activated';
end $$;

revoke execute on function public.firmadeal_confirm_archive(uuid,uuid,timestamptz) from public, anon, authenticated;
revoke execute on function public.firmadeal_activate_archive(uuid,uuid,timestamptz) from public, anon, authenticated;
grant execute on function public.firmadeal_confirm_archive(uuid,uuid,timestamptz) to service_role;
grant execute on function public.firmadeal_activate_archive(uuid,uuid,timestamptz) to service_role;
