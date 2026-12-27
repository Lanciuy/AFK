// Hook simulasi dering alarm dengan tantangan matematika, sensor goyangan (expo-sensors), audio (expo-audio), dan haptik (expo-haptics)

import { Accelerometer } from "expo-sensors";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  triggerAlarmPulseAsync,
  triggerErrorHapticAsync,
  triggerLightImpactAsync,
  triggerSuccessHapticAsync,
} from "@/services/hapticsService";
import {
  getChallengeDifficultyAsync,
  getDefaultChallengeModeAsync,
  getFadeInVolumeAsync,
} from "@/services/preferencesService";
import {
  playAlarmSoundAsync,
  stopAlarmSoundAsync,
} from "@/services/soundService";
import {
  recordSnoozeUsedAsync,
  recordWakeSuccessAsync,
} from "@/services/wakeStatsService";
import type {
  AlarmChallengeDifficulty,
  AlarmChallengeMode,
} from "@/types/alarm";
import {
  generateMathQuestion,
  MathQuestion,
  verifyMathAnswer,
} from "@/utils/mathChallengeUtils";
import {
  calculateAccelerationMagnitude,
  getTargetShakeCount,
  isValidShakeSample,
} from "@/utils/shakeChallengeUtils";

export function useAlarmSimulation(
  ringtoneName: string,
  autoTriggerNonce?: string,
  onRingStart?: () => void
) {
  // State status dering simulasi, mode tantangan, tingkat kesulitan, dan penghitung detik berjalan
  const [isSimulating, setIsSimulating] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [challengeMode, setChallengeModeState] =
    useState<AlarmChallengeMode>("math");
  const [difficulty, setDifficulty] =
    useState<AlarmChallengeDifficulty>("medium");
  const targetShakes = getTargetShakeCount(difficulty);

  // State soal tantangan matematika dan input jawaban pengguna
  const [mathQuestion, setMathQuestion] = useState<MathQuestion>(() =>
    generateMathQuestion()
  );
  const [userAnswer, setUserAnswer] = useState("");
  const [challengeError, setChallengeError] = useState<string | null>(null);

  // State sensor akselerometer untuk tantangan goyangkan perangkat
  const [shakeCount, setShakeCount] = useState(0);
  const [currentGForce, setCurrentGForce] = useState(1);
  const [isSensorAvailable, setIsSensorAvailable] = useState<boolean | null>(
    null
  );

  // Referensi sinkron untuk mencegah hitungan ganda dan pembacaan state usang di callback sensor/effect
  const lastShakeMsRef = useRef(0);
  const lastGForceUiUpdateMsRef = useRef(0);
  const shakeCountRef = useRef(0);
  const elapsedSecondsRef = useRef(0);
  const fadeInVolumeRef = useRef(true);
  const difficultyRef = useRef<AlarmChallengeDifficulty>("medium");
  const isSimulatingRef = useRef(false);
  const hasManualModeChangeRef = useRef(false);
  const handledTriggerNonceRef = useRef<string | null>(null);
  const onRingStartRef = useRef<(() => void) | undefined>(onRingStart);

  useEffect(() => {
    onRingStartRef.current = onRingStart;
  }, [onRingStart]);

  useEffect(() => {
    isSimulatingRef.current = isSimulating;
  }, [isSimulating]);

  // Muat preferensi mode tantangan, tingkat kesulitan, dan fade-in audio dari pengaturan pengguna
  useEffect(() => {
    let isMounted = true;
    Promise.all([
      getDefaultChallengeModeAsync(),
      getChallengeDifficultyAsync(),
      getFadeInVolumeAsync(),
    ])
      .then(([savedMode, savedDifficulty, savedFadeIn]) => {
        if (!isMounted) {
          return;
        }
        fadeInVolumeRef.current = savedFadeIn;
        difficultyRef.current = savedDifficulty;
        setDifficulty(savedDifficulty);
        if (!isSimulatingRef.current) {
          setMathQuestion(generateMathQuestion(savedDifficulty));
        }
        if (!hasManualModeChangeRef.current) {
          setChallengeModeState(savedMode);
        }
      })
      .catch(() => {
        // Pertahankan nilai default bila pembacaan preferensi gagal
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Nyalakan alarm otomatis saat halaman dibuka langsung oleh notifikasi alarm setelah preferensi dimuat
  useEffect(() => {
    if (
      !autoTriggerNonce ||
      handledTriggerNonceRef.current === autoTriggerNonce
    ) {
      return;
    }

    let isCancelled = false;

    Promise.all([
      getDefaultChallengeModeAsync(),
      getChallengeDifficultyAsync(),
      getFadeInVolumeAsync(),
    ])
      .catch(() => ["math", "medium", true] as const)
      .then(([savedMode, savedDifficulty, savedFadeIn]) => {
        if (
          isCancelled ||
          handledTriggerNonceRef.current === autoTriggerNonce
        ) {
          return;
        }
        handledTriggerNonceRef.current = autoTriggerNonce;
        fadeInVolumeRef.current = savedFadeIn;
        difficultyRef.current = savedDifficulty;
        setDifficulty(savedDifficulty);
        if (!hasManualModeChangeRef.current) {
          setChallengeModeState(savedMode);
        }
        setMathQuestion(generateMathQuestion(savedDifficulty));
        setUserAnswer("");
        setChallengeError(null);
        setElapsedSeconds(0);
        elapsedSecondsRef.current = 0;
        setShakeCount(0);
        shakeCountRef.current = 0;
        lastShakeMsRef.current = 0;
        setCurrentGForce(1);
        onRingStartRef.current?.();
        setIsSimulating(true);
      });

    return () => {
      isCancelled = true;
    };
  }, [autoTriggerNonce]);

  // Menghentikan simulasi secara bersih setelah tantangan terpenuhi dan mencatat streak bangun
  const completeAndStopSimulation = useCallback(() => {
    void recordWakeSuccessAsync(elapsedSecondsRef.current);
    elapsedSecondsRef.current = 0;

    setChallengeError(null);
    setUserAnswer("");
    setElapsedSeconds(0);
    setShakeCount(0);
    shakeCountRef.current = 0;
    setCurrentGForce(1);
    setIsSimulating(false);

    void triggerSuccessHapticAsync();
    stopAlarmSoundAsync().catch(() => {
      // Menghentikan pemutar audio dering setelah tantangan berhasil diselesaikan
    });
  }, []);

  // Menghentikan simulasi sementara untuk fitur tunda (snooze) dan mencatat penggunaan snooze
  const snoozeSimulation = useCallback(() => {
    void recordSnoozeUsedAsync();
    elapsedSecondsRef.current = 0;

    setChallengeError(null);
    setUserAnswer("");
    setElapsedSeconds(0);
    setShakeCount(0);
    shakeCountRef.current = 0;
    setCurrentGForce(1);
    setIsSimulating(false);

    void triggerLightImpactAsync();
    stopAlarmSoundAsync().catch(() => {
      // Menghentikan pemutar audio saat pengguna memilih tunda alarm
    });
  }, []);

  // Mengatur pemutaran audio, pulsa haptik, dan hitungan detik saat simulasi aktif
  useEffect(() => {
    if (!isSimulating) {
      stopAlarmSoundAsync().catch(() => {
        // Pembersihan player saat simulasi dihentikan
      });
      return;
    }

    playAlarmSoundAsync(ringtoneName, true, {
      fadeIn: fadeInVolumeRef.current,
    }).catch((err: Error) => {
      setChallengeError(
        err.message || "Gagal memutar audio dering simulasi di perangkat."
      );
    });

    void triggerAlarmPulseAsync();

    const intervalId = setInterval(() => {
      elapsedSecondsRef.current += 1;
      setElapsedSeconds((prev) => prev + 1);
      void triggerAlarmPulseAsync();
    }, 1000);

    return () => {
      clearInterval(intervalId);
      stopAlarmSoundAsync().catch(() => {
        // Pembersihan player saat layar ditutup
      });
    };
  }, [isSimulating, ringtoneName]);

  // Berlangganan sensor Accelerometer (expo-sensors) khusus saat simulasi berjalan dalam mode "shake"
  useEffect(() => {
    if (!isSimulating || challengeMode !== "shake") {
      return;
    }

    let isActive = true;
    let subscription: { remove: () => void } | null = null;

    Accelerometer.isAvailableAsync()
      .then((available) => {
        if (!isActive) return;

        setIsSensorAvailable(available);
        if (!available) {
          return;
        }

        Accelerometer.setUpdateInterval(100);
        subscription = Accelerometer.addListener((sample) => {
          if (!isActive) return;

          const magnitude = calculateAccelerationMagnitude(sample);
          const nowMs = Date.now();
          const isShake = isValidShakeSample(
            magnitude,
            nowMs,
            lastShakeMsRef.current
          );

          // Batasi pembaruan tampilan G-force maksimal tiap 250ms agar UI tidak tersendat
          if (isShake || nowMs - lastGForceUiUpdateMsRef.current >= 250) {
            lastGForceUiUpdateMsRef.current = nowMs;
            setCurrentGForce(magnitude);
          }

          if (isShake) {
            lastShakeMsRef.current = nowMs;
            const nextCount = shakeCountRef.current + 1;
            shakeCountRef.current = nextCount;
            setShakeCount(nextCount);
            void triggerLightImpactAsync();

            if (nextCount >= targetShakes) {
              isActive = false;
              subscription?.remove();
              subscription = null;
              completeAndStopSimulation();
            }
          }
        });
      })
      .catch(() => {
        if (isActive) {
          setIsSensorAvailable(false);
        }
      });

    return () => {
      isActive = false;
      if (subscription) {
        subscription.remove();
        subscription = null;
      }
    };
  }, [isSimulating, challengeMode, targetShakes, completeAndStopSimulation]);

  // Mengganti mode tantangan bangun pagi dan membersihkan pesan error sebelumnya
  const setChallengeMode = (mode: AlarmChallengeMode) => {
    hasManualModeChangeRef.current = true;
    void triggerLightImpactAsync();
    setChallengeModeState(mode);
    setChallengeError(null);
    if (mode === "shake") {
      shakeCountRef.current = 0;
      setShakeCount(0);
      lastShakeMsRef.current = 0;
    }
  };

  // Memulai simulasi dering alarm dan menyiapkan soal/progres tantangan baru
  const startSimulation = () => {
    void triggerLightImpactAsync();
    onRingStartRef.current?.();
    elapsedSecondsRef.current = 0;
    setMathQuestion(generateMathQuestion(difficulty));
    setUserAnswer("");
    setChallengeError(null);
    setElapsedSeconds(0);
    setShakeCount(0);
    shakeCountRef.current = 0;
    lastShakeMsRef.current = 0;
    setCurrentGForce(1);
    setIsSimulating(true);
  };

  // Mengacak ulang soal matematika jika pengguna ingin mengganti soal
  const refreshMathQuestion = () => {
    void triggerLightImpactAsync();
    setMathQuestion(generateMathQuestion(difficulty));
    setUserAnswer("");
    setChallengeError(null);
  };

  // Memperbarui teks jawaban dan menghapus pesan error sebelumnya
  const handleAnswerChange = (text: string) => {
    setUserAnswer(text);
    if (challengeError) {
      setChallengeError(null);
    }
  };

  // Memeriksa jawaban matematika dan mematikan alarm hanya jika jawaban benar
  const submitChallengeAndStop = () => {
    if (!verifyMathAnswer(userAnswer, mathQuestion.correctAnswer)) {
      void triggerErrorHapticAsync();
      setChallengeError(
        "Jawaban belum tepat! Hitung kembali agar alarm berhenti berbunyi."
      );
      return;
    }

    completeAndStopSimulation();
  };

  return {
    isSimulating,
    elapsedSeconds,
    challengeMode,
    setChallengeMode,
    mathQuestion,
    userAnswer,
    challengeError,
    shakeCount,
    targetShakes,
    currentGForce,
    isSensorAvailable,
    startSimulation,
    snoozeSimulation,
    refreshMathQuestion,
    handleAnswerChange,
    submitChallengeAndStop,
  };
}
