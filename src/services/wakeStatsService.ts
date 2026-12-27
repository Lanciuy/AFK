// Layanan penyimpanan lokal statistik bangun pagi dan streak penyelesaian tantangan alarm

import { secureStorageAdapter } from "@/services/secureStorageAdapter";

const WAKE_STATS_KEY = "afk_wake_stats_v1";

export interface WakeStats {
  currentStreak: number;
  bestStreak: number;
  totalCompleted: number;
  totalSnoozes: number;
  totalElapsedSeconds: number;
  lastCompletedDate: string | null;
}

const DEFAULT_WAKE_STATS: WakeStats = {
  currentStreak: 0,
  bestStreak: 0,
  totalCompleted: 0,
  totalSnoozes: 0,
  totalElapsedSeconds: 0,
  lastCompletedDate: null,
};

// Cache in-memory untuk menghindari pembacaan Keystore berulang
let cachedWakeStats: WakeStats | null = null;

// Membentuk kunci tanggal lokal YYYY-MM-DD
function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Menyimpan objek statistik bangun pagi ke cache & secureStorageAdapter
async function persistWakeStatsAsync(stats: WakeStats): Promise<WakeStats> {
  cachedWakeStats = { ...stats };
  try {
    await secureStorageAdapter.setItem(WAKE_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Abaikan kegagalan persistensi agar penyelesaian alarm tidak terhambat
  }
  return stats;
}

// Membaca angka non-negatif valid dari hasil parsing JSON penyimpanan lokal
function sanitizeNonNegativeNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : 0;
}

// Menormalkan streak saat hari ini atau kemarin belum memiliki penyelesaian
function normalizeActiveStreak(stats: WakeStats, now: Date): WakeStats {
  const todayKey = toLocalDateKey(now);
  const yesterday = new Date(now.getTime());
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterday);

  if (
    stats.lastCompletedDate !== todayKey &&
    stats.lastCompletedDate !== yesterdayKey
  ) {
    return { ...stats, currentStreak: 0 };
  }
  return { ...stats };
}

// Membaca statistik bangun pagi dari cache memori atau penyimpanan lokal perangkat
export async function getWakeStatsAsync(
  now: Date = new Date()
): Promise<WakeStats> {
  if (cachedWakeStats !== null) {
    return normalizeActiveStreak(cachedWakeStats, now);
  }

  try {
    const raw = await secureStorageAdapter.getItem(WAKE_STATS_KEY);
    if (!raw) {
      cachedWakeStats = { ...DEFAULT_WAKE_STATS };
      return { ...cachedWakeStats };
    }
    const parsed = JSON.parse(raw) as Partial<WakeStats>;
    cachedWakeStats = {
      currentStreak: sanitizeNonNegativeNumber(parsed.currentStreak),
      bestStreak: sanitizeNonNegativeNumber(parsed.bestStreak),
      totalCompleted: sanitizeNonNegativeNumber(parsed.totalCompleted),
      totalSnoozes: sanitizeNonNegativeNumber(parsed.totalSnoozes),
      totalElapsedSeconds: sanitizeNonNegativeNumber(
        parsed.totalElapsedSeconds
      ),
      lastCompletedDate:
        typeof parsed.lastCompletedDate === "string"
          ? parsed.lastCompletedDate
          : null,
    };
    return normalizeActiveStreak(cachedWakeStats, now);
  } catch {
    cachedWakeStats = { ...DEFAULT_WAKE_STATS };
    return { ...cachedWakeStats };
  }
}

// Mencatat keberhasilan menyelesaikan tantangan bangun pagi dan memperbarui streak harian
export async function recordWakeSuccessAsync(
  elapsedSeconds: number,
  now: Date = new Date()
): Promise<WakeStats> {
  const prev = await getWakeStatsAsync(now);
  const todayKey = toLocalDateKey(now);

  const yesterday = new Date(now.getTime());
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterday);

  let nextStreak = prev.currentStreak;
  if (prev.lastCompletedDate === todayKey) {
    nextStreak = Math.max(1, prev.currentStreak);
  } else if (prev.lastCompletedDate === yesterdayKey) {
    nextStreak = prev.currentStreak + 1;
  } else {
    nextStreak = 1;
  }

  const safeElapsed = Number.isFinite(elapsedSeconds)
    ? Math.max(0, Math.round(elapsedSeconds))
    : 0;

  const nextStats: WakeStats = {
    currentStreak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    totalCompleted: prev.totalCompleted + 1,
    totalSnoozes: prev.totalSnoozes,
    totalElapsedSeconds: prev.totalElapsedSeconds + safeElapsed,
    lastCompletedDate: todayKey,
  };

  return persistWakeStatsAsync(nextStats);
}

// Mencatat penggunaan tombol tunda (snooze) selama dering alarm
export async function recordSnoozeUsedAsync(): Promise<WakeStats> {
  const prev = await getWakeStatsAsync();
  const nextStats: WakeStats = {
    ...prev,
    totalSnoozes: prev.totalSnoozes + 1,
  };
  return persistWakeStatsAsync(nextStats);
}

// Menghapus seluruh riwayat statistik bangun pagi
export async function resetWakeStatsAsync(): Promise<WakeStats> {
  return persistWakeStatsAsync({ ...DEFAULT_WAKE_STATS });
}
