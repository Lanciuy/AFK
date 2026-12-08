// Layanan umpan balik getaran taktil (haptics) perangkat menggunakan modul expo-haptics

import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

// Menjalankan panggilan haptik dengan pengaman lintas platform agar tidak melempar error di Web atau simulator
async function runSafeHapticAsync(action: () => Promise<void>): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }

  try {
    await action();
  } catch {
    // Abaikan jika perangkat keras tidak mendukung motor haptik atau sedang dalam mode hemat daya
  }
}

// Getaran ringan untuk interaksi tombol, toggle switch, atau setiap goyangan sensor yang terdeteksi
export function triggerLightImpactAsync(): Promise<void> {
  return runSafeHapticAsync(() =>
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
  );
}

// Pola getaran peringatan saat simulasi alarm sedang berdering
export function triggerAlarmPulseAsync(): Promise<void> {
  return runSafeHapticAsync(() =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
  );
}

// Getaran konfirmasi sukses saat tantangan bangun pagi berhasil diselesaikan
export function triggerSuccessHapticAsync(): Promise<void> {
  return runSafeHapticAsync(() =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  );
}

// Getaran peringatan kesalahan saat jawaban tantangan matematika kurang tepat
export function triggerErrorHapticAsync(): Promise<void> {
  return runSafeHapticAsync(() =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
  );
}
