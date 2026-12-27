// Hook untuk memuat dan mengelola data cuaca pagi berdasarkan pilihan daerah atau koordinat GPS perangkat

import { useCallback, useEffect, useRef, useState } from "react";
import { WEATHER_LOCATIONS } from "@/data/alarmData";
import {
  fetchExternalMorningBriefingAsync,
  getCachedMorningBriefing,
} from "@/services/briefingService";
import { triggerLightImpactAsync } from "@/services/hapticsService";
import { fetchCurrentWeatherLocationAsync } from "@/services/locationService";
import type { MorningBriefing, WeatherLocationOption } from "@/types/alarm";

export function useMorningBriefing() {
  const [selectedLocation, setSelectedLocation] =
    useState<WeatherLocationOption>(WEATHER_LOCATIONS[0]);
  const [gpsLocation, setGpsLocation] =
    useState<WeatherLocationOption | null>(null);
  const [briefing, setBriefing] = useState<MorningBriefing | null>(() =>
    getCachedMorningBriefing(WEATHER_LOCATIONS[0])
  );
  const [isLoading, setIsLoading] = useState(
    () => !getCachedMorningBriefing(WEATHER_LOCATIONS[0])
  );
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Penanda siklus pasang/lepas komponen dan ID permintaan terbaru untuk mencegah race condition
  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);

  // Mengambil data cuaca asinkron sesuai lokasi aktif dengan pengamanan race condition & cache
  const loadWeather = useCallback(
    (
      targetLocation: WeatherLocationOption,
      requestId: number,
      forceRefresh = false
    ) => {
      fetchExternalMorningBriefingAsync(targetLocation, forceRefresh)
        .then((data) => {
          if (!isMountedRef.current || requestId !== requestIdRef.current) {
            return;
          }
          setBriefing(data);
          setErrorMessage(null);
        })
        .catch((error: Error) => {
          if (!isMountedRef.current || requestId !== requestIdRef.current) {
            return;
          }
          setErrorMessage(
            error.message || "Gagal memuat data prakiraan cuaca dari server."
          );
        })
        .finally(() => {
          if (!isMountedRef.current || requestId !== requestIdRef.current) {
            return;
          }
          setIsLoading(false);
        });
    },
    []
  );

  // Mengganti daerah/kota yang dipantau dan langsung memuat data cuaca (gunakan cache bila masih segar)
  const selectLocation = useCallback(
    (location: WeatherLocationOption) => {
      triggerLightImpactAsync();
      const requestId = ++requestIdRef.current;
      const cached = getCachedMorningBriefing(location);
      setIsLocatingGps(false);
      setSelectedLocation(location);
      if (cached) {
        setBriefing(cached);
        setIsLoading(false);
        setErrorMessage(null);
        return;
      }
      setIsLoading(true);
      setErrorMessage(null);
      loadWeather(location, requestId, false);
    },
    [loadWeather]
  );

  // Membaca posisi GPS perangkat (expo-location) lalu mengambil prakiraan cuaca setempat
  const selectCurrentGpsLocation = useCallback(async () => {
    triggerLightImpactAsync();
    const requestId = ++requestIdRef.current;
    setIsLocatingGps(true);
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const currentGpsLocation = await fetchCurrentWeatherLocationAsync();
      if (!isMountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      setGpsLocation(currentGpsLocation);
      setSelectedLocation(currentGpsLocation);
      loadWeather(currentGpsLocation, requestId);
    } catch (error) {
      if (!isMountedRef.current || requestId !== requestIdRef.current) {
        return;
      }
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Gagal membaca lokasi GPS perangkat.";
      setErrorMessage(message);
      setIsLoading(false);
    } finally {
      if (isMountedRef.current && requestId === requestIdRef.current) {
        setIsLocatingGps(false);
      }
    }
  }, [loadWeather]);

  // Muat ulang data cuaca secara manual untuk daerah atau posisi GPS yang sedang aktif
  const refreshBriefing = useCallback(() => {
    if (selectedLocation.isGps) {
      void selectCurrentGpsLocation();
      return;
    }

    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setErrorMessage(null);
    loadWeather(selectedLocation, requestId, true);
  }, [loadWeather, selectCurrentGpsLocation, selectedLocation]);

  // Pemuatan data cuaca pertama kali saat layar dipasang beserta cleanup unmount
  useEffect(() => {
    isMountedRef.current = true;
    const initialRequestId = ++requestIdRef.current;
    loadWeather(WEATHER_LOCATIONS[0], initialRequestId);

    return () => {
      isMountedRef.current = false;
    };
  }, [loadWeather]);

  return {
    briefing,
    isLoading,
    isLocatingGps,
    errorMessage,
    selectedLocation,
    gpsLocation,
    locations: WEATHER_LOCATIONS,
    selectLocation,
    selectCurrentGpsLocation,
    refreshBriefing,
  };
}
