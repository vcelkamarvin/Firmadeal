-- The first message already has a notice from firmadeal_contact.
-- Queue subsequent replies in the same transaction, grouped per recipient and ten-minute window.
create function public.firmadeal_queue_reply_notice()
returns trigger language plpgsql set search_path='' as $$
declare
  recipient uuid;
begin
  select case when new.author_id=t.owner_id then t.buyer_id else t.owner_id end
  into recipient from public.firmadeal_threads t
  where t.id=new.thread_id and t.state='accepted' and new.author_id in (t.owner_id,t.buyer_id);
  if recipient is not null then
    insert into public.firmadeal_mail_outbox(dedupe_key,account_id,address,template)
    values('reply:' || new.thread_id || ':' || recipient || ':' || floor(extract(epoch from new.created_at)/600)::bigint,
           recipient,'','thread_notice')
    on conflict(dedupe_key) do nothing;
  end if;
  return new;
end $$;
revoke all on function public.firmadeal_queue_reply_notice() from public, anon, authenticated;
grant execute on function public.firmadeal_queue_reply_notice() to service_role;
create trigger firmadeal_reply_notice after insert on public.firmadeal_messages
for each row execute function public.firmadeal_queue_reply_notice();
