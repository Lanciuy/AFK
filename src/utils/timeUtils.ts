// Utilitas pemformatan waktu dan konversi data cuaca

// Format tanggal ke string waktu jam:menit:detik (HH:MM:SS)
export function formatTimeHMS(date: Date): string {
  if (Number.isNaN(date.getTime())) {
    return "--:--:--";
  }
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

// Mengembalikan sapaan Bahasa Indonesia sesuai jam lokal perangkat
export function getTimeGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour >= 4 && hour < 11) return "Selamat Pagi";
  if (hour >= 11 && hour < 15) return "Selamat Siang";
  if (hour >= 15 && hour < 18) return "Selamat Sore";
  return "Selamat Malam";
}

// Format detik ke string durasi menit:detik (MM:SS)
export function formatElapsedMMSS(totalSeconds: number): string {
  const safeSeconds = Number.isFinite(totalSeconds)
    ? Math.max(0, Math.floor(totalSeconds))
    : 0;
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

// Opsi 7 hari dalam sepekan (urut Senin → Minggu) untuk pemilih jadwal bebas
export const WEEKDAY_PICKER_OPTIONS = [
  { key: "Sen", label: "Sen", jsDay: 1, expoWeekday: 2 },
  { key: "Sel", label: "Sel", jsDay: 2, expoWeekday: 3 },
  { key: "Rab", label: "Rab", jsDay: 3, expoWeekday: 4 },
  { key: "Kam", label: "Kam", jsDay: 4, expoWeekday: 5 },
  { key: "Jum", label: "Jum", jsDay: 5, expoWeekday: 6 },
  { key: "Sab", label: "Sab", jsDay: 6, expoWeekday: 7 },
  { key: "Min", label: "Min", jsDay: 0, expoWeekday: 1 },
] as const;

// Membaca daftar hari kustom (jsDay 0=Min..6=Sab) dari teks jadwal seperti "Sen, Rab, Jum"
export function parseCustomScheduleDays(schedule: string): number[] {
  const normalized = schedule.trim().toLowerCase();
  if (
    !normalized ||
    normalized === "daily" ||
    normalized === "weekdays" ||
    normalized === "saturdays" ||
    normalized === "saturday" ||
    normalized === "tomorrow"
  ) {
    return [];
  }

  const parts = normalized
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const matched = new Set<number>();
  for (const part of parts) {
    const found = WEEKDAY_PICKER_OPTIONS.find(
      (opt) => opt.key.toLowerCase() === part
    );
    if (found) {
      matched.add(found.jsDay);
    }
  }

  return Array.from(matched);
}

// Mengembalikan seluruh hari yang aktif untuk sebuah preset maupun jadwal kustom
export function getSelectedDaysForSchedule(schedule: string): number[] {
  const normalized = schedule.trim().toLowerCase();
  if (normalized === "daily") {
    return [1, 2, 3, 4, 5, 6, 0];
  }
  if (normalized === "weekdays") {
    return [1, 2, 3, 4, 5];
  }
  if (normalized === "saturdays" || normalized === "saturday") {
    return [6];
  }
  if (normalized === "tomorrow") {
    return [];
  }
  return parseCustomScheduleDays(schedule);
}

// Memformat pilihan hari (jsDay 0..6) kembali ke label preset atau daftar singkat "Sen, Rab, Jum"
export function formatCustomScheduleDays(jsDays: number[]): string {
  const uniqueSet = new Set(jsDays.filter((d) => d >= 0 && d <= 6));
  if (uniqueSet.size === 0 || uniqueSet.size === 7) {
    return "Daily";
  }

  const weekdays = [1, 2, 3, 4, 5];
  if (uniqueSet.size === 5 && weekdays.every((d) => uniqueSet.has(d))) {
    return "Weekdays";
  }

  if (uniqueSet.size === 1 && uniqueSet.has(6)) {
    return "Saturdays";
  }

  return WEEKDAY_PICKER_OPTIONS.filter((opt) => uniqueSet.has(opt.jsDay))
    .map((opt) => opt.label)
    .join(", ");
}

// Menghitung waktu bunyi alarm berikutnya berdasarkan jam (HH:MM) dan jadwal pengulangan
export function computeNextAlarmDate(
  targetTime: string,
  schedule: string = "Daily",
  now: Date = new Date()
): Date {
  const [rawHour = "7", rawMin = "0"] = targetTime.split(":");
  const parsedHour = Number.parseInt(rawHour, 10);
  const parsedMin = Number.parseInt(rawMin, 10);
  const hour =
    Number.isFinite(parsedHour) && parsedHour >= 0 && parsedHour <= 23
      ? parsedHour
      : 7;
  const minute =
    Number.isFinite(parsedMin) && parsedMin >= 0 && parsedMin <= 59
      ? parsedMin
      : 0;

  const candidate = new Date(now.getTime());
  candidate.setSeconds(0, 0);
  candidate.setHours(hour, minute, 0, 0);

  const normalizedSchedule = schedule.trim().toLowerCase();

  if (normalizedSchedule === "tomorrow") {
    candidate.setDate(now.getDate() + 1);
    return candidate;
  }

  if (
    normalizedSchedule === "saturdays" ||
    normalizedSchedule === "saturday"
  ) {
    while (candidate.getDay() !== 6 || candidate.getTime() <= now.getTime()) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate;
  }

  if (normalizedSchedule === "weekdays") {
    while (
      candidate.getDay() === 0 ||
      candidate.getDay() === 6 ||
      candidate.getTime() <= now.getTime()
    ) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate;
  }

  const customDays = parseCustomScheduleDays(schedule);
  if (customDays.length > 0) {
    for (let i = 0; i < 8; i += 1) {
      if (
        customDays.includes(candidate.getDay()) &&
        candidate.getTime() > now.getTime()
      ) {
        return candidate;
      }
      candidate.setDate(candidate.getDate() + 1);
    }
  }

  // Default: Daily (hari ini jika belum lewat, besok jika sudah lewat)
  if (candidate.getTime() <= now.getTime()) {
    candidate.setDate(candidate.getDate() + 1);
  }
  return candidate;
}

// Menghitung selisih waktu menuju jam alarm berbunyi berikutnya sesuai jadwal
export function calculateRemainingTime(
  targetTime: string,
  schedule?: string,
  now: Date = new Date()
): string {
  const nextDate = computeNextAlarmDate(targetTime, schedule ?? "Daily", now);
  const diffMs = nextDate.getTime() - now.getTime();
  const totalMinutes = Math.max(0, Math.ceil(diffMs / 60000));

  if (totalMinutes <= 0) {
    return "Kurang dari 1 menit lagi";
  }

  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const mins = totalMinutes % 60;

  if (days > 0) {
    if (hours > 0) {
      return `${days} hari ${hours} jam lagi`;
    }
    if (mins > 0) {
      return `${days} hari ${mins} menit lagi`;
    }
    return `${days} hari lagi`;
  }

  if (hours === 0) {
    return `${mins} menit lagi`;
  }

  if (mins === 0) {
    return `${hours} jam lagi`;
  }

  return `${hours} jam ${mins} menit lagi`;
}

// Konversi kode cuaca WMO ke label Bahasa Indonesia
export function mapWeatherCodeToLabel(code: number): string {
  if (code === 0) return "Cerah";
  if (code >= 1 && code <= 3) return "Cerah Berawan";
  if (code >= 45 && code <= 48) return "Berkabut";
  if (code >= 51 && code <= 55) return "Gerimis Ringan";
  if (code >= 61 && code <= 65) return "Hujan";
  if (code >= 71 && code <= 77) return "Salju";
  if (code >= 80 && code <= 82) return "Hujan Lebat";
  if (code >= 95 && code <= 99) return "Badai Petir";
  return "Berawan";
}

// Menghasilkan saran pagi praktis berdasarkan suhu, kode cuaca WMO, dan kecepatan angin
export function getMorningWeatherTip(
  temperature: number,
  weatherCode: number,
  windSpeed: number
): string {
  if (weatherCode >= 95) {
    return "Waspada badai petir, siapkan jas hujan dan tunda aktivitas luar ruangan.";
  }
  if (weatherCode >= 51 && weatherCode <= 82) {
    return "Siapkan payung atau jas hujan sebelum berangkat beraktivitas.";
  }
  if (weatherCode >= 45 && weatherCode <= 48) {
    return "Jarak pandang berkabut, berkendaralah dengan ekstra hati-hati.";
  }
  if (temperature <= 20) {
    return "Udara pagi cukup sejuk, kenakan jaket atau pakaian hangat.";
  }
  if (temperature >= 32) {
    return "Cuaca cukup terik, perbanyak minum air putih sebelum beraktivitas.";
  }
  if (windSpeed >= 25) {
    return "Angin bertiup cukup kencang, amankan perlengkapan saat berkendara.";
  }
  return "Cuaca bersahabat — waktu ideal untuk peregangan atau olahraga pagi ringan.";
}
