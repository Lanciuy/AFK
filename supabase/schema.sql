-- Izin akses schema public untuk peran anon dan authenticated PostgREST
grant usage on schema public to anon, authenticated;

-- 1. Tabel profil pengguna yang terhubung otomatis dengan auth.users
create table if not exists public.profiles (
  id uuid not null references auth.users(id) on delete cascade primary key,
  email text not null,
  full_name text default '',
  created_at timestamptz not null default now()
);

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

-- 2. Tabel daftar alarm per pengguna
create table if not exists public.alarms (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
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
