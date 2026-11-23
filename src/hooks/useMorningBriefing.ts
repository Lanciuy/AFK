// Hook untuk memuat dan mengelola data cuaca pagi berdasarkan pilihan daerah dari External API

import { useCallback, useEffect, useState } from "react";
import { WEATHER_LOCATIONS } from "@/data/alarmData";
import { fetchExternalMorningBriefingAsync } from "@/services/briefingService";
import type { MorningBriefing, WeatherLocationOption } from "@/types/alarm";

export function useMorningBriefing() {
  const [selectedLocation, setSelectedLocation] =
    useState<WeatherLocationOption>(WEATHER_LOCATIONS[0]);
  const [briefing, setBriefing] = useState<MorningBriefing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Mengambil data cuaca asinkron sesuai lokasi aktif dan memperbarui state setelah respons diterima
  const loadWeather = useCallback((targetLocation: WeatherLocationOption) => {
    fetchExternalMorningBriefingAsync(targetLocation)
      .then((data) => {
        setBriefing(data);
        setErrorMessage(null);
      })
      .catch((error: Error) => {
        setErrorMessage(
          error.message || "Gagal memuat data prakiraan cuaca dari server."
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  // Mengganti daerah/kota yang dipantau dan langsung memuat data cuaca terbaru
  const selectLocation = useCallback(
    (location: WeatherLocationOption) => {
      setSelectedLocation(location);
      setIsLoading(true);
      setErrorMessage(null);
      loadWeather(location);
    },
    [loadWeather]
  );

  // Muat ulang data cuaca secara manual untuk daerah yang sedang dipilih
  const refreshBriefing = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    loadWeather(selectedLocation);
  }, [loadWeather, selectedLocation]);

  // Pemuatan data cuaca pertama kali saat layar dipasang
  useEffect(() => {
    loadWeather(WEATHER_LOCATIONS[0]);
  }, [loadWeather]);

  return {
    briefing,
    isLoading,
    errorMessage,
    selectedLocation,
    locations: WEATHER_LOCATIONS,
    selectLocation,
    refreshBriefing,
  };
}
