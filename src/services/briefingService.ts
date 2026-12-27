// Layanan integrasi External API prakiraan cuaca pagi multi-daerah dengan cache memori 3 menit

import { WEATHER_LOCATIONS } from "@/data/alarmData";
import type {
  ExternalWeatherApiResponse,
  MorningBriefing,
  WeatherLocationOption,
} from "@/types/alarm";
import {
  getMorningWeatherTip,
  mapWeatherCodeToLabel,
} from "@/utils/timeUtils";

const WEATHER_CACHE_TTL_MS = 3 * 60 * 1000;
const weatherCache = new Map<
  string,
  { data: MorningBriefing; fetchedAt: number }
>();

function buildLocationCacheKey(location: WeatherLocationOption): string {
  return `${location.id}:${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}`;
}

// Mengambil cache cuaca bila masih segar (<= 3 menit) untuk tampilan instan antar-layar
export function getCachedMorningBriefing(
  location: WeatherLocationOption = WEATHER_LOCATIONS[0]
): MorningBriefing | null {
  const entry = weatherCache.get(buildLocationCacheKey(location));
  if (!entry) {
    return null;
  }
  if (Date.now() - entry.fetchedAt > WEATHER_CACHE_TTL_MS) {
    weatherCache.delete(buildLocationCacheKey(location));
    return null;
  }
  return entry.data;
}

// Custom async function: mengambil data cuaca real-time berdasarkan lokasi pilihan dengan dukungan cache
export async function fetchExternalMorningBriefingAsync(
  location: WeatherLocationOption = WEATHER_LOCATIONS[0],
  forceRefresh = false
): Promise<MorningBriefing> {
  if (!forceRefresh) {
    const cached = getCachedMorningBriefing(location);
    if (cached) {
      return Promise.resolve(cached);
    }
  }

  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current_weather=true&timezone=auto`;

  try {
    const weatherData = await fetch(weatherUrl).then((res) => {
      if (!res.ok) {
        return Promise.reject(
          new Error(`Server cuaca merespons dengan kode status ${res.status}.`)
        );
      }
      return res.json() as Promise<ExternalWeatherApiResponse>;
    });

    // Memasukkan data cuaca dari External API ke dalam Object menggunakan Interface MorningBriefing
    const roundedTemp = Math.round(weatherData.current_weather.temperature);
    const windSpeed = weatherData.current_weather.windspeed;
    const weatherCode = weatherData.current_weather.weathercode;

    const briefingObject: MorningBriefing = {
      temperature: roundedTemp,
      windSpeed,
      weatherLabel: mapWeatherCodeToLabel(weatherCode),
      weatherTip: getMorningWeatherTip(roundedTemp, weatherCode, windSpeed),
      locationName: location.regionName,
      lastUpdated: new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    weatherCache.set(buildLocationCacheKey(location), {
      data: briefingObject,
      fetchedAt: Date.now(),
    });

    return Promise.resolve(briefingObject);
  } catch (error) {
    const message =
      error instanceof Error && error.message && !error.message.includes("fetch")
        ? error.message
        : `Gagal memuat prakiraan cuaca ${location.label}. Periksa koneksi internet Anda lalu tekan tombol muat ulang.`;
    return Promise.reject(new Error(message));
  }
}
