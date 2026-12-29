-- Run this once in Supabase SQL Editor for the planner project.
create table if not exists public.planner_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.planner_state enable row level security;

drop policy if exists "Users can read their planner" on public.planner_state;
create policy "Users can read their planner"
  on public.planner_state for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their planner" on public.planner_state;
create policy "Users can create their planner"
  on public.planner_state for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their planner" on public.planner_state;
create policy "Users can update their planner"
  on public.planner_state for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.planner_state to authenticated;
