-- Seeder 100.000 data fiktif per tabel (public.profiles & public.alarms) untuk Supabase SQL Editor
-- Catatan: Jalankan supabase/schema.sql terlebih dahulu sebelum menjalankan skrip ini.

set statement_timeout = '120s';

-- 1. Bersihkan hanya data fiktif hasil seed sebelumnya (akun user asli tetap aman)
delete from public.profiles
where email like '%@seed.local';

-- 2. Generate 100.000 data fiktif ke tabel public.profiles
insert into public.profiles (id, email, full_name, created_at)
select
  gen_random_uuid(),
  'user_' || lpad(gs::text, 6, '0') || '@seed.local',
  (array[
    'Adi', 'Budi', 'Citra', 'Dewi', 'Eka',
    'Fajar', 'Gita', 'Hadi', 'Indah', 'Joko'
  ])[((gs - 1) % 10) + 1]
  || ' ' ||
  (array[
    'Santoso', 'Pratama', 'Wijaya', 'Saputra', 'Lestari',
    'Putra', 'Kusuma', 'Nugroho', 'Maharani', 'Hidayat'
  ])[(((gs - 1) / 10) % 10) + 1]
  || ' #' || gs::text,
  now() - ((gs % 365) || ' days')::interval - ((gs % 1440) || ' minutes')::interval
from generate_series(1, 100000) as gs;

-- 3. Generate 100.000 data alarm fiktif ke tabel public.alarms yang berelasi ke profil fiktif
with seeded_profiles as (
  select
    id,
    row_number() over (order by email) as rn
  from public.profiles
  where email like '%@seed.local'
  order by email
  limit 100000
)
insert into public.alarms (
  user_id,
  time,
  label,
  schedule,
  ringtone,
  snooze_enabled,
  snooze_interval,
  snooze_times,
  is_active,
  created_at
)
select
  sp.id,
  lpad(((sp.rn - 1) % 24)::text, 2, '0') || ':' || lpad((((sp.rn - 1) * 5) % 60)::text, 2, '0'),
  (array[
    'Bangun Pagi', 'Olahraga', 'Kuliah Pagi', 'Rapat Tim', 'Minum Obat',
    'Belajar Mandiri', 'Sholat Subuh', 'Kerja Fokus', 'Istirahat Siang', 'Evaluasi Harian'
  ])[((sp.rn - 1) % 10)::int + 1] || ' #' || sp.rn::text,
  (array['Weekdays', 'Daily', 'Saturdays', 'Tomorrow'])[((sp.rn - 1) % 4)::int + 1],
  (array[
    'Default', 'Alarm Classic', 'Digital Beep', 'Morning Chime',
    'Gentle Breeze', 'Radar Pulse', 'Cosmic Bell', 'Forest Birds',
    'Zen Garden', 'Ocean Waves', 'Upbeat Melody', 'Sunrise Glow',
    'Echo Drop', 'Neon Synth'
  ])[((sp.rn - 1) % 14)::int + 1],
  (sp.rn % 3 = 0),
  (array[5, 10, 15, 20])[((sp.rn - 1) % 4)::int + 1],
  ((sp.rn % 5)::int + 1),
  (sp.rn % 2 = 0),
  now() - ((sp.rn % 90) || ' days')::interval - ((sp.rn % 1440) || ' minutes')::interval
from seeded_profiles sp;

-- 4. Perbarui statistik planner PostgreSQL agar Index B-Tree aktif optimal
analyze public.profiles;
analyze public.alarms;

-- 5. Verifikasi jumlah total baris pada kedua tabel
select 'public.profiles' as nama_tabel, count(*) as total_data from public.profiles
union all
select 'public.alarms' as nama_tabel, count(*) as total_data from public.alarms;

-- Opsional untuk pembuktian performa Index Scan kepada dosen:
-- explain analyze
-- select * from public.alarms
-- where user_id = (select id from public.profiles where email = 'user_000500@seed.local' limit 1)
-- order by created_at desc
-- limit 100;
