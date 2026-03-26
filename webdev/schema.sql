-- StreakForge database schema for Supabase
-- Run this in Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- Profile table linked to Supabase auth users
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  date date not null,
  status text not null check (status in ('completed', 'missed')),
  created_at timestamptz not null default now(),
  unique (habit_id, date)
);

create table if not exists public.user_stats (
  user_id uuid primary key references public.users(id) on delete cascade,
  xp integer not null default 0,
  level integer not null default 1,
  streak integer not null default 0,
  last_completed_date date
);

-- Keep profile + stats in sync whenever a new auth user is created.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;

  insert into public.user_stats (user_id, xp, level, streak)
  values (new.id, 0, 1, 0)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

-- Row Level Security
alter table public.users enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.user_stats enable row level security;

-- users policies
create policy "users_select_own"
on public.users for select
using (auth.uid() = id);

create policy "users_insert_own"
on public.users for insert
with check (auth.uid() = id);

create policy "users_update_own"
on public.users for update
using (auth.uid() = id);

-- habits policies
create policy "habits_select_own"
on public.habits for select
using (auth.uid() = user_id);

create policy "habits_insert_own"
on public.habits for insert
with check (auth.uid() = user_id);

create policy "habits_update_own"
on public.habits for update
using (auth.uid() = user_id);

create policy "habits_delete_own"
on public.habits for delete
using (auth.uid() = user_id);

-- habit_logs policies
create policy "habit_logs_select_own"
on public.habit_logs for select
using (
  exists (
    select 1 from public.habits h
    where h.id = habit_logs.habit_id and h.user_id = auth.uid()
  )
);

create policy "habit_logs_insert_own"
on public.habit_logs for insert
with check (
  exists (
    select 1 from public.habits h
    where h.id = habit_logs.habit_id and h.user_id = auth.uid()
  )
);

create policy "habit_logs_update_own"
on public.habit_logs for update
using (
  exists (
    select 1 from public.habits h
    where h.id = habit_logs.habit_id and h.user_id = auth.uid()
  )
);

create policy "habit_logs_delete_own"
on public.habit_logs for delete
using (
  exists (
    select 1 from public.habits h
    where h.id = habit_logs.habit_id and h.user_id = auth.uid()
  )
);

-- user_stats policies
create policy "user_stats_select_own"
on public.user_stats for select
using (auth.uid() = user_id);

create policy "user_stats_insert_own"
on public.user_stats for insert
with check (auth.uid() = user_id);

create policy "user_stats_update_own"
on public.user_stats for update
using (auth.uid() = user_id);
