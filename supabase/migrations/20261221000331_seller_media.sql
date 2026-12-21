-- Stage seller uploads privately and bind the final ordered image list to a draft version.
alter table public.listings add column if not exists seller_revision uuid not null default gen_random_uuid();
alter table public.listings add column if not exists seller_photos_pending boolean not null default false;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-draft-photos', 'listing-draft-photos', false, 3500000, array['image/webp'])
on conflict (id) do update set public = false, file_size_limit = 3500000, allowed_mime_types = array['image/webp'];

alter table public.listings add column if not exists analysis_sections text[] not null default '{}';
