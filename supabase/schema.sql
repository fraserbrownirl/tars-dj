-- TARS DJ — Supabase Postgres Schema & Row-Level Security (RLS)
-- Paste into the Supabase SQL Editor once the project is created.
-- Supports:
--   • User profiles (tars.dj/@handle) via Supabase Auth (Google / Apple / X / Magic Link)
--   • Personal & public rooms:
--       - kind = 'scene' : ~1 KB SceneSpec JSON rendered by the 480x270 diorama engine
--       - kind = 'video' : user-uploaded loop stored in Cloudflare R2 (r2_key)
--   • Moderation gate: uploaded videos start 'private'; submitting for public gallery
--     sets 'pending'; only an admin can flip 'pending' -> 'public' or 'rejected'.

create extension if not exists pgcrypto;

-- 1. User profiles
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  handle       text unique not null check (handle ~ '^[a-z0-9][a-z0-9_-]{1,23}$'),
  display_name text not null default '',
  is_admin     boolean not null default false,
  created_at   timestamptz not null default now()
);

-- 2. Rooms (personal / pending / public)
create table if not exists public.rooms (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references public.profiles(id) on delete cascade,
  title        text not null check (char_length(trim(title)) between 1 and 48),
  kind         text not null check (kind in ('scene', 'video')),
  scene_json   jsonb,
  r2_key       text,
  visibility   text not null default 'private' check (visibility in ('private', 'pending', 'public', 'rejected')),
  review_note  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint rooms_payload_check check (
    (kind = 'scene' and scene_json is not null) or
    (kind = 'video' and r2_key is not null)
  )
);

create index if not exists idx_rooms_visibility_created on public.rooms (visibility, created_at desc);
create index if not exists idx_rooms_owner on public.rooms (owner_id, created_at desc);

-- Helper: check if the current authenticated user is an admin
create or replace function public.is_tars_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and is_admin = true
  );
$$;

-- Updated-at trigger
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_rooms_updated_at on public.rooms;
create trigger trg_rooms_updated_at
  before update on public.rooms
  for each row execute function public.touch_updated_at();

-- 3. Row-Level Security
alter table public.profiles enable row level security;
alter table public.rooms enable row level security;

-- Profiles: public read (for @handle attribution), self insert/update (cannot self-promote is_admin)
create policy "profiles_select_public" on public.profiles
  for select using (true);

create policy "profiles_insert_self" on public.profiles
  for insert with check (auth.uid() = id and is_admin = false);

create policy "profiles_update_self" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and is_admin = (select p.is_admin from public.profiles p where p.id = auth.uid()));

-- Rooms: public reads only 'public'; owners read their own; admins read all (for /admin queue)
create policy "rooms_select_public_or_owner" on public.rooms
  for select using (
    visibility = 'public'
    or owner_id = auth.uid()
    or public.is_tars_admin()
  );

-- Owners can insert 'private' or 'pending' rooms (never directly 'public' for videos!)
create policy "rooms_insert_owner" on public.rooms
  for insert with check (
    owner_id = auth.uid()
    and (
      visibility in ('private', 'pending')
      or (kind = 'scene' and visibility = 'public')
    )
  );

-- Owners can update their own rooms, but cannot self-approve a video to 'public'
create policy "rooms_update_owner_or_admin" on public.rooms
  for update using (owner_id = auth.uid() or public.is_tars_admin())
  with check (
    public.is_tars_admin()
    or (
      owner_id = auth.uid()
      and (
        visibility in ('private', 'pending')
        or (kind = 'scene' and visibility = 'public')
      )
    )
  );

create policy "rooms_delete_owner_or_admin" on public.rooms
  for delete using (owner_id = auth.uid() or public.is_tars_admin());
