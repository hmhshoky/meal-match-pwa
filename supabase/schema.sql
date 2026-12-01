-- Run once in the Supabase SQL Editor. Repeating this migration will fail safely.
begin;
create table public.meal_match_state (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.meal_match_state enable row level security;
revoke all on public.meal_match_state from public, anon, authenticated;
grant select on public.meal_match_state to authenticated;
grant insert (data), update (data) on public.meal_match_state to authenticated;
create policy "Eigene Daten lesen" on public.meal_match_state for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Eigene Daten anlegen" on public.meal_match_state for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Eigene Daten bearbeiten" on public.meal_match_state for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create function public.meal_match_bump_revision()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;
create trigger meal_match_revision before update on public.meal_match_state
  for each row execute function public.meal_match_bump_revision();
alter publication supabase_realtime add table public.meal_match_state;
commit;
