-- Count durable marketplace outcomes only. No identifying data or message contents are returned.
create function public.firmadeal_operational_funnel(p_begin timestamptz, p_end timestamptz)
returns table(saved_drafts bigint, prepared_checkouts bigint, confirmed_payments bigint,
  public_approvals bigint, buyer_enquiries bigint, mature_buyer_enquiries bigint,
  replied_in_seven_days bigint, archive_reactivations bigint)
language sql stable set search_path = '' as $$
  with saved as (
    select l.checkout_session_id, l.paid_at, l.approved_at
    from public.listings l where l.created_at >= p_begin and l.created_at < p_end
      and l.draft_key is not null and l.is_example is not true
  ), enquiries as (
    select t.id,t.owner_id,t.created_at
    from public.firmadeal_threads t join public.listings l on l.id=t.listing_id
    where t.created_at >= p_begin and t.created_at < p_end and t.buyer_id=t.initiator_id
      and t.state <> 'blocked' and l.is_example is not true
  ), mature as (
    select * from enquiries where created_at <= now() - interval '7 days'
  )
  select count(*), count(checkout_session_id), count(paid_at), count(approved_at),
    (select count(*) from enquiries),
    (select count(*) from mature),
    (select count(*) from mature t where exists (
      select 1 from public.firmadeal_messages m
      where m.thread_id=t.id and m.author_id=t.owner_id
        and m.created_at >= t.created_at and m.created_at <= t.created_at + interval '7 days'
    )),
    (select count(*) from public.firmadeal_archive_reviews r
      where r.activated_at >= p_begin and r.activated_at < p_end)
  from saved
$$;

revoke all on function public.firmadeal_operational_funnel(timestamptz,timestamptz) from public, anon, authenticated;
grant execute on function public.firmadeal_operational_funnel(timestamptz,timestamptz) to service_role;
