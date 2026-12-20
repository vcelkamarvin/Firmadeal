-- Read-only archive of the original May 2026 public examples.
-- It does not activate the listings or expose owner, contact or payment fields.
create view public.firmadeal_public_listing_archive with (security_barrier = true) as
select l.id, l.title,
  case when coalesce(l.description,'') ~* '(@|https?://|www\.|tel\.|telefon|mobil:|e-mail|[+][0-9]([ .()/:-]*[0-9]){6,})'
       then null else l.description end as description,
  coalesce(known.name,l.category) as category, nullif(l.region,'') as region, l.country, l.type_of_operation,
  case when l.price_confidential is not true then l.asking_price end as asking_price,
  l.employees_range,l.revenue_range,l.updated_at,l.images
from public.listings l
left join lateral unnest(array['Gastronomie','Einzelhandel','Produktion','Dienstleistungen','IT & Tech','Gesundheit',
  'Handwerk','Immobilien','E-Commerce','Bildung','Transport & Logistik','Finanzen & Versicherung',
  'Medien & Marketing','Landwirtschaft','Energie']) known(name) on lower(l.category)=lower(known.name)
where l.status='active' and l.visibility='public' and l.is_example is true
  and l.created_at < '2026-06-01 00:00:00+00'::timestamptz;

revoke all on public.firmadeal_public_listing_archive from public, anon, authenticated;
grant select on public.firmadeal_public_listing_archive to anon, authenticated, service_role;
