// Layanan penyimpanan preferensi pengguna lokal dengan cache memori agar akses antar-layar instan

import { secureStorageAdapter } from "@/services/secureStorageAdapter";
import type {
  AlarmChallengeDifficulty,
  AlarmChallengeMode,
} from "@/types/alarm";

const DEFAULT_CHALLENGE_KEY = "afk_default_challenge_mode";
const AUTO_OPEN_FG_KEY = "afk_auto_open_foreground_alarm";
const CHALLENGE_DIFFICULTY_KEY = "afk_challenge_difficulty";
const FADE_IN_VOLUME_KEY = "afk_fade_in_volume";

// Cache in-memory untuk menghindari pembacaan Keystore/SecureStore berulang kali
let cachedDefaultChallenge: AlarmChallengeMode | null = null;
let cachedAutoOpenFg: boolean | null = null;
let cachedDifficulty: AlarmChallengeDifficulty | null = null;
let cachedFadeIn: boolean | null = null;

// Membaca mode tantangan bangun pagi default (matematika atau goyangkan perangkat)
export async function getDefaultChallengeModeAsync(): Promise<AlarmChallengeMode> {
  if (cachedDefaultChallenge !== null) {
    return cachedDefaultChallenge;
  }

  try {
    const saved = await secureStorageAdapter.getItem(DEFAULT_CHALLENGE_KEY);
    cachedDefaultChallenge = saved === "shake" ? "shake" : "math";
  } catch {
    cachedDefaultChallenge = "math";
  }
  return cachedDefaultChallenge;
}

// Menyimpan pilihan mode tantangan bangun pagi default
export async function setDefaultChallengeModeAsync(
  mode: AlarmChallengeMode
): Promise<void> {
  cachedDefaultChallenge = mode;
  try {
    await secureStorageAdapter.setItem(DEFAULT_CHALLENGE_KEY, mode);
  } catch {
    // Abaikan kegagalan persistensi agar UI tetap responsif
  }
}

// Membaca preferensi apakah notifikasi alarm saat aplikasi terbuka langsung membuka layar dering
export async function getAutoOpenOnForegroundAlarmAsync(): Promise<boolean> {
  if (cachedAutoOpenFg !== null) {
    return cachedAutoOpenFg;
  }

  try {
    const saved = await secureStorageAdapter.getItem(AUTO_OPEN_FG_KEY);
    cachedAutoOpenFg = saved !== "false";
  } catch {
    cachedAutoOpenFg = true;
  }
  return cachedAutoOpenFg;
}

// Menyimpan preferensi auto-open layar dering saat aplikasi sedang terbuka (foreground)
export async function setAutoOpenOnForegroundAlarmAsync(
  enabled: boolean
): Promise<void> {
  cachedAutoOpenFg = enabled;
  try {
    await secureStorageAdapter.setItem(
      AUTO_OPEN_FG_KEY,
      enabled ? "true" : "false"
    );
  } catch {
    // Abaikan kegagalan persistensi agar UI tetap responsif
  }
}

// Membaca tingkat kesulitan tantangan bangun pagi (mudah, sedang, atau sulit)
export async function getChallengeDifficultyAsync(): Promise<AlarmChallengeDifficulty> {
  if (cachedDifficulty !== null) {
    return cachedDifficulty;
  }

  try {
    const saved = await secureStorageAdapter.getItem(CHALLENGE_DIFFICULTY_KEY);
    cachedDifficulty =
      saved === "easy" || saved === "medium" || saved === "hard"
        ? saved
        : "medium";
  } catch {
    cachedDifficulty = "medium";
  }
  return cachedDifficulty;
}

// Menyimpan tingkat kesulitan tantangan bangun pagi
export async function setChallengeDifficultyAsync(
  difficulty: AlarmChallengeDifficulty
): Promise<void> {
  cachedDifficulty = difficulty;
  try {
    await secureStorageAdapter.setItem(CHALLENGE_DIFFICULTY_KEY, difficulty);
  } catch {
    // Abaikan kegagalan persistensi agar UI tetap responsif
  }
}

// Membaca preferensi volume naik bertahap (gentle fade-in) saat alarm berbunyi
export async function getFadeInVolumeAsync(): Promise<boolean> {
  if (cachedFadeIn !== null) {
    return cachedFadeIn;
  }

  try {
    const saved = await secureStorageAdapter.getItem(FADE_IN_VOLUME_KEY);
    cachedFadeIn = saved !== "false";
  } catch {
    cachedFadeIn = true;
  }
  return cachedFadeIn;
}

// Menyimpan preferensi volume naik bertahap (gentle fade-in) saat alarm berbunyi
export async function setFadeInVolumeAsync(enabled: boolean): Promise<void> {
  cachedFadeIn = enabled;
  try {
    await secureStorageAdapter.setItem(
      FADE_IN_VOLUME_KEY,
      enabled ? "true" : "false"
    );
  } catch {
    // Abaikan kegagalan persistensi agar UI tetap responsif
  }
}
