-- Only the admin decision writes public visibility without also writing profile fields.
-- Old clients that still request immediate publication must go through review too.
alter table public.firmadeal_successors
  drop constraint firmadeal_successors_visibility_check,
  add constraint firmadeal_successors_visibility_check
    check (visibility in ('private','pending','public','rejected')),
  add column review_revision uuid not null default gen_random_uuid();

create function public.firmadeal_reset_successor_review()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.review_revision := gen_random_uuid();
  new.published_at := null;
  if new.visibility = 'public' then
    new.visibility := 'pending';
  end if;
  return new;
end;
$$;
revoke all on function public.firmadeal_reset_successor_review() from public, anon, authenticated;

create trigger firmadeal_reset_successor_review
before insert or update of user_id, role, sector, region, profession, years, months,
  budget_min, budget_max, currency, confirmed_at
on public.firmadeal_successors
for each row execute function public.firmadeal_reset_successor_review();

create index firmadeal_pending_successors on public.firmadeal_successors (confirmed_at)
  where visibility = 'pending';

notify pgrst, 'reload schema';
