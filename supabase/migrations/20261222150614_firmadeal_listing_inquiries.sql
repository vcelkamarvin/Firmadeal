alter table public.inquiries
  add column if not exists sender_phone text,
  add column if not exists inquiry_type text default 'inquiry',
  add column if not exists offer_amount bigint,
  add column offer_currency text check (offer_currency in ('EUR','CHF')),
  add column submission_key text;

alter table public.inquiries enable row level security;
revoke all on public.inquiries from public, anon, authenticated;
grant select,insert,update,delete on public.inquiries to service_role;
create index firmadeal_inquiry_sender_window on public.inquiries (listing_id, lower(sender_email), created_at desc)
  where submission_key is not null;
create index firmadeal_inquiry_submission_window on public.inquiries (submission_key, created_at desc)
  where submission_key is not null;

alter table public.firmadeal_mail_outbox
  add column inquiry_id uuid references public.inquiries(id) on delete cascade,
  drop constraint firmadeal_mail_outbox_template_check,
  add constraint firmadeal_mail_outbox_template_check
    check (template in ('buyer_receipt','thread_notice','listing_inquiry'));

create function public.firmadeal_submit_listing_inquiry(
  p_request uuid, p_listing uuid, p_email text, p_name text, p_phone text,
  p_offer bigint, p_message text, p_submission_key text
) returns text language plpgsql set search_path = '' as $$
declare
  l public.listings;
  archived boolean;
  enquiry_type text;
begin
  if p_request is null or p_listing is null or p_email is null or p_name is null or p_message is null
    or char_length(p_email)>254 or char_length(p_name)>120 or char_length(p_phone)>50 or char_length(p_message)>2000
    or (btrim(p_email)='' and coalesce(btrim(p_phone),'')='')
    or (p_offer is not null and p_offer not between 1 and 1000000000)
    or (p_offer is null and btrim(p_message)='')
    or p_submission_key is null or char_length(p_submission_key)<>64 then
    return 'invalid';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('listing-inquiry:' || p_request::text, 0));
  select i.inquiry_type into enquiry_type from public.inquiries i where i.id=p_request;
  if found then
    if not exists(select 1 from public.inquiries i where i.id=p_request and i.listing_id=p_listing
          and i.sender_email=p_email and i.sender_name=p_name and i.sender_phone is not distinct from p_phone
          and i.offer_amount is not distinct from p_offer and i.message=p_message
          and i.inquiry_type in ('listing_contact','archive_interest')) then
      return 'invalid';
    end if;
    return case when enquiry_type='archive_interest' then 'archive' else 'active' end;
  end if;

  select * into l from public.listings where id=p_listing for update;
  if not found then return 'unavailable'; end if;
  archived := exists(select 1 from public.firmadeal_public_listing_archive where id=p_listing);
  if not archived and not exists(select 1 from public.firmadeal_public_listings where id=p_listing) then
    return 'unavailable';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('listing-inquiry-window:' || p_submission_key, 0));
  if (select count(*) from public.inquiries where submission_key=p_submission_key
      and created_at > now()-interval '10 minutes') >= 20 then return 'limited'; end if;
  if p_email<>'' and (select count(*) from public.inquiries where listing_id=p_listing
      and lower(sender_email)=lower(p_email) and submission_key is not null
      and created_at > now()-interval '1 hour') >= 5 then return 'limited'; end if;

  insert into public.inquiries(id,listing_id,sender_email,sender_name,sender_phone,message,inquiry_type,offer_amount,offer_currency,submission_key)
  values(p_request,p_listing,p_email,p_name,p_phone,p_message,
    case when archived then 'archive_interest' else 'listing_contact' end,
    p_offer, case when p_offer is null then null when l.country='CH' then 'CHF' else 'EUR' end, p_submission_key);
  insert into public.firmadeal_mail_outbox(dedupe_key,account_id,address,template,inquiry_id)
  values('inquiry:' || p_request,case when archived then null else l.user_id end,'','listing_inquiry',p_request);
  return case when archived then 'archive' else 'active' end;
end $$;

revoke all on function public.firmadeal_submit_listing_inquiry(uuid,uuid,text,text,text,bigint,text,text)
  from public, anon, authenticated;
grant execute on function public.firmadeal_submit_listing_inquiry(uuid,uuid,text,text,text,bigint,text,text) to service_role;
