-- Ensure UUID generation
create extension if not exists "pgcrypto";

-- Extend motorcycle metadata for garage dashboard
alter table public.motorcycles
  add column if not exists is_primary boolean not null default false,
  add column if not exists category text,
  add column if not exists colorway text,
  add column if not exists plate text,
  add column if not exists mileage_km numeric,
  add column if not exists service_last_iso timestamptz,
  add column if not exists service_next_iso timestamptz,
  add column if not exists service_odometer_km numeric,
  add column if not exists service_focus text[],
  add column if not exists service_next_checklist text[],
  add column if not exists mods text[],
  add column if not exists highlights text[];

-- Dedicated table for service history entries
create table if not exists public.motorcycle_service_entries (
  id uuid primary key default gen_random_uuid(),
  motorcycle_id uuid not null references public.motorcycles(id) on delete cascade,
  title text not null,
  date_iso timestamptz not null,
  summary text,
  created_at timestamptz not null default timezone('utc', now())
);

-- Checklist tasks per motorcycle
create table if not exists public.motorcycle_tasks (
  id uuid primary key default gen_random_uuid(),
  motorcycle_id uuid not null references public.motorcycles(id) on delete cascade,
  label text not null,
  status text not null default 'pending' check (status in ('pending', 'done')),
  due_iso timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

-- Document metadata per motorcycle
create table if not exists public.motorcycle_documents (
  id uuid primary key default gen_random_uuid(),
  motorcycle_id uuid not null references public.motorcycles(id) on delete cascade,
  title text not null,
  status text not null check (status in ('valid', 'expiring', 'expired')),
  updated_iso timestamptz not null,
  expires_iso timestamptz,
  storage text,
  created_at timestamptz not null default timezone('utc', now())
);

-- Workspace notes stored per garage
create table if not exists public.garage_workspace_notes (
  garage_id uuid primary key references public.garages(id) on delete cascade,
  content text not null default '',
  updated_at timestamptz not null default timezone('utc', now())
);

-- Simple trigger to keep workspace note timestamps current
create or replace function public.touch_garage_workspace_note()
returns trigger as $$
begin
  new.updated_at := timezone('utc', now());
  return new;
end;
$$ language plpgsql;

create trigger garage_workspace_notes_set_updated_at
  before update on public.garage_workspace_notes
  for each row
  execute function public.touch_garage_workspace_note();
