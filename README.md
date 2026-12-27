# Alarm & Morning Companion (`project_mobile`)

Aplikasi utilitas mobile berbasis **Expo SDK 58** (React 19.3, React Native 0.88.2, Expo Router, TypeScript 6 Strict, React Compiler) yang menggabungkan manajemen alarm berbasis cloud (**Supabase**), prakiraan cuaca pagi real-time (**Open-Meteo API** + GPS), tantangan bangun pagi (Matematika & Akselerometer), audio *offline-safe*, serta sistem notifikasi lokal dan push jarak jauh (**Modul 1–6**).

---

## Fitur Utama

### 1. Manajemen Alarm & Wizard 3 Langkah
- Pembuatan dan pengeditan alarm bertahap melalui modal `AlarmForm` (state lokal terisolasi):
  1. **Waktu & Label** — format 24 jam + preset cepat (`05:00 Subuh` hingga `21:30 Malam`).
  2. **Jadwal & Nada Dering** — preset `Daily`, `Weekdays`, `Saturdays`, `Tomorrow`, atau pilih hari bebas (`Sen–Min`), lengkap dengan pratinjau suara.
  3. **Snooze & Ringkasan** — konfigurasi interval (`1–60` menit), frekuensi (`1–10` kali), dan ringkasan sebelum disimpan.
- **`NextAlarmBanner`** menampilkan alarm aktif terdekat beserta *countdown* sisa waktu yang sinkron otomatis setiap menit (`useMinuteTick`).
- Filter status (**Semua**, **Aktif**, **Nonaktif**), pengurutan (**Waktu** / **Terbaru**), *pull-to-refresh*, serta *optimistic update* dengan *rollback* aman jika sinkronisasi cloud gagal.

### 2. Autentikasi & Sinkronisasi Cloud (Supabase)
- Halaman **Sign In** (`/login`) dan **Sign Up** (`/register`) dengan validasi email regex penuh, guard *anti double-submit*, dan pesan error Bahasa Indonesia.
- **Route Protection Guard** berlapis menggunakan `<Stack.Protected guard={...}>` dan `useSegments()`.
- Penyimpanan token sesi terenkripsi dengan pemecahan *chunk* otomatis (`1800` karakter/chunk) di `expo-secure-store` (dengan fallback `localStorage` / memori untuk Web).
- Tabel PostgreSQL `public.profiles` dan `public.alarms` dilengkapi **Row Level Security (RLS)**, indeks B-Tree, proyeksi kolom spesifik, dan cache memori 2 menit (`alarmRepositoryService.ts`).

### 3. Prakiraan Cuaca Pagi & GPS (`expo-location` + Open-Meteo)
- Pilihan 9 kota di Indonesia (Malang, Batu, Surabaya, Jakarta, Bandung, Yogyakarta, Semarang, Denpasar, Makassar) serta **Lokasi Saya (GPS)** dengan *reverse geocoding*.
- Timeout GPS `10` detik (`Promise.race`) dengan fallback `getLastKnownPositionAsync()`, timeout HTTP `10` detik (`AbortController`), validasi numerik `Number.isFinite`, dan cache memori `3` menit (maks. 20 entri).
- Saran aktivitas pagi praktis otomatis (`getMorningWeatherTip()`) berdasarkan suhu, kode cuaca WMO, dan kecepatan angin.

### 4. Tantangan Bangun, Audio & Haptik
- Dua mode tantangan untuk mematikan dering alarm:
  - **Hitung Matematika** (`MathChallengeBox.tsx`) — soal aritmatika acak dengan 3 tingkat kesulitan (`Mudah`, `Sedang`, `Sulit`).
  - **Goyangkan HP** (`ShakeChallengeBox.tsx`) — sensor `Accelerometer` (`expo-sensors`) dengan target adaptif (`6×` / `10×` / `15×`), ambang batas `1.75 g`, *debounce* `300 ms`, throttling tampilan `250 ms`, dan fallback otomatis ke Matematika bila sensor tidak tersedia.
- **Audio Native (`expo-audio`)** mendukung *silent mode*, volume naik bertahap (*gentle fade-in*), watchdog `2.5` detik, dan chime lokal *offline* (`assets/sounds/offline-alarm.wav`).
- **Haptik (`expo-haptics`)**, animasi denyut halus (`react-native-reanimated`), serta kunci tombol kembali Android (`BackHandler`) selama alarm aktif berdering.

### 5. Notifikasi Lokal, Multi-Schedule Sync & Push (Modul 6)
- Halaman **Pusat Notifikasi** (`/notifications`) dengan 4 tab modular:
  - **Lokal**: pemicu instan, tertunda (`TIME_INTERVAL`), harian (`DAILY`), dan manajemen antrean terjadwal.
  - **Token Push**: pemeriksaan `Device.isDevice`, saluran Android prioritas `MAX` (`default` & `alarm-alerts`), dan pengambilan `ExponentPushToken`.
  - **Uji Remote**: kirim HTTP POST langsung ke `exp.host/--/api/v2/push/send` (timeout `12` detik) beserta pratinjau JSON dinamis.
  - **Log & Rute**: pemantau 3 listener siklus hidup (*Foreground*, *Background Tap*, *Cold-Start*) dan uji *deep link* ke `/alarm-detail`.
- Penjadwalan OS adaptif dengan `delivery: "alarmClock"` di Android (`DAILY`, `WEEKLY`, `DATE`, dan `TIME_INTERVAL` untuk snooze di channel `alarm-alerts`).
- Deduplikasi notifikasi berulang menggunakan stempel `notification.date`, pengecekan antrean OS *live* pada sinkronisasi latar belakang, serta pembersihan jadwal alarm akun saat *Sign Out*.

> **Catatan Sistem OS:**
> - Pada Android 10+ dan iOS, aplikasi yang benar-benar ditutup (*killed*) tidak dapat memaksa membuka layar tantangan tanpa ketukan pengguna pada banner notifikasi. Saat banner diketuk, alur *cold-start* langsung mengarahkan ke `/alarm-detail` dan membunyikan alarm sesuai preferensi tersimpan.
> - Push jarak jauh Android (**FCM v1**) pada Expo SDK 58 memerlukan **Development/Preview Build** (EAS Build), bukan Expo Go. Notifikasi lokal dan terjadwal berfungsi penuh di Expo Go.

### 6. Pengaturan, Profil & Statistik Bangun (`/settings`)
- Ringkasan profil akun, statistik sistem (total alarm, alarm aktif, antrean OS), dan **Statistik & Streak Bangun** (streak harian otomatis di-reset bila terputus >1 hari, rekor terbaik tetap tersimpan).
- Preferensi persisten: **Mode Gelap/Terang**, **Tantangan Default**, **Tingkat Kesulitan**, **Volume Fade-In**, dan **Buka Layar Dering Otomatis (Foreground)**.
- Tombol **Sinkronkan Semua Alarm Aktif ke OS** (`syncAllActiveAlarmsAsync()`) untuk menyegarkan jadwal secara massal.

---

## Struktur Proyek

```text
AFK-master/
├── assets/
│   ├── images/                  # Ikon aplikasi, splash screen, favicon
│   └── sounds/offline-alarm.wav # Nada dering chime lokal offline
├── docs/
│   ├── dokumentasi_alur_logika.html
│   └── Dokumentasi_Alur_Logika_Kode.pdf
├── scripts/
│   └── generate-logic-pdf.mjs   # Generator PDF dokumentasi (8 halaman A4)
├── supabase/
│   ├── schema.sql               # Skema profiles, alarms, trigger, indeks & RLS
│   └── seed_100k.sql            # Data uji skala besar
└── src/
    ├── app/                     # Rute Expo Router (_layout, index, alarm-detail, notifications, settings, login, register)
    ├── components/              # Komponen modular (AlarmCard, AlarmForm, MorningBriefingCard, ChallengeBox, tabs)
    ├── context/                 # ThemeContext, AuthContext, NotificationContext
    ├── data/                    # Daftar kota cuaca, preset waktu, dan ringtone
    ├── hooks/                   # useAlarmManager, useAlarmSimulation, useMorningBriefing, useLiveClock
    ├── services/                # Integrasi Supabase, Open-Meteo, GPS, Audio, Haptics, Notifikasi, SecureStore, Preferensi, Streak
    ├── styles/                  # StyleSheet per layar (mengikuti token DESIGN.md)
    ├── types/                   # Definisi TypeScript (alarm, notification, assets)
    └── utils/                   # Utilitas murni (timeUtils, mathChallengeUtils, shakeChallengeUtils)
```

---

## Prasyarat & Setup

### Prasyarat
- **Node.js LTS** (dan `npm`/`npx`)
- Proyek **Supabase** aktif (URL & Anon Key)
- **Expo Go** di perangkat fisik untuk pengujian cepat, atau **EAS CLI** untuk Development/Preview Build

### Langkah Instalasi

1. **Pasang dependensi**
   ```bash
   npm install
   ```

2. **Konfigurasi environment variable**
   Salin `.env.example` menjadi `.env`, lalu isi kredensial Supabase Anda:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
   ```
   > Jangan pernah melakukan commit file `.env` (sudah terdaftar di `.gitignore`).

3. **Siapkan database Supabase**
   Jalankan seluruh isi [supabase/schema.sql](supabase/schema.sql) di **Supabase Dashboard → SQL Editor** untuk membuat tabel `profiles`, `alarms`, trigger, indeks, dan kebijakan RLS.

4. **Jalankan server pengembangan**
   ```bash
   npx expo start
   ```

---

## Build Android dengan EAS (Opsional)

Untuk menghasilkan build mandiri (APK) sekaligus mengaktifkan Remote Push FCM v1 (`google-services.json` sudah dikonfigurasi):

```bash
# Development Build (dengan expo-dev-client)
npx eas-cli@latest build --profile development --platform android

# Preview APK mandiri untuk pengujian langsung di HP
npx eas-cli@latest build --profile preview --platform android
```

---

## Perintah Verifikasi & Dokumentasi

| Perintah | Fungsi |
| --- | --- |
| `npx tsc --noEmit` | Memeriksa keamanan tipe TypeScript secara ketat |
| `npx expo lint` | Menjalankan ESLint standar Expo SDK 58 |
| `npx expo-doctor` | Diagnostik kompatibilitas dependensi & konfigurasi |
| `npx expo export --platform web` | Memverifikasi bundling Metro & rute statis Web |
| `node scripts/generate-logic-pdf.mjs` | Menghasilkan ulang HTML & PDF dokumentasi alur logika (8 halaman A4) |

---

## Referensi Dokumentasi Proyek

- **Panduan Visual & Token Warna**: [DESIGN.md](DESIGN.md)
- **Dokumentasi Alur Logika Kode (PDF, 8 Halaman)**: [docs/Dokumentasi_Alur_Logika_Kode.pdf](docs/Dokumentasi_Alur_Logika_Kode.pdf)
- **Sumber HTML Dokumentasi**: [docs/dokumentasi_alur_logika.html](docs/dokumentasi_alur_logika.html)
- **Skema Basis Data Supabase**: [supabase/schema.sql](supabase/schema.sql)
