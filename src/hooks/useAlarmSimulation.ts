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
  playAlarmSoundAsync,
  stopAlarmSoundAsync,
} from "@/services/soundService";
import type { AlarmChallengeMode } from "@/types/alarm";
import {
  generateMathQuestion,
  MathQuestion,
  verifyMathAnswer,
} from "@/utils/mathChallengeUtils";
import {
  calculateAccelerationMagnitude,
  isValidShakeSample,
  TARGET_SHAKE_COUNT,
} from "@/utils/shakeChallengeUtils";

export function useAlarmSimulation(ringtoneName: string) {
  // State status dering simulasi, mode tantangan, dan penghitung detik berjalan
  const [isSimulating, setIsSimulating] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [challengeMode, setChallengeModeState] =
    useState<AlarmChallengeMode>("math");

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

  // Referensi sinkron untuk mencegah hitungan ganda dan pembacaan state usang di callback sensor
  const lastShakeMsRef = useRef(0);
  const shakeCountRef = useRef(0);

  // Menghentikan simulasi secara bersih setelah tantangan terpenuhi
  const completeAndStopSimulation = useCallback(() => {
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

  // Mengatur pemutaran audio, pulsa haptik, dan hitungan detik saat simulasi aktif
  useEffect(() => {
    if (!isSimulating) {
      stopAlarmSoundAsync().catch(() => {
        // Pembersihan player saat simulasi dihentikan
      });
      return;
    }

    playAlarmSoundAsync(ringtoneName, true).catch((err: Error) => {
      setChallengeError(
        err.message || "Gagal memutar audio dering simulasi di perangkat."
      );
    });

    void triggerAlarmPulseAsync();

    const intervalId = setInterval(() => {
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
          setCurrentGForce(magnitude);

          const nowMs = Date.now();
          if (isValidShakeSample(magnitude, nowMs, lastShakeMsRef.current)) {
            lastShakeMsRef.current = nowMs;
            const nextCount = shakeCountRef.current + 1;
            shakeCountRef.current = nextCount;
            setShakeCount(nextCount);
            void triggerLightImpactAsync();

            if (nextCount >= TARGET_SHAKE_COUNT) {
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
  }, [isSimulating, challengeMode, completeAndStopSimulation]);

  // Mengganti mode tantangan bangun pagi dan membersihkan pesan error sebelumnya
  const setChallengeMode = (mode: AlarmChallengeMode) => {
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
    setMathQuestion(generateMathQuestion());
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
    setMathQuestion(generateMathQuestion());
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
    targetShakes: TARGET_SHAKE_COUNT,
    currentGForce,
    isSensorAvailable,
    startSimulation,
    refreshMathQuestion,
    handleAnswerChange,
    submitChallengeAndStop,
  };
}
