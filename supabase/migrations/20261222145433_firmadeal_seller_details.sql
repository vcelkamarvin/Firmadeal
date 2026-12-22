alter table public.listings
  add column contact_email text check (char_length(contact_email) <= 254),
  add column asking_price_note text check (char_length(asking_price_note) <= 600),
  add column operating_summary text check (char_length(operating_summary) <= 1000);

-- Existing joins are gated by the public listing projection and its approval rules.
-- Neither the seller's email nor the phone column is part of this view.
create or replace view public.firmadeal_public_analysis_sections with (security_barrier = true) as
select p.id, l.analysis_sections,
  case when l.price_confidential is not true and p.asking_price is not null then l.asking_price_note end as asking_price_note,
  l.operating_summary
from public.firmadeal_public_listings p
join public.listings l using (id)
where cardinality(l.analysis_sections) > 0
  or (l.price_confidential is not true and p.asking_price is not null and l.asking_price_note is not null)
  or l.operating_summary is not null;

revoke all on public.firmadeal_public_analysis_sections from public, anon, authenticated;
grant select on public.firmadeal_public_analysis_sections to anon, authenticated, service_role;
