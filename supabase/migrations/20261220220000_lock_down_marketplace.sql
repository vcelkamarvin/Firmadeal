-- After the catalogue cutover, public requests read only the safe projections.
drop policy if exists "Anyone can view active listings" on public.listings;
drop policy if exists "Anyone can read active listings" on public.listings;
revoke all on public.listings from public, anon, authenticated;
grant select on public.listings to authenticated;
grant select,insert,update,delete on public.listings to service_role;
revoke insert on public.buyer_leads from public,anon,authenticated;
revoke insert on public.inquiries from public,anon,authenticated;

-- Profile owners can edit visible contact fields, never privileged roles.
revoke insert,update on public.profiles from public,anon,authenticated;
grant update(full_name,company_name,phone) on public.profiles to authenticated;

revoke execute on function public.activate_listing_after_payment(uuid,text,timestamptz,text,text,boolean),
  public.clear_trial_after_payment(text), public.expire_listing_on_subscription_deleted(text),
  public.get_listing_for_webhook(text), public.get_listing_seller_email(uuid), public.get_listing_user_id(uuid),
  public.pause_listing_on_payment_failed(text), public.increment_listing_views(uuid)
  from public,anon,authenticated;
grant execute on function public.activate_listing_after_payment(uuid,text,timestamptz,text,text,boolean),
  public.clear_trial_after_payment(text), public.expire_listing_on_subscription_deleted(text),
  public.get_listing_for_webhook(text), public.get_listing_seller_email(uuid), public.get_listing_user_id(uuid),
  public.pause_listing_on_payment_failed(text), public.increment_listing_views(uuid)
  to service_role;
