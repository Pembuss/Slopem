-- Run once in the Supabase SQL editor. Each user can only touch their own rows.
create table if not exists public.activities (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sport text not null,
  started_at timestamptz not null,
  updated_at timestamptz not null default now(),
  deleted boolean not null default false,
  data jsonb not null
);
create index if not exists activities_user_idx on public.activities (user_id, started_at desc);

alter table public.activities enable row level security;

create policy "own select" on public.activities for select using (auth.uid() = user_id);
create policy "own insert" on public.activities for insert with check (auth.uid() = user_id);
create policy "own update" on public.activities for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own delete" on public.activities for delete using (auth.uid() = user_id);
