-- Izin akses schema public untuk peran anon dan authenticated PostgREST
grant usage on schema public to anon, authenticated;

-- 1. Tabel profil pengguna (mendukung akun Supabase Auth maupun data profil fiktif 100k)
create table if not exists public.profiles (
  id uuid not null default gen_random_uuid() primary key,
  email text not null,
  full_name text default '',
  created_at timestamptz not null default now()
);

-- Migrasi aman agar tabel profiles lama tetap kompatibel untuk seeding data fiktif tanpa auth.users
alter table public.profiles drop constraint if exists profiles_id_fkey;
alter table public.profiles alter column id set default gen_random_uuid();

grant select, update on table public.profiles to authenticated;
alter table public.profiles enable row level security;

drop policy if exists "Pengguna dapat melihat profil sendiri" on public.profiles;
create policy "Pengguna dapat melihat profil sendiri"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Pengguna dapat memperbarui profil sendiri" on public.profiles;
create policy "Pengguna dapat memperbarui profil sendiri"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Trigger otomatis membuat baris profil saat user baru melakukan Sign Up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill akun auth.users yang sudah terdaftar agar relasi alarms tetap terjaga
insert into public.profiles (id, email, full_name)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data ->> 'full_name', '')
from auth.users u
on conflict (id) do nothing;

-- 2. Tabel daftar alarm per pengguna (terhubung ke public.profiles untuk integritas relasi)
create table if not exists public.alarms (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  time text not null,
  label text not null,
  schedule text not null default 'Daily',
  ringtone text not null default 'Default',
  snooze_enabled boolean not null default false,
  snooze_interval integer not null default 5,
  snooze_times integer not null default 3,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Migrasi foreign key alarms agar merujuk ke public.profiles(id)
alter table public.alarms drop constraint if exists alarms_user_id_fkey;
alter table public.alarms
  add constraint alarms_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete cascade;

grant select, insert, update, delete on table public.alarms to authenticated;
alter table public.alarms enable row level security;

drop policy if exists "Pengguna dapat melihat alarm milik sendiri" on public.alarms;
create policy "Pengguna dapat melihat alarm milik sendiri"
  on public.alarms for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Pengguna dapat menambah alarm milik sendiri" on public.alarms;
create policy "Pengguna dapat menambah alarm milik sendiri"
  on public.alarms for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Pengguna dapat mengubah alarm milik sendiri" on public.alarms;
create policy "Pengguna dapat mengubah alarm milik sendiri"
  on public.alarms for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Pengguna dapat menghapus alarm milik sendiri" on public.alarms;
create policy "Pengguna dapat menghapus alarm milik sendiri"
  on public.alarms for delete
  to authenticated
  using (auth.uid() = user_id);

-- 3. Index B-Tree untuk menjaga kecepatan query (<5ms) pada skala 100.000+ baris data
create index if not exists idx_profiles_email
  on public.profiles (email);

create index if not exists idx_alarms_user_id_created_at
  on public.alarms (user_id, created_at desc);

create index if not exists idx_alarms_is_active
  on public.alarms (is_active);
