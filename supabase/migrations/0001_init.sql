-- ============================================================
-- Discover Bangladesh — schema, RLS and helpers
-- Apply via: supabase db push  (or paste in Supabase SQL editor)
-- ============================================================

-- Extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ---------- updated_at helper ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- is_admin helper (SECURITY DEFINER) ----------
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  );
$$;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  bio text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create a profile row when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- divisions ----------
create table if not exists public.divisions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  bn_name text,
  description text,
  cover_image text,
  featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_divisions_updated before update on public.divisions
  for each row execute function public.set_updated_at();

-- ---------- districts ----------
create table if not exists public.districts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  bn_name text,
  division_id uuid not null references public.divisions(id) on delete cascade,
  description text,
  cover_image text,
  featured boolean not null default false,
  sort_order int not null default 0,
  population bigint,
  area double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists districts_division_idx on public.districts(division_id);
create trigger trg_districts_updated before update on public.districts
  for each row execute function public.set_updated_at();

-- ---------- categories ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  bn_name text,
  icon text,
  description text,
  cover_image text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_categories_updated before update on public.categories
  for each row execute function public.set_updated_at();

-- ---------- places ----------
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  bn_name text,
  short_description text,
  description text,
  division_id uuid references public.divisions(id) on delete set null,
  district_id uuid references public.districts(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  latitude double precision,
  longitude double precision,
  address text,
  cover_image text,
  gallery jsonb not null default '[]'::jsonb,
  best_time_to_visit text,
  recommended_duration text,
  estimated_budget text,
  entry_fee text,
  opening_hours text,
  transportation jsonb not null default '{}'::jsonb,
  accommodation_info text,
  food_info text,
  things_to_do jsonb not null default '[]'::jsonb,
  travel_tips text,
  safety_information text,
  accessibility text,
  featured boolean not null default false,
  published boolean not null default false,
  views int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists places_division_idx on public.places(division_id);
create index if not exists places_district_idx on public.places(district_id);
create index if not exists places_category_idx on public.places(category_id);
create index if not exists places_published_idx on public.places(published);
create index if not exists places_featured_idx on public.places(featured) where featured;
create trigger trg_places_updated before update on public.places
  for each row execute function public.set_updated_at();

-- Increment view count
create or replace function public.increment_place_views(p_slug text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.places set views = views + 1 where slug = p_slug;
$$;

-- ---------- place_images ----------
create table if not exists public.place_images (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id) on delete cascade,
  url text not null,
  alt text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists place_images_place_idx on public.place_images(place_id);

-- ---------- place_activities ----------
create table if not exists public.place_activities (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id) on delete cascade,
  title text not null,
  description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists place_activities_place_idx on public.place_activities(place_id);

-- ---------- favorites ----------
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  place_id uuid not null references public.places(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);
create index if not exists favorites_user_idx on public.favorites(user_id);

-- ---------- reviews ----------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  title text,
  body text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create index if not exists reviews_place_idx on public.reviews(place_id);
create index if not exists reviews_status_idx on public.reviews(status);

-- ---------- site_settings ----------
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default 'null'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------- admin_logs ----------
create table if not exists public.admin_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  action text,
  entity_type text,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_logs_created_idx on public.admin_logs(created_at desc);

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.profiles enable row level security;
alter table public.divisions enable row level security;
alter table public.districts enable row level security;
alter table public.categories enable row level security;
alter table public.places enable row level security;
alter table public.place_images enable row level security;
alter table public.place_activities enable row level security;
alter table public.favorites enable row level security;
alter table public.reviews enable row level security;
alter table public.site_settings enable row level security;
alter table public.admin_logs enable row level security;

-- ---- profiles ----
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "profiles_insert_own" on public.profiles
  for insert with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid());
create policy "profiles_admin_update" on public.profiles
  for update using (public.is_admin());
create policy "profiles_delete_admin" on public.profiles
  for delete using (public.is_admin());

-- ---- divisions / districts / categories: public read, admin write ----
create policy "divisions_read_public" on public.divisions for select using (true);
create policy "divisions_write_admin" on public.divisions for all using (public.is_admin()) with check (public.is_admin());

create policy "districts_read_public" on public.districts for select using (true);
create policy "districts_write_admin" on public.districts for all using (public.is_admin()) with check (public.is_admin());

create policy "categories_read_public" on public.categories for select using (true);
create policy "categories_write_admin" on public.categories for all using (public.is_admin()) with check (public.is_admin());

-- ---- places ----
create policy "places_read_published" on public.places
  for select using (published = true or public.is_admin());
create policy "places_write_admin" on public.places
  for all using (public.is_admin()) with check (public.is_admin());

-- ---- place_images / activities ----
create policy "place_images_read_public" on public.place_images for select using (true);
create policy "place_images_write_admin" on public.place_images for all using (public.is_admin()) with check (public.is_admin());

create policy "place_activities_read_public" on public.place_activities for select using (true);
create policy "place_activities_write_admin" on public.place_activities for all using (public.is_admin()) with check (public.is_admin());

-- ---- favorites ----
create policy "favorites_select_own" on public.favorites for select using (user_id = auth.uid());
create policy "favorites_insert_own" on public.favorites for insert with check (user_id = auth.uid());
create policy "favorites_delete_own" on public.favorites for delete using (user_id = auth.uid());

-- ---- reviews ----
create policy "reviews_read_approved" on public.reviews
  for select using (status = 'approved' or user_id = auth.uid() or public.is_admin());
create policy "reviews_insert_own" on public.reviews
  for insert with check (user_id = auth.uid());
create policy "reviews_update_own_or_admin" on public.reviews
  for update using (user_id = auth.uid() or public.is_admin());
create policy "reviews_delete_own_or_admin" on public.reviews
  for delete using (user_id = auth.uid() or public.is_admin());

-- ---- site_settings ----
create policy "settings_read_public" on public.site_settings for select using (true);
create policy "settings_write_admin" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

-- ---- admin_logs ----
create policy "admin_logs_write_admin" on public.admin_logs for insert with check (public.is_admin());
create policy "admin_logs_read_admin" on public.admin_logs for select using (public.is_admin());

-- ---------- Storage bucket for images ----------
insert into storage.buckets (id, name, public)
values ('images', 'images', true)
on conflict (id) do nothing;

create policy "images_public_read" on storage.objects
  for select using (bucket_id = 'images');
create policy "images_admin_insert" on storage.objects
  for insert with check (bucket_id = 'images' and public.is_admin());
create policy "images_admin_delete" on storage.objects
  for delete using (bucket_id = 'images' and public.is_admin());