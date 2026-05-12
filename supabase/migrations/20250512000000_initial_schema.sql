-- Fitness transformation tracker — PostgreSQL schema for Supabase
-- Run via Supabase CLI: supabase db push — or paste into SQL Editor

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  height_cm numeric(5, 2),
  goal_weight_kg numeric(6, 2),
  timezone text default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Workouts
-- ---------------------------------------------------------------------------
create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Workout',
  started_at timestamptz not null default now(),
  duration_minutes integer,
  calories_burned integer,
  notes text,
  -- exercises: [{ "name": "Squat", "sets": 3, "reps": 10, "weight_kg": 60, "notes": "" }]
  exercises jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists workouts_user_started_idx on public.workouts (user_id, started_at desc);

-- ---------------------------------------------------------------------------
-- Food entries (calorie tracking)
-- ---------------------------------------------------------------------------
create table if not exists public.food_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  logged_at timestamptz not null default now(),
  name text not null,
  calories integer not null check (calories >= 0),
  protein_g numeric(6, 2),
  carbs_g numeric(6, 2),
  fat_g numeric(6, 2),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists food_entries_user_logged_idx on public.food_entries (user_id, logged_at desc);

-- ---------------------------------------------------------------------------
-- Weight logs (charts)
-- ---------------------------------------------------------------------------
create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  logged_at date not null default (timezone('utc', now()))::date,
  weight_kg numeric(6, 2) not null check (weight_kg > 0),
  notes text,
  created_at timestamptz not null default now(),
  unique (user_id, logged_at)
);

create index if not exists weight_logs_user_logged_idx on public.weight_logs (user_id, logged_at desc);

-- ---------------------------------------------------------------------------
-- Transformation photos (files in storage.transformation_photos)
-- ---------------------------------------------------------------------------
create table if not exists public.transformation_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  storage_path text not null,
  caption text,
  taken_at date,
  created_at timestamptz not null default now()
);

create index if not exists transformation_photos_user_created_idx
  on public.transformation_photos (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- AI coach insight history
-- ---------------------------------------------------------------------------
create table if not exists public.coach_insights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  prompt_summary text,
  content text not null,
  model text,
  created_at timestamptz not null default now()
);

create index if not exists coach_insights_user_created_idx on public.coach_insights (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.workouts enable row level security;
alter table public.food_entries enable row level security;
alter table public.weight_logs enable row level security;
alter table public.transformation_photos enable row level security;
alter table public.coach_insights enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "workouts_crud_own" on public.workouts;
drop policy if exists "food_crud_own" on public.food_entries;
drop policy if exists "weight_crud_own" on public.weight_logs;
drop policy if exists "photos_crud_own" on public.transformation_photos;
drop policy if exists "coach_crud_own" on public.coach_insights;

-- Profiles
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

-- Workouts
create policy "workouts_crud_own" on public.workouts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Food
create policy "food_crud_own" on public.food_entries for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Weight
create policy "weight_crud_own" on public.weight_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Photos metadata
create policy "photos_crud_own" on public.transformation_photos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Coach insights
create policy "coach_crud_own" on public.coach_insights for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- New user → profile row
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Storage bucket + policies (transformation photos)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('transformation-photos', 'transformation-photos', true)
on conflict (id) do nothing;

drop policy if exists "transformation_photos_insert_own" on storage.objects;
drop policy if exists "transformation_photos_select_public" on storage.objects;
drop policy if exists "transformation_photos_update_own" on storage.objects;
drop policy if exists "transformation_photos_delete_own" on storage.objects;

-- Users can upload to folder named with their user id
create policy "transformation_photos_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'transformation-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "transformation_photos_select_public"
  on storage.objects for select to public
  using (bucket_id = 'transformation-photos');

create policy "transformation_photos_update_own"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'transformation-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "transformation_photos_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'transformation-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
