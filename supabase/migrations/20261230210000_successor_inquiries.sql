-- A guest does not need a listing or an account to answer an approved search.
-- Delivery to the buyer's inbox is atomic. Email is only a notification.
create table public.firmadeal_successor_inquiries (
  id uuid primary key,
  successor_id uuid references public.firmadeal_successors on delete cascade,
  recipient_id uuid references auth.users on delete cascade,
  example_id uuid,
  sender_email text not null,
  sender_phone text not null,
  message text not null,
  offer_amount bigint,
  currency text not null check (currency in ('EUR','CHF')),
  submission_key text not null,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  check ((successor_id is null) = (recipient_id is null)),
  check ((successor_id is null) <> (example_id is null))
);
alter table public.firmadeal_successor_inquiries enable row level security;
revoke all on public.firmadeal_successor_inquiries from public, anon, authenticated;
grant select,insert,update,delete on public.firmadeal_successor_inquiries to service_role;
create index firmadeal_successor_inbox on public.firmadeal_successor_inquiries (recipient_id,created_at desc);
create index firmadeal_successor_attempts on public.firmadeal_successor_inquiries (submission_key,created_at desc);
create index firmadeal_successor_sender on public.firmadeal_successor_inquiries (lower(sender_email),sender_phone,created_at desc);
create index firmadeal_successor_unsent on public.firmadeal_successor_inquiries (created_at) where sent_at is null;

create function public.firmadeal_submit_successor_inquiry(
  p_request uuid,p_successor uuid,p_example uuid,p_email text,p_phone text,
  p_offer bigint,p_message text,p_submission_key text
) returns text language plpgsql set search_path='' as $$
declare
  recipient uuid;
  unit text := 'EUR';
  previous public.firmadeal_successor_inquiries;
  sender text;
  destination text := case when p_example is null then 'buyer' else 'team' end;
begin
  if p_request is null or (p_successor is null) = (p_example is null)
    or p_email is null or p_phone is null or p_message is null
    or length(p_email)>254 or length(p_phone)>50 or length(p_message)>2000
    or (btrim(p_email)='' and btrim(p_phone)='')
    or (p_offer is not null and p_offer not between 1 and 1000000000)
    or (p_offer is null and btrim(p_message)='')
    or p_submission_key is null or length(p_submission_key)<>64 then return 'invalid'; end if;

  perform pg_advisory_xact_lock(hashtextextended('buyer-request:' || p_request::text,0));
  select * into previous from public.firmadeal_successor_inquiries where id=p_request;
  if found then
    if previous.successor_id is distinct from p_successor or previous.example_id is distinct from p_example
      or previous.sender_email<>p_email or previous.sender_phone<>p_phone or previous.message<>p_message
      or previous.offer_amount is distinct from p_offer then return 'invalid'; end if;
    return destination;
  end if;

  if p_successor is not null then
    select s.user_id,s.currency into recipient,unit from public.firmadeal_successors s
      where s.id=p_successor for update;
    if not found or not exists(select 1 from public.firmadeal_public_successors where id=p_successor)
      then return 'unavailable'; end if;
  end if;

  sender := coalesce(nullif(lower(p_email),''),regexp_replace(p_phone,'[^0-9]','','g'));
  perform pg_advisory_xact_lock(hashtextextended('buyer-network:' || p_submission_key,0));
  perform pg_advisory_xact_lock(hashtextextended('buyer-sender:' || sender,0));
  if (select count(*) from public.firmadeal_successor_inquiries
      where submission_key=p_submission_key and created_at > now()-interval '10 minutes') >= 20
    or (select count(*) from public.firmadeal_successor_inquiries
      where created_at > now()-interval '1 hour' and successor_id is not distinct from p_successor
        and ((p_email<>'' and lower(sender_email)=sender) or
          (p_email='' and sender_email='' and regexp_replace(sender_phone,'[^0-9]','','g')=sender))) >= 5
    then return 'limited'; end if;

  insert into public.firmadeal_successor_inquiries
    (id,successor_id,recipient_id,example_id,sender_email,sender_phone,message,offer_amount,currency,submission_key)
  values (p_request,p_successor,recipient,p_example,p_email,p_phone,p_message,p_offer,unit,p_submission_key);
  return destination;
end $$;
revoke all on function public.firmadeal_submit_successor_inquiry(uuid,uuid,uuid,text,text,bigint,text,text)
  from public, anon, authenticated;
grant execute on function public.firmadeal_submit_successor_inquiry(uuid,uuid,uuid,text,text,bigint,text,text) to service_role;
notify pgrst, 'reload schema';
