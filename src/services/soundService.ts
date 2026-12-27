// Layanan pemutaran audio alarm native berbasis modul expo-audio dengan anti-overlap, watchdog offline & gentle fade-in

import {
  AudioPlayer,
  type AudioSource,
  createAudioPlayer,
  setAudioModeAsync,
} from "expo-audio";
import { RINGTONE_AUDIO_MAP } from "@/data/alarmData";
import offlineAlarmAsset from "../../assets/sounds/offline-alarm.wav";

export const OFFLINE_RINGTONE_NAME = "Offline Chime (Lokal)";
const REMOTE_FALLBACK_TIMEOUT_MS = 2500;

// Instans player aktif, timer pratinjau, fade-in, watchdog offline, dan penghitung generasi
let activePlayer: AudioPlayer | null = null;
let previewTimeoutId: ReturnType<typeof setTimeout> | null = null;
let fadeIntervalId: ReturnType<typeof setInterval> | null = null;
let fallbackWatchdogId: ReturnType<typeof setTimeout> | null = null;
let playGeneration = 0;

// Melepaskan instans player tertentu secara aman
function disposePlayer(player: AudioPlayer | null): void {
  if (!player) return;
  try {
    player.pause();
    player.remove();
  } catch {
    // Abaikan kegagalan pelepasan player yang sudah dihentikan oleh sistem
  }
}

// Menghentikan audio dan membersihkan seluruh alokasi memori & timer
export async function stopAlarmSoundAsync(): Promise<void> {
  playGeneration += 1;

  if (previewTimeoutId !== null) {
    clearTimeout(previewTimeoutId);
    previewTimeoutId = null;
  }

  if (fadeIntervalId !== null) {
    clearInterval(fadeIntervalId);
    fadeIntervalId = null;
  }

  if (fallbackWatchdogId !== null) {
    clearTimeout(fallbackWatchdogId);
    fallbackWatchdogId = null;
  }

  const playerToDispose = activePlayer;
  activePlayer = null;
  disposePlayer(playerToDispose);
}

// Membuat player audio, opsional menaikkan volume bertahap (gentle fade-in)
function startPlayerWithSource(
  source: AudioSource,
  loop: boolean,
  fadeIn: boolean,
  currentGen: number
): AudioPlayer {
  const player = createAudioPlayer(source);
  const initialVolume = fadeIn ? 0.15 : 1.0;
  player.volume = initialVolume;
  player.loop = loop;

  activePlayer = player;
  player.play();

  if (fadeIn) {
    fadeIntervalId = setInterval(() => {
      try {
        if (currentGen !== playGeneration || activePlayer !== player) {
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
      } catch {
        if (fadeIntervalId !== null) {
          clearInterval(fadeIntervalId);
          fadeIntervalId = null;
        }
      }
    }, 600);
  }

  return player;
}

// Memutar nada dering alarm secara native dengan anti-overlap & watchdog fallback offline
export async function playAlarmSoundAsync(
  ringtoneName: string,
  loop = true,
  options?: { fadeIn?: boolean }
): Promise<void> {
  await stopAlarmSoundAsync();
  const currentGen = ++playGeneration;
  const shouldFadeIn = Boolean(options?.fadeIn && loop);

  try {
    // Memastikan audio tetap bersuara dalam silent mode
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: "duckOthers",
    });

    // Abaikan jika ada permintaan stop/play baru selama menunggu setAudioModeAsync
    if (currentGen !== playGeneration) {
      return;
    }

    if (ringtoneName === OFFLINE_RINGTONE_NAME) {
      startPlayerWithSource(offlineAlarmAsset, loop, shouldFadeIn, currentGen);
      return;
    }

    const audioUri =
      RINGTONE_AUDIO_MAP[ringtoneName] ??
      RINGTONE_AUDIO_MAP["Default"] ??
      "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3";

    try {
      const remotePlayer = startPlayerWithSource(
        { uri: audioUri },
        loop,
        shouldFadeIn,
        currentGen
      );

      // Watchdog offline: jika stream HTTP macet/tidak mulai dalam 2,5 detik saat alarm aktif, alihkan ke chime lokal
      if (loop) {
        fallbackWatchdogId = setTimeout(() => {
          fallbackWatchdogId = null;
          if (currentGen !== playGeneration || activePlayer !== remotePlayer) {
            return;
          }
          if (!remotePlayer.isLoaded || !remotePlayer.playing) {
            if (fadeIntervalId !== null) {
              clearInterval(fadeIntervalId);
              fadeIntervalId = null;
            }
            activePlayer = null;
            disposePlayer(remotePlayer);
            startPlayerWithSource(
              offlineAlarmAsset,
              loop,
              shouldFadeIn,
              currentGen
            );
          }
        }, REMOTE_FALLBACK_TIMEOUT_MS);
      }
    } catch {
      // Fallback aman ke nada dering lokal saat tidak ada koneksi atau stream gagal dimuat
      if (currentGen === playGeneration) {
        startPlayerWithSource(offlineAlarmAsset, loop, shouldFadeIn, currentGen);
      }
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
  await playAlarmSoundAsync(ringtoneName, false, { fadeIn: false });
  const previewGen = playGeneration;

  previewTimeoutId = setTimeout(() => {
    if (previewGen === playGeneration) {
      stopAlarmSoundAsync().catch(() => {
        // Pembersihan otomatis setelah durasi pratinjau selesai
      });
    }
  }, durationMs);
}
