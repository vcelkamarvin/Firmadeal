-- Only expose owner-approved section names for an otherwise public listing.
create view public.firmadeal_public_analysis_sections with (security_barrier = true) as
select p.id, l.analysis_sections
from public.firmadeal_public_listings p
join public.listings l using (id)
where cardinality(l.analysis_sections) > 0;

revoke all on public.firmadeal_public_analysis_sections from public, anon, authenticated;
grant select on public.firmadeal_public_analysis_sections to anon, authenticated, service_role;
