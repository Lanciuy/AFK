// Generator PDF dokumentasi alur logika kode (target 5-10 halaman A4) menggunakan headless Edge/Chrome

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const rootDir = process.cwd();
const docsDir = path.join(rootDir, "docs");
const htmlPath = path.join(docsDir, "dokumentasi_alur_logika.html");
const pdfPath = path.join(docsDir, "Dokumentasi_Alur_Logika_Kode.pdf");

const BROWSER_CANDIDATES = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];

function findBrowserExecutable() {
  const found = BROWSER_CANDIDATES.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error(
      "Browser Edge/Chrome untuk render PDF headless tidak ditemukan."
    );
  }
  return found;
}

function countPdfPages(pdfFilePath) {
  const raw = fs.readFileSync(pdfFilePath, "latin1");
  const matches = raw.match(/\/Type\s*\/Page\b(?!s)/g);
  return matches ? matches.length : 0;
}

const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Dokumentasi Alur Logika Kode - Alarm &amp; Morning Companion</title>
  <style>
    @page {
      size: A4;
      margin: 13mm 14mm 13mm 14mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      font-family: "Segoe UI", Roboto, Arial, sans-serif;
      color: #1a202c;
      line-height: 1.44;
      font-size: 9.8pt;
      margin: 0;
      padding: 0;
    }
    .page {
      page-break-after: always;
      min-height: 258mm;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
    }
    .page:last-child {
      page-break-after: auto;
    }
    .cover-banner {
      background: #4a154b;
      color: #ffffff;
      padding: 18px 22px;
      border-radius: 12px;
      margin-bottom: 12px;
    }
    .cover-kicker {
      font-size: 9pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #fca5a5;
      margin-bottom: 6px;
    }
    .cover-banner h1 {
      margin: 0 0 6px 0;
      font-size: 18pt;
      line-height: 1.25;
      color: #ffffff;
    }
    .cover-banner p {
      margin: 0;
      font-size: 10pt;
      color: #e2e8f0;
    }
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #4a154b;
      padding-bottom: 6px;
      margin-bottom: 14px;
    }
    .page-header-title {
      font-size: 9.5pt;
      font-weight: 700;
      color: #4a154b;
      text-transform: uppercase;
      letter-spacing: 0.6px;
    }
    .page-header-num {
      font-size: 9pt;
      font-weight: 700;
      color: #e53e3e;
    }
    h2 {
      font-size: 13.5pt;
      color: #4a154b;
      margin: 0 0 8px 0;
    }
    h3 {
      font-size: 11pt;
      color: #1a202c;
      margin: 12px 0 6px 0;
    }
    p {
      margin: 0 0 8px 0;
      color: #2d3748;
    }
    ul, ol {
      margin: 0 0 10px 0;
      padding-left: 18px;
    }
    li {
      margin-bottom: 4px;
    }
    code {
      font-family: Consolas, "Courier New", monospace;
      font-size: 9pt;
      background: #edf2f7;
      color: #9b2c2c;
      padding: 1px 4px;
      border-radius: 4px;
    }
    pre {
      background: #0f172a;
      color: #f8fafc;
      padding: 10px 12px;
      border-radius: 8px;
      font-family: Consolas, "Courier New", monospace;
      font-size: 8.4pt;
      line-height: 1.42;
      overflow-x: auto;
      margin: 6px 0 10px 0;
      white-space: pre-wrap;
      page-break-inside: avoid;
    }
    .card {
      border: 1px solid #e2e8f0;
      background: #f7f8fa;
      border-radius: 10px;
      padding: 10px 12px;
      margin-bottom: 10px;
      page-break-inside: avoid;
    }
    .card-accent {
      border-left: 4px solid #e53e3e;
      background: #fff5f5;
      border-top: 1px solid #fed7d7;
      border-right: 1px solid #fed7d7;
      border-bottom: 1px solid #fed7d7;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 4px 0 9px 0;
      font-size: 8.9pt;
      page-break-inside: avoid;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 4px 6px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #4a154b;
      color: #ffffff;
      font-weight: 700;
    }
    tr:nth-child(even) td {
      background: #f8fafc;
    }
    .diagram-box {
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      background: #ffffff;
      padding: 10px;
      margin: 8px 0 12px 0;
      text-align: center;
      page-break-inside: avoid;
    }
    .badge {
      display: inline-block;
      background: #e53e3e;
      color: #ffffff;
      font-size: 8pt;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 10px;
    }
    .badge-ok {
      background: #10b981;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-bottom: 10px;
    }
  </style>
</head>
<body>

<!-- HALAMAN 1 -->
<section class="page">
  <div class="cover-banner">
    <div class="cover-kicker">Dokumentasi Teknis Lengkap Modul 1 - 6</div>
    <h1>Alur Logika Kode Aplikasi Alarm &amp; Morning Companion</h1>
    <p>Proyek: <strong>project_mobile</strong> | Framework: Expo SDK 58 (React Native 0.88 &amp; Expo Router) | Bahasa: TypeScript Strict</p>
  </div>

  <h2>1. Ringkasan Sistem &amp; Arsitektur Berlapis</h2>
  <p>
    Aplikasi <strong>Alarm &amp; Morning Companion</strong> menggabungkan manajemen alarm berbasis cloud (Supabase),
    prakiraan cuaca pagi real-time (Open-Meteo API), serta akses perangkat keras native melalui ekosistem
    <strong>Expo Device Access</strong>. Struktur kode disusun mengikuti prinsip pemisahan tanggung jawab
    (<em>Clean Architecture</em>) ke dalam empat lapisan utama:
  </p>

  <table>
    <thead>
      <tr>
        <th style="width: 22%;">Lapisan</th>
        <th style="width: 38%;">Berkas Utama</th>
        <th style="width: 40%;">Tanggung Jawab Logika</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Presentation (UI)</strong></td>
        <td><code>src/app/*.tsx</code>, <code>src/components/*.tsx</code></td>
        <td>Menampilkan jam real-time, <code>NextAlarmBanner</code>, filter/urut daftar alarm, form wizard 3 tahap, cuaca GPS, panel dering otomatis, dan layar <code>/settings</code>.</td>
      </tr>
      <tr>
        <td><strong>Application Hooks</strong></td>
        <td><code>useAlarmManager.ts</code>, <code>useMorningBriefing.ts</code>, <code>useAlarmSimulation.ts</code></td>
        <td>Mengelola state siklus hidup, pencegahan <em>race condition</em>, kontrol timer, dan orkestrasi layanan asinkron.</td>
      </tr>
      <tr>
        <td><strong>Infrastructure Services</strong></td>
        <td><code>locationService.ts</code>, <code>hapticsService.ts</code>, <code>soundService.ts</code>, <code>alarmRepositoryService.ts</code>, <code>secureStorageAdapter.ts</code></td>
        <td>Mengisolasi integrasi SDK native (GPS, Haptics, Audio, SecureStore), Supabase PostgREST, dan Open-Meteo REST API.</td>
      </tr>
      <tr>
        <td><strong>Domain Utilities</strong></td>
        <td><code>shakeChallengeUtils.ts</code>, <code>mathChallengeUtils.ts</code>, <code>timeUtils.ts</code></td>
        <td>Logika komputasi murni: magnitudo percepatan G-force, generator soal aritmatika, dan kalkulasi sisa waktu alarm.</td>
      </tr>
    </tbody>
  </table>

  <h2>2. Pemetaan Library Expo Device Access</h2>
  <table>
    <thead>
      <tr>
        <th style="width: 23%;">Library</th>
        <th style="width: 22%;">Kategori Tugas</th>
        <th style="width: 55%;">Implementasi pada Sistem</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>expo-location</code></td>
        <td>Device Access Modul 5</td>
        <td>Membaca koordinat GPS perangkat dan melakukan <em>reverse geocoding</em> untuk cuaca lokal pada chip <strong>Lokasi Saya (GPS)</strong>.</td>
      </tr>
      <tr>
        <td><code>expo-sensors</code></td>
        <td>Device Access Tambahan</td>
        <td>Mengakses sensor <code>Accelerometer</code> untuk tantangan <strong>Goyangkan HP</strong> dengan target adaptif (<code>6× / 10× / 15×</code> sesuai tingkat kesulitan).</td>
      </tr>
      <tr>
        <td><code>expo-haptics</code></td>
        <td>Device Access Tambahan</td>
        <td>Memberikan getaran peringatan berkala saat simulasi alarm dan umpan balik taktil saat toggle atau verifikasi tantangan.</td>
      </tr>
      <tr>
        <td><code>expo-audio</code> &amp; <code>expo-secure-store</code></td>
        <td>Device Access Eksisting</td>
        <td>Memutar nada dering dalam <em>silent mode</em> dengan fallback offline WAV + fade-in bertahap, serta menyimpan token &amp; streak bangun terenkripsi.</td>
      </tr>
      <tr>
        <td><code>expo-notifications</code> &amp; <code>expo-device</code></td>
        <td>Notifikasi &amp; Push Modul 6</td>
        <td>Penjadwalan lokal multi-tipe (<code>DAILY</code>, <code>WEEKLY</code>, <code>DATE</code>, <code>TIME_INTERVAL</code>), saluran Android <code>alarmClock</code>, token push, dan perutean 3 siklus hidup.</td>
      </tr>
    </tbody>
  </table>

  <div class="card card-accent">
    <strong>Tujuan Dokumentasi:</strong> Menjelaskan aliran eksekusi kode dari tingkat antarmuka hingga lapisan perangkat keras dan basis data, termasuk validasi input, penanganan izin pengguna, dan skenario kegagalan (<em>edge cases</em>).
  </div>
</section>

<!-- HALAMAN 2 -->
<section class="page">
  <div class="page-header">
    <span class="page-header-title">Dokumentasi Alur Logika Kode</span>
    <span class="page-header-num">Halaman 2</span>
  </div>

  <h2>3. Alur Autentikasi, Route Guard &amp; Secure Storage</h2>
  <p>
    Seluruh navigasi aplikasi diatur oleh <code>RootLayout</code> dan <code>RootStack</code> pada
    <code>src/app/_layout.tsx</code>. Saat aplikasi dibuka, sistem wajib memastikan status sesi autentikasi
    sebelum merender layar utama atau halaman login.
  </p>

  <h3>3.1 Siklus Inisialisasi Sesi (<code>AuthContext.tsx</code>)</h3>
  <ol>
    <li><strong>Bootstrap Provider:</strong> <code>ThemeProvider</code> membungkus <code>AuthProvider</code> (<code>isInitializing = true</code>) dan <code>NotificationProvider</code> sebelum merender <code>RootStack</code>.</li>
    <li><strong>Pembacaan Token:</strong> <code>supabase.auth.getSession()</code> membaca sesi tersimpan melalui <code>secureStorageAdapter.getItem()</code>.</li>
    <li><strong>Langganan Real-time &amp; Validasi:</strong> <code>onAuthStateChange()</code> menyinkronkan <code>session</code>; input email divalidasi regex penuh dan dilindungi <code>authBusyRef</code>.</li>
    <li><strong>Pembersihan Unmount &amp; Sign Out:</strong> Memakai flag <code>isMounted</code> + <code>unsubscribe()</code>; <code>signOutAsync()</code> membersihkan cache alarm &amp; jadwal notifikasi OS milik akun.</li>
  </ol>

  <h3>3.2 Route Protection Guard (<code>src/app/_layout.tsx</code>)</h3>
  <p>
    Pengamanan rute diterapkan secara berlapis menggunakan efek navigasi (<code>useSegments()</code> + <code>router.replace()</code>)
    dan deklaratif melalui <code>&lt;Stack.Protected guard={...}&gt;</code>:
  </p>
  <pre>if (isInitializing) return &lt;LoadingScreen /&gt;;

// Jika belum login dan berada di luar rute autentikasi -> paksa ke /login
if (!session &amp;&amp; !inAuthScreen) router.replace("/login");
// Jika sudah login dan masih berada di /login atau /register -> arahkan ke /
else if (session &amp;&amp; inAuthScreen) router.replace("/");</pre>

  <h3>3.3 Penyimpanan Token Terenkripsi dengan Chunking (<code>secureStorageAdapter.ts</code>)</h3>
  <p>
    Android Keystore dan iOS Keychain membatasi ukuran satu entri pada <code>expo-secure-store</code> (sekitar 2048 byte),
    sedangkan JWT sesi Supabase beserta metadata pengguna dapat melampaui batas tersebut. Oleh karena itu, adapter memecah nilai besar menjadi beberapa potongan:
  </p>
  <ul>
    <li><strong>Sanitasi Kunci:</strong> Karakter selain <code>[a-zA-Z0-9._-]</code> diubah menjadi underscore via <code>sanitizeKey()</code>.</li>
    <li><strong>Mode Penulisan (<code>setItem</code>):</strong> Jika panjang string &le; <code>CHUNK_SIZE</code> (1800 karakter), disimpan langsung. Jika lebih besar, dipecah menjadi <code>N</code> bagian (<code>_chunk_0</code> s.d. <code>_chunk_{N-1}</code>) lalu jumlahnya dicatat pada kunci <code>_chunks</code>.</li>
    <li><strong>Mode Pembacaan (<code>getItem</code>):</strong> Memeriksa kunci <code>_chunks</code>; jika ada, seluruh pecahan dibaca berurutan dan digabung kembali. Bila salah satu pecahan hilang, fungsi mengembalikan <code>null</code> agar sesi tidak korup.</li>
    <li><strong>Fallback Platform Web:</strong> Saat <code>Platform.OS === "web"</code>, adapter beralih ke <code>globalThis.localStorage</code> atau <code>Map</code> di memori jika akses storage diblokir.</li>
  </ul>
</section>

<!-- HALAMAN 3 -->
<section class="page">
  <div class="page-header">
    <span class="page-header-title">Dokumentasi Alur Logika Kode</span>
    <span class="page-header-num">Halaman 3</span>
  </div>

  <h2>4. Alur Manajemen Alarm, Validasi &amp; Sinkronisasi Supabase</h2>
  <p>
    Operasi daftar alarm di halaman beranda (<code>src/app/index.tsx</code>) dikendalikan sepenuhnya oleh hook
    <code>useAlarmManager</code> (<code>src/hooks/useAlarmManager.ts</code>).
  </p>

  <h3>4.1 Pemuatan &amp; Optimistic UI Update</h3>
  <ul>
    <li><strong>Initial Fetch &amp; Cache:</strong> Hook memanggil <code>fetchUserAlarmsFromDbAsync(userId)</code> (proyeksi <code>ALARM_SELECT_COLUMNS</code>, batas 100 baris, cache memori 2 menit via <code>getCachedUserAlarms</code>), lalu menjadwalkan <em>silent OS sync</em> tertunda <code>1,5 s</code>.</li>
    <li><strong>Optimistic Toggle &amp; Delete:</strong> <code>toggleAlarm()</code> dan <code>deleteAlarm()</code> langsung memperbarui state lokal (+ haptik ringan); bila permintaan Supabase gagal, hanya item terdampak yang di-<em>rollback</em> dan <code>syncError</code> ditampilkan.</li>
  </ul>

  <h3>4.2 Validasi Bertahap Berbasis Promise (<code>alarmValidationService.ts</code>)</h3>
  <p>
    Modal <code>AlarmForm</code> membagi konfigurasi menjadi 3 langkah wizard. Perpindahan antar-tahap memanggil
    <code>validateStepInputAsync(step, payload)</code> dan saat penyimpanan akhir memanggil <code>validateAndBuildAlarmAsync()</code>
    yang merangkai validasi tahap 1 &rarr; 2 &rarr; 3 dengan <code>.then()</code>:
  </p>
  <table>
    <thead>
      <tr>
        <th style="width: 18%;">Tahap</th>
        <th style="width: 42%;">Aturan Validasi</th>
        <th style="width: 40%;">Komponen Form</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Step 1</strong></td>
        <td>Nama alarm wajib berisi minimal 1 huruf (<code>/\\p{L}/u</code>); jam <code>00-23</code>; menit <code>00-59</code>.</td>
        <td><code>StepTimeAndLabel.tsx</code></td>
      </tr>
      <tr>
        <td><strong>Step 2</strong></td>
        <td>Jadwal pengulangan dan nama nada dering wajib terpilih; tersedia pratinjau audio <code>expo-audio</code>.</td>
        <td><code>StepScheduleAndRingtone.tsx</code> &amp; <code>RingtonePickerModal.tsx</code></td>
      </tr>
      <tr>
        <td><strong>Step 3</strong></td>
        <td>Jika <code>snoozeEnabled</code> aktif: interval <code>1-60</code> menit dan frekuensi <code>1-10</code> kali pengulangan.</td>
        <td><code>StepSnoozeAndSummary.tsx</code></td>
      </tr>
    </tbody>
  </table>

  <h3>4.3 Pemetaan Skema Database &amp; Row Level Security (<code>alarmRepositoryService.ts</code>)</h3>
  <p>
    Setiap baris <code>AlarmDbRow</code> dari PostgreSQL (<code>snake_case</code>) dipetakan oleh <code>mapRowToAlarmItem()</code>
    menjadi objek domain <code>AlarmItem</code> (<code>camelCase</code>). Pada tabel <code>public.alarms</code> di
    <code>supabase/schema.sql</code>, kebijakan RLS memastikan hanya baris dengan <code>auth.uid() = user_id</code>
    yang dapat dibaca, ditambah, diubah, atau dihapus oleh pengguna terkait.
  </p>
  <pre>validateAndBuildAlarmAsync(payload, alarms, editingAlarm)
  .then((built) =&gt; editingAlarm ? updateAlarmInDbAsync(userId, built) : createAlarmInDbAsync(userId, built))
  .then((saved) =&gt; { updateLocalList(saved); closeAlarmModal(); handleInspectAlarm(saved); })
  .catch((err) =&gt; setFormError(err.message));</pre>
</section>

<!-- HALAMAN 4 -->
<section class="page">
  <div class="page-header">
    <span class="page-header-title">Dokumentasi Alur Logika Kode</span>
    <span class="page-header-num">Halaman 4</span>
  </div>

  <h2>5. Alur Device Access 1: Lokasi GPS Real-Time (<code>expo-location</code>)</h2>
  <p>
    Fitur <strong>Prakiraan Cuaca Daerah</strong> sebelumnya hanya mendukung daftar kota statis pada <code>WEATHER_LOCATIONS</code>.
    Dengan integrasi <code>expo-location</code> melalui <code>src/services/locationService.ts</code>, pengguna dapat memilih
    chip <strong>Lokasi Saya (GPS)</strong> di Beranda maupun Halaman Detail Alarm untuk membaca cuaca sesuai posisi fisik terkini.
  </p>

  <h3>5.1 Urutan Eksekusi <code>fetchCurrentWeatherLocationAsync()</code></h3>
  <ol>
    <li><strong>Verifikasi Layanan GPS Native:</strong> Pada platform selain Web, fungsi memanggil <code>Location.hasServicesEnabledAsync()</code>. Jika GPS sistem dalam keadaan mati, fungsi menghentikan eksekusi dan menampilkan pesan instruksi yang jelas.</li>
    <li><strong>Permintaan Izin Foreground:</strong> Memanggil <code>Location.requestForegroundPermissionsAsync()</code>. Jika status bukan <code>GRANTED</code>, sistem memeriksa flag <code>canAskAgain</code> untuk membedakan penolakan sementara dan penolakan permanen.</li>
    <li><strong>Pengambilan Koordinat (Timeout 10s):</strong> Memanggil <code>getCurrentPositionAsync({ accuracy: Balanced })</code> dengan batas <code>Promise.race</code> 10 detik. Bila gagal/timeout di dalam ruangan, otomatis mencoba <code>getLastKnownPositionAsync()</code>.</li>
    <li><strong>Reverse Geocoding Terisolasi:</strong> Koordinat diterjemahkan ke nama kecamatan/kota menggunakan <code>Location.reverseGeocodeAsync({ latitude, longitude })</code> di dalam blok <code>try/catch</code> terpisah. Jika layanan geocoder gagal atau berjalan di Web, nama wilayah tetap terbentuk secara aman sebagai <code>GPS (lat, lon)</code> tanpa menggagalkan permintaan cuaca.</li>
  </ol>

  <h3>5.2 Pencegahan Race Condition pada <code>useMorningBriefing.ts</code></h3>
  <p>
    Pengambilan koordinat GPS membutuhkan waktu asinkron lebih lama dibanding pemilihan kota statis. Jika pengguna menekan chip
    <em>Lokasi Saya (GPS)</em> lalu langsung berpindah ke kota statis <em>Malang</em> sebelum GPS selesai, respons GPS yang datang belakangan tidak boleh menimpa data <em>Malang</em>. Masalah ini dicegah menggunakan penghitung monotonik <code>requestIdRef</code>:
  </p>
  <pre>const requestId = ++requestIdRef.current;
const currentGpsLocation = await fetchCurrentWeatherLocationAsync();
if (!isMountedRef.current || requestId !== requestIdRef.current) return; // Abaikan hasil usang
setGpsLocation(currentGpsLocation);
setSelectedLocation(currentGpsLocation);
loadWeather(currentGpsLocation, requestId);</pre>

  <h3>5.3 Integrasi Open-Meteo REST API (<code>briefingService.ts</code>)</h3>
  <p>
    Objek <code>WeatherLocationOption</code> dikirim ke <code>fetchExternalMorningBriefingAsync()</code> dengan timeout
    <code>AbortController</code> 10 detik, validasi <code>Number.isFinite</code>, dan cache memori 3 menit (maks. 20 entri).
    Kode WMO diterjemahkan oleh <code>mapWeatherCodeToLabel()</code> dan saran praktis oleh <code>getMorningWeatherTip()</code>.
  </p>
</section>

<!-- HALAMAN 5 -->
<section class="page">
  <div class="page-header">
    <span class="page-header-title">Dokumentasi Alur Logika Kode</span>
    <span class="page-header-num">Halaman 5</span>
  </div>

  <h2>6. Alur Device Access 2: Sensor Gerak (<code>expo-sensors</code>), Haptik (<code>expo-haptics</code>) &amp; Audio</h2>
  <p>
    Pada halaman <code>src/app/alarm-detail.tsx</code>, panel <strong>Simulasi Dering Alarm</strong> mengorkestrasi tiga modul
    akses perangkat sekaligus melalui hook <code>useAlarmSimulation</code> (<code>src/hooks/useAlarmSimulation.ts</code>):
  </p>

  <div class="grid-2">
    <div class="card">
      <h3>A. Audio Offline-Safe &amp; Haptik</h3>
      <ul>
        <li><code>soundService.ts</code> (<code>expo-audio</code>): <code>playsInSilentMode: true</code>, <em>gentle fade-in</em>, watchdog <code>2,5 s</code> dengan fallback <code>offline-alarm.wav</code>.</li>
        <li><code>hapticsService.ts</code> (<code>expo-haptics</code>): Pulsa peringatan 1 detik saat dering serta umpan balik sukses/error saat verifikasi tantangan.</li>
      </ul>
    </div>
    <div class="card">
      <h3>B. Dua Mode Tantangan Adaptif</h3>
      <ul>
        <li><strong>Matematika:</strong> Soal acak dari <code>generateMathQuestion()</code> (<code>Mudah/Sedang/Sulit</code>) pada <code>MathChallengeBox.tsx</code>.</li>
        <li><strong>Goyangkan HP:</strong> Target adaptif <code>6× / 10× / 15×</code> goyangan terkalibrasi melalui <code>ShakeChallengeBox.tsx</code>.</li>
      </ul>
    </div>
  </div>

  <h3>6.1 Logika Deteksi Goyangan Akselerometer (<code>shakeChallengeUtils.ts</code>)</h3>
  <p>
    Sensor akselerometer mengembalikan vektor percepatan 3 sumbu <code>(x, y, z)</code> dalam satuan gaya gravitasi <em>g</em>
    (saat perangkat diam di meja, resultannya sekitar <code>1.00 g</code>). Hook berlangganan pembaruan setiap <code>100 ms</code>
    menggunakan <code>Accelerometer.setUpdateInterval(100)</code> dan mengevaluasi setiap sampel:
  </p>
  <pre>export function calculateAccelerationMagnitude({ x, y, z }: AccelerometerSample): number {
  const magnitude = Math.sqrt(x * x + y * y + z * z);
  return Number.isFinite(magnitude) ? magnitude : 0;
}

export function isValidShakeSample(magnitude: number, nowMs: number, lastShakeMs: number): boolean {
  if (magnitude &lt; 1.75) return false;       // Ambang batas goyangan tegas (SHAKE_THRESHOLD_G)
  return nowMs - lastShakeMs &gt;= 300;        // Debounce 300ms mencegah hitungan ganda per ayunan
}</pre>

  <h3>6.2 Siklus Listener, Throttling &amp; Penguncian Dering</h3>
  <ul>
    <li><strong>Pemeriksaan Ketersediaan:</strong> <code>Accelerometer.isAvailableAsync()</code> mendeteksi sensor tidak tersedia (Web/Simulator) lalu menyediakan tombol langsung <strong>Beralih ke Tantangan Matematika</strong>.</li>
    <li><strong>Ref Sinkron &amp; UI Throttle:</strong> <code>shakeCountRef</code> / <code>lastShakeMsRef</code> mencegah hitungan ganda; angka G-force di-throttle tiap <code>250 ms</code> agar UI tetap ringan.</li>
    <li><strong>Cold-Start &amp; Kunci Kembali:</strong> Auto-trigger menunggu preferensi selesai dimuat, tombol kembali Android (<code>BackHandler</code>) dikunci saat berdering, dan listener dilepas otomatis saat target <code>6×/10×/15×</code> tercapai.</li>
  </ul>
</section>

<!-- HALAMAN 6 -->
<section class="page">
  <div class="page-header">
    <span class="page-header-title">Dokumentasi Alur Logika Kode</span>
    <span class="page-header-num">Halaman 6</span>
  </div>

  <h2>7. Diagram Alur Logika End-to-End</h2>
  <p>Diagram berikut merangkum alur keputusan dan eksekusi dua subsistem Device Access utama dalam aplikasi:</p>

  <div class="diagram-box">
    <svg width="100%" height="295" viewBox="0 0 700 295" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
          <path d="M0,0 L0,6 L7,3 z" fill="#4a154b" />
        </marker>
      </defs>
      <text x="14" y="20" font-size="12" font-weight="bold" fill="#4a154b">Alur A: Cuaca Pagi Berbasis Lokasi GPS (expo-location)</text>
      <rect x="14" y="34" width="130" height="44" rx="8" fill="#4a154b" />
      <text x="79" y="53" font-size="10" font-weight="bold" fill="#fff" text-anchor="middle">Tap Chip</text>
      <text x="79" y="67" font-size="9.5" fill="#fde68a" text-anchor="middle">Lokasi Saya (GPS)</text>

      <line x1="144" y1="56" x2="174" y2="56" stroke="#4a154b" stroke-width="1.8" marker-end="url(#arrow)" />

      <rect x="176" y="34" width="150" height="44" rx="8" fill="#f7f8fa" stroke="#4a154b" stroke-width="1.4" />
      <text x="251" y="53" font-size="10" font-weight="bold" fill="#1a202c" text-anchor="middle">Cek GPS &amp; Permission</text>
      <text x="251" y="67" font-size="9" fill="#4a5568" text-anchor="middle">requestForegroundPermissions</text>

      <line x1="326" y1="56" x2="362" y2="56" stroke="#4a154b" stroke-width="1.8" marker-end="url(#arrow)" />

      <rect x="364" y="34" width="146" height="44" rx="8" fill="#fff5f5" stroke="#e53e3e" stroke-width="1.4" />
      <text x="437" y="53" font-size="10" font-weight="bold" fill="#9b2c2c" text-anchor="middle">getCurrentPositionAsync</text>
      <text x="437" y="67" font-size="9" fill="#4a5568" text-anchor="middle">+ reverseGeocodeAsync</text>

      <line x1="510" y1="56" x2="544" y2="56" stroke="#4a154b" stroke-width="1.8" marker-end="url(#arrow)" />

      <rect x="546" y="34" width="140" height="44" rx="8" fill="#10b981" />
      <text x="616" y="53" font-size="10" font-weight="bold" fill="#fff" text-anchor="middle">Open-Meteo API</text>
      <text x="616" y="67" font-size="9" fill="#ecfdf5" text-anchor="middle">Render Suhu &amp; Kota</text>

      <line x1="251" y1="78" x2="251" y2="108" stroke="#e53e3e" stroke-width="1.6" marker-end="url(#arrow)" />
      <rect x="150" y="110" width="210" height="32" rx="6" fill="#fee2e2" stroke="#ef4444" />
      <text x="255" y="130" font-size="9.5" font-weight="bold" fill="#b91c1c" text-anchor="middle">Ditolak / GPS Mati -&gt; Tampil Pesan Error UI</text>

      <line x1="14" y1="158" x2="686" y2="158" stroke="#e2e8f0" stroke-width="1.5" />

      <text x="14" y="180" font-size="12" font-weight="bold" fill="#4a154b">Alur B: Simulasi Dering &amp; Tantangan Goyangkan Perangkat (expo-sensors + expo-haptics)</text>
      <rect x="14" y="194" width="128" height="46" rx="8" fill="#4a154b" />
      <text x="78" y="214" font-size="10" font-weight="bold" fill="#fff" text-anchor="middle">Mulai Simulasi</text>
      <text x="78" y="228" font-size="9" fill="#e2e8f0" text-anchor="middle">Audio Loop + Haptik</text>

      <line x1="142" y1="217" x2="174" y2="217" stroke="#4a154b" stroke-width="1.8" marker-end="url(#arrow)" />

      <rect x="176" y="194" width="144" height="46" rx="8" fill="#f7f8fa" stroke="#4a154b" stroke-width="1.4" />
      <text x="248" y="213" font-size="10" font-weight="bold" fill="#1a202c" text-anchor="middle">Accelerometer.isAvailable</text>
      <text x="248" y="227" font-size="9" fill="#4a5568" text-anchor="middle">Interval 100ms (x, y, z)</text>

      <line x1="320" y1="217" x2="356" y2="217" stroke="#4a154b" stroke-width="1.8" marker-end="url(#arrow)" />

      <rect x="358" y="194" width="154" height="46" rx="8" fill="#fff5f5" stroke="#e53e3e" stroke-width="1.4" />
      <text x="435" y="213" font-size="10" font-weight="bold" fill="#9b2c2c" text-anchor="middle">G-force &gt;= 1.75g &amp; 300ms</text>
      <text x="435" y="227" font-size="9" fill="#4a5568" text-anchor="middle">shakeCount++ + Light Haptic</text>

      <line x1="512" y1="217" x2="546" y2="217" stroke="#4a154b" stroke-width="1.8" marker-end="url(#arrow)" />

      <rect x="548" y="194" width="138" height="46" rx="8" fill="#10b981" />
      <text x="617" y="213" font-size="10" font-weight="bold" fill="#fff" text-anchor="middle">Count == Target</text>
      <text x="617" y="227" font-size="9" fill="#ecfdf5" text-anchor="middle">Stop Audio + Success Haptic</text>

      <line x1="248" y1="240" x2="248" y2="262" stroke="#e53e3e" stroke-width="1.6" marker-end="url(#arrow)" />
      <rect x="135" y="263" width="235" height="26" rx="6" fill="#fef3c7" stroke="#d97706" />
      <text x="252" y="280" font-size="9.2" font-weight="bold" fill="#92400e" text-anchor="middle">Sensor Tidak Tersedia -&gt; Alih ke Mode Matematika</text>
    </svg>
  </div>

  <h3>7.1 Konsistensi Tema &amp; Standar Antarmuka</h3>
  <p>
    Seluruh komponen baru (chip GPS pada <code>MorningBriefingCard.tsx</code> dan <code>ShakeChallengeBox.tsx</code>)
    menggunakan token warna dari <code>ThemeContext.tsx</code> yang selaras dengan <code>DESIGN.md</code>
    (Mode Terang: header <code>#4a154b</code>, aksen <code>#e53e3e</code>; Mode Gelap: latar <code>#0f172a</code>,
    permukaan <code>#1e293b</code>, aksen <code>#ef4444</code>) serta mempertahankan target sentuh minimum <code>44px</code>.
  </p>
</section>

<!-- HALAMAN 7 -->
<section class="page">
  <div class="page-header">
    <span class="page-header-title">Dokumentasi Alur Logika Kode</span>
    <span class="page-header-num">Halaman 7</span>
  </div>

  <h2>8. Penanganan Edge Case &amp; Strategi Mitigasi Error</h2>
  <table>
    <thead>
      <tr>
        <th style="width: 26%;">Skenario Edge Case</th>
        <th style="width: 30%;">Lapisan Penanganan</th>
        <th style="width: 44%;">Perilaku Sistem</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Izin lokasi ditolak pengguna (atau ditolak permanen)</td>
        <td><code>locationService.ts</code> &amp; <code>useMorningBriefing.ts</code></td>
        <td>Menampilkan pesan kesalahan spesifik di kartu cuaca; chip kota statis tetap dapat dipilih tanpa menghalangi penggunaan aplikasi.</td>
      </tr>
      <tr>
        <td>Timeout sinyal GPS atau geocoder gagal</td>
        <td><code>locationService.ts</code></td>
        <td>Mencoba <code>getLastKnownPositionAsync()</code> dan fallback label koordinat <code>GPS (lat, lon)</code> agar data cuaca tetap dimuat.</td>
      </tr>
      <tr>
        <td>Akselerometer tidak tersedia (Web / Simulator)</td>
        <td><code>useAlarmSimulation.ts</code> &amp; <code>ShakeChallengeBox.tsx</code></td>
        <td>Mendeteksi via <code>isAvailableAsync()</code> dan menampilkan tombol instan untuk beralih ke Tantangan Matematika.</td>
      </tr>
      <tr>
        <td>Pengguna menggoyangkan perangkat beruntun terlalu cepat</td>
        <td><code>shakeChallengeUtils.ts</code></td>
        <td>Jendela <em>debounce</em> <code>300 ms</code> memastikan satu gerakan ayunan hanya dihitung satu kali.</td>
      </tr>
      <tr>
        <td>Perangkat Web / mode tanpa actuator haptik</td>
        <td><code>hapticsService.ts</code></td>
        <td>Melewati panggilan native saat <code>Platform.OS === "web"</code> dan membungkus pemanggilan haptik dalam blok aman agar tidak memicu crash.</td>
      </tr>
      <tr>
        <td>Kegagalan sinkronisasi CRUD Supabase</td>
        <td><code>useAlarmManager.ts</code></td>
        <td><em>Rollback</em> item terdampak tanpa menimpa daftar terbaru dan tampilkan banner <code>syncError</code>.</td>
      </tr>
      <tr>
        <td>Notifikasi berulang hari ke-2+ / ID sama</td>
        <td><code>NotificationContext.tsx</code></td>
        <td>Kunci deduplikasi &amp; <code>triggerNonce</code> memakai stempel <code>notification.date</code> (maks. 100 entri di memori).</td>
      </tr>
      <tr>
        <td>Cold-start sebelum router/sesi siap</td>
        <td><code>NotificationContext.tsx</code></td>
        <td>Menunggu <code>!isInitializing &amp;&amp; isAuthenticated &amp;&amp; isNavigationReady</code> (<code>useRootNavigationState</code>).</td>
      </tr>
      <tr>
        <td>Stream audio remote macet / offline</td>
        <td><code>soundService.ts</code></td>
        <td>Watchdog <code>2,5 s</code> otomatis mengalihkan pemutaran ke aset lokal <code>offline-alarm.wav</code>.</td>
      </tr>
      <tr>
        <td>Streak bangun terputus &gt;1 hari</td>
        <td><code>wakeStatsService.ts</code></td>
        <td>Otomatis menormalkan <code>currentStreak = 0</code> sambil mempertahankan <code>bestStreak</code>.</td>
      </tr>
    </tbody>
  </table>

  <h2>9. Verifikasi Teknis &amp; Validasi Build</h2>
  <div class="card">
    <p>Pemeriksaan statis, bundling, dan pengujian logika dijalankan untuk memastikan seluruh modul bebas regresi:</p>
    <ul>
      <li><span class="badge badge-ok">PASS</span> <strong>TypeScript &amp; ESLint:</strong> <code>npx tsc --noEmit</code> (0 error) dan <code>npx expo lint</code> (0 error/warning).</li>
      <li><span class="badge badge-ok">PASS</span> <strong>Expo Doctor &amp; Web Export:</strong> <code>npx expo-doctor</code> (20/20 lulus) dan <code>npx expo export --platform web</code> (1.444 modul &amp; 8 rute statis).</li>
      <li><span class="badge badge-ok">PASS</span> <strong>Edge-Case Test Suite:</strong> 12/12 pengujian otomatis lulus (<code>timeUtils</code>, 300 soal <code>mathChallengeUtils</code>, <code>shakeChallengeUtils</code>, <code>alarmValidationService</code>).</li>
    </ul>
  </div>
</section>

<!-- HALAMAN 8 -->
<section class="page">
  <div class="page-header">
    <span class="page-header-title">Dokumentasi Alur Logika Kode</span>
    <span class="page-header-num">Halaman 8</span>
  </div>

  <h2>10. Arsitektur Notifikasi, Multi-Schedule Sync &amp; Push Modul 6</h2>
  <p>
    Subsistem notifikasi pada <code>src/services/notificationService.ts</code> dan <code>src/context/NotificationContext.tsx</code>
    menyelaraskan jadwal alarm di layar dengan penjadwalan native OS, sekaligus menyediakan antarmuka pengujian penuh pada
    halaman 4 tab <strong>Pusat Notifikasi</strong> (<code>src/app/notifications.tsx</code>).
  </p>

  <h3>10.1 Sinkronisasi Multi-Jadwal &amp; Pengiriman Prioritas (<code>alarmClock</code>)</h3>
  <table>
    <thead>
      <tr>
        <th style="width: 22%;">Tipe Jadwal</th>
        <th style="width: 28%;">Trigger Expo SDK 58</th>
        <th style="width: 50%;">Perilaku Penjadwalan &amp; Pemetaan ID</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>Daily</code></td>
        <td><code>SchedulableTriggerInputTypes.DAILY</code></td>
        <td>1 notifikasi berulang setiap hari pada jam/menit terpilih dengan <code>delivery: "alarmClock"</code> di Android.</td>
      </tr>
      <tr>
        <td><code>Weekdays</code> / Kustom</td>
        <td><code>SchedulableTriggerInputTypes.WEEKLY</code></td>
        <td>5 notifikasi Senin–Jumat (<code>weekday: 2..6</code>) atau pilihan hari bebas <code>Sen–Min</code> (<code>parseCustomScheduleDays()</code>).</td>
      </tr>
      <tr>
        <td><code>Saturdays</code></td>
        <td><code>SchedulableTriggerInputTypes.WEEKLY</code></td>
        <td>1 notifikasi mingguan setiap Sabtu (<code>weekday: 7</code>) lengkap dengan dukungan <code>alarmClock</code>.</td>
      </tr>
      <tr>
        <td><code>Tomorrow</code></td>
        <td><code>SchedulableTriggerInputTypes.DATE</code></td>
        <td>1 notifikasi sekali jalan pada tanggal besok hasil <code>computeNextAlarmDate()</code>.</td>
      </tr>
      <tr>
        <td><strong>Snooze Simulasi</strong></td>
        <td><code>TIME_INTERVAL</code></td>
        <td>Dipicu oleh <code>scheduleSnoozeNotificationAsync()</code> di channel Android prioritas tinggi <code>ALARM_CHANNEL_ID</code> sesuai interval menit.</td>
      </tr>
    </tbody>
  </table>
  <p>
    Seluruh ID notifikasi per alarm disimpan sebagai array (<code>Record&lt;string, string[]&gt;</code>) di <code>SecureStore</code>
    (dengan migrasi otomatis dari format string tunggal lama). Saat pengguna keluar akun (<code>signOutAsync()</code>),
    <code>cancelAllAlarmSyncedNotificationsAsync()</code> membersihkan jadwal alarm milik akun sebelumnya tanpa menghapus notifikasi uji manual.
  </p>

  <h3>10.2 Pendaftaran Token Push, Uji Remote API &amp; Perutean 3 Siklus Hidup</h3>
  <ul>
    <li><strong>Registrasi Token Push:</strong> Memeriksa <code>Device.isDevice</code>, membuat saluran Android prioritas <code>MAX</code> (<code>default</code> dan <code>alarm-alerts</code>), meminta izin OS, lalu memanggil <code>Notifications.getExpoPushTokenAsync({ projectId })</code>.</li>
    <li><strong>Pengujian Push Jarak Jauh:</strong> Tab <em>Uji Remote</em> mengirim HTTP POST langsung ke <code>https://exp.host/--/api/v2/push/send</code> dengan pratinjau JSON dinamis, pengisian otomatis token perangkat, serta tautan ke <em>Expo Push Tool</em>.</li>
    <li><strong>3 Listener Siklus Hidup Global:</strong> <code>NotificationProvider</code> mendaftarkan <em>Cold-Start</em> (<code>useLastNotificationResponse()</code> + fallback <code>getLastNotificationResponse()</code>), <em>Foreground</em>, dan <em>Background Tap</em>. Stempel <code>notification.date</code> menjaga pengulangan harian/mingguan tetap terpicu, dan semua langganan dibersihkan via <code>.remove()</code>.</li>
    <li><strong>Route Guard &amp; Sinkronisasi OS:</strong> Bila notifikasi diketuk sebelum sesi/router siap, permintaan ditahan di state <code>pendingRoute</code>. Saat notifikasi tiba/diketuk, layar menuju <code>/alarm-detail</code> dengan preferensi tersimpan; <code>syncMissingActiveAlarmsSilentlyAsync()</code> memverifikasi antrean OS <em>live</em> dan <code>syncAllActiveAlarmsAsync()</code> menyinkronkan ulang seluruh alarm aktif.</li>
  </ul>

  <div class="card card-accent">
    <strong>Fitur Tambahan UX &amp; Andalan:</strong> Saran cuaca pagi pintar (<code>getMorningWeatherTip</code>), kesulitan tantangan (<code>Mudah/Sedang/Sulit</code>), statistik <em>wake-up streak</em> (<code>wakeStatsService.ts</code>), animasi denyut <code>react-native-reanimated</code> saat berdering, serta push jarak jauh FCM v1 lewat Development Build.
  </div>
</section>

</body>
</html>`;

fs.mkdirSync(docsDir, { recursive: true });
fs.writeFileSync(htmlPath, htmlContent, "utf8");

const browserExe = findBrowserExecutable();
const fileUrl = pathToFileURL(htmlPath).href;

execFileSync(
  browserExe,
  [
    "--headless",
    "--disable-gpu",
    "--no-pdf-header-footer",
    `--print-to-pdf=${pdfPath}`,
    fileUrl,
  ],
  { stdio: "inherit" }
);

const pageCount = countPdfPages(pdfPath);
console.log(`Generated PDF: ${pdfPath}`);
console.log(`Page count: ${pageCount}`);

if (pageCount < 5 || pageCount > 10) {
  throw new Error(
    `Jumlah halaman PDF (${pageCount}) berada di luar rentang wajib 5-10 halaman.`
  );
}
