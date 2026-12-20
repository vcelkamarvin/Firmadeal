-- Publish the existing photo field through the same approval gate as listing text.
create or replace view public.firmadeal_public_listings with (security_barrier = true) as
select id, title, description, category, region, country, type_of_operation,
  case when price_confidential is not true then asking_price end as asking_price,
  employees_range, revenue_range, created_at, updated_at, images
from public.listings where status = 'active' and visibility = 'public'
  and approved_at is not null and is_example is not true
  and (plan_expires_at is null or plan_expires_at > now());
