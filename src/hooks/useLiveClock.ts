// Hook untuk jam digital real-time (1 detik) dan penanda perubahan menit (1 menit)

import { useEffect, useState } from "react";
import { formatTimeHMS } from "@/utils/timeUtils";

export function useLiveClock() {
  const [currentTime, setCurrentTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(formatTimeHMS(new Date()));
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);

    return () => clearInterval(timer);
  }, []);

  return currentTime;
}

// Hook ringan yang hanya memicu pembaruan saat menit berganti (mencegah re-render 1×/detik pada layar besar)
export function useMinuteTick(): number {
  const [minuteTick, setMinuteTick] = useState(0);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const now = new Date();
    const msUntilNextMinute = (60 - now.getSeconds()) * 1000 + 50;

    const timeoutId = setTimeout(() => {
      setMinuteTick((prev) => prev + 1);
      intervalId = setInterval(() => {
        setMinuteTick((prev) => prev + 1);
      }, 60_000);
    }, msUntilNextMinute);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId !== null) {
        clearInterval(intervalId);
      }
    };
  }, []);

  return minuteTick;
}

