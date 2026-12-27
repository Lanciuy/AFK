// Layanan pemutaran audio alarm native berbasis modul expo-audio dengan fallback offline & gentle fade-in

import {
  AudioPlayer,
  type AudioSource,
  createAudioPlayer,
  setAudioModeAsync,
} from "expo-audio";
import { RINGTONE_AUDIO_MAP } from "@/data/alarmData";
import offlineAlarmAsset from "../../assets/sounds/offline-alarm.wav";

export const OFFLINE_RINGTONE_NAME = "Offline Chime (Lokal)";

// Instans player aktif, timer pratinjau, dan interval kenaikan volume bertahap
let activePlayer: AudioPlayer | null = null;
let previewTimeoutId: ReturnType<typeof setTimeout> | null = null;
let fadeIntervalId: ReturnType<typeof setInterval> | null = null;

// Menghentikan audio dan membersihkan seluruh alokasi memori & timer
export async function stopAlarmSoundAsync(): Promise<void> {
  if (previewTimeoutId !== null) {
    clearTimeout(previewTimeoutId);
    previewTimeoutId = null;
  }

  if (fadeIntervalId !== null) {
    clearInterval(fadeIntervalId);
    fadeIntervalId = null;
  }

  if (activePlayer) {
    try {
      activePlayer.pause();
      activePlayer.remove();
    } catch {
      // Abaikan kegagalan pelepasan player yang sudah dihentikan oleh sistem
    } finally {
      activePlayer = null;
    }
  }
}

// Membuat player audio, opsional menaikkan volume bertahap (gentle fade-in)
function startPlayerWithSource(
  source: AudioSource,
  loop: boolean,
  fadeIn: boolean
): void {
  const player = createAudioPlayer(source);
  const initialVolume = fadeIn ? 0.15 : 1.0;
  player.volume = initialVolume;
  player.loop = loop;

  activePlayer = player;
  player.play();

  if (fadeIn) {
    fadeIntervalId = setInterval(() => {
      if (activePlayer !== player) {
        if (fadeIntervalId !== null) {
          clearInterval(fadeIntervalId);
          fadeIntervalId = null;
        }
        return;
      }
      const nextVolume = Math.min(1.0, +(player.volume + 0.12).toFixed(2));
      player.volume = nextVolume;
      if (nextVolume >= 1.0 && fadeIntervalId !== null) {
        clearInterval(fadeIntervalId);
        fadeIntervalId = null;
      }
    }, 600);
  }
}

// Memutar nada dering alarm secara native dengan fallback otomatis ke chime lokal offline
export async function playAlarmSoundAsync(
  ringtoneName: string,
  loop = true,
  options?: { fadeIn?: boolean }
): Promise<void> {
  await stopAlarmSoundAsync();

  const shouldFadeIn = Boolean(options?.fadeIn && loop);

  try {
    // Memastikan audio tetap bersuara dalam silent mode
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: "duckOthers",
    });

    if (ringtoneName === OFFLINE_RINGTONE_NAME) {
      startPlayerWithSource(offlineAlarmAsset, loop, shouldFadeIn);
      return;
    }

    const audioUri =
      RINGTONE_AUDIO_MAP[ringtoneName] ??
      RINGTONE_AUDIO_MAP["Default"] ??
      "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3";

    try {
      startPlayerWithSource({ uri: audioUri }, loop, shouldFadeIn);
    } catch {
      // Fallback aman ke nada dering lokal saat tidak ada koneksi atau stream gagal dimuat
      startPlayerWithSource(offlineAlarmAsset, loop, shouldFadeIn);
    }
  } catch {
    return Promise.reject(
      new Error(`Gagal memuat audio nada dering "${ringtoneName}".`)
    );
  }
}

// Memutar pratinjau nada dering singkat lalu berhenti otomatis
export async function previewAlarmSoundAsync(
  ringtoneName: string,
  durationMs = 2000
): Promise<void> {
  await stopAlarmSoundAsync();
  await playAlarmSoundAsync(ringtoneName, false, { fadeIn: false });

  previewTimeoutId = setTimeout(() => {
    stopAlarmSoundAsync().catch(() => {
      // Pembersihan otomatis setelah durasi pratinjau selesai
    });
  }, durationMs);
}
