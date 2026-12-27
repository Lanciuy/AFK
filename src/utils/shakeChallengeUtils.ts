// Utilitas murni untuk perhitungan resultan akselerasi (G-force) dan validasi goyangan perangkat

import type { AlarmChallengeDifficulty } from "@/types/alarm";

export interface AccelerometerSample {
  x: number;
  y: number;
  z: number;
}

export const SHAKE_THRESHOLD_G = 1.75;
export const SHAKE_COOLDOWN_MS = 300;
export const TARGET_SHAKE_COUNT = 10;

// Mengembalikan target jumlah goyangan sesuai tingkat kesulitan tantangan
export function getTargetShakeCount(
  difficulty: AlarmChallengeDifficulty = "medium"
): number {
  if (difficulty === "easy") return 6;
  if (difficulty === "hard") return 15;
  return TARGET_SHAKE_COUNT;
}

// Menghitung magnitudo percepatan tiga sumbu dalam satuan G (gravitasi bumi ~ 1.0 g saat diam)
export function calculateAccelerationMagnitude(
  sample: AccelerometerSample
): number {
  const { x, y, z } = sample;
  const magnitude = Math.sqrt(x * x + y * y + z * z);
  return Number.isFinite(magnitude) ? magnitude : 0;
}

// Memastikan satu ayunan tangan tidak terhitung ganda dengan memeriksa ambang batas dan jeda cooldown
export function isValidShakeSample(
  magnitude: number,
  nowMs: number,
  lastShakeMs: number,
  thresholdG: number = SHAKE_THRESHOLD_G,
  cooldownMs: number = SHAKE_COOLDOWN_MS
): boolean {
  if (magnitude < thresholdG) {
    return false;
  }
  return nowMs - lastShakeMs >= cooldownMs;
}
