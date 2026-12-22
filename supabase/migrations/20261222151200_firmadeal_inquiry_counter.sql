-- Production and fresh installs used different names for the same legacy trigger.
create or replace function public.increment_inquiries_count()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  update public.listings
  set inquiries_count = coalesce(inquiries_count,0) + 1
  where id = new.listing_id;
  return new;
end $$;

revoke all on function public.increment_inquiries_count() from public, anon, authenticated;
grant execute on function public.increment_inquiries_count() to service_role;
drop trigger if exists inquiries_increment on public.inquiries;
drop trigger if exists trg_increment_inquiries_count on public.inquiries;
create trigger trg_increment_inquiries_count after insert on public.inquiries
  for each row execute function public.increment_inquiries_count();
