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
const WEATHER_TIMEOUT_MS = 10_000;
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

// Custom async function: mengambil data cuaca real-time berdasarkan lokasi pilihan dengan dukungan cache & timeout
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
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), WEATHER_TIMEOUT_MS);

  try {
    const weatherData = await fetch(weatherUrl, {
      signal: controller.signal,
    }).then((res) => {
      if (!res.ok) {
        return Promise.reject(
          new Error(`Server cuaca merespons dengan kode status ${res.status}.`)
        );
      }
      return res.json() as Promise<ExternalWeatherApiResponse>;
    });

    const cw = weatherData?.current_weather;
    if (
      !cw ||
      !Number.isFinite(cw.temperature) ||
      !Number.isFinite(cw.windspeed) ||
      !Number.isFinite(cw.weathercode)
    ) {
      return Promise.reject(
        new Error("Format data cuaca dari server tidak lengkap.")
      );
    }

    // Memasukkan data cuaca dari External API ke dalam Object menggunakan Interface MorningBriefing
    const roundedTemp = Math.round(cw.temperature);
    const windSpeed = cw.windspeed;
    const weatherCode = cw.weathercode;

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

    const cacheKey = buildLocationCacheKey(location);
    if (!weatherCache.has(cacheKey) && weatherCache.size >= 20) {
      const oldestKey = weatherCache.keys().next().value;
      if (oldestKey !== undefined) {
        weatherCache.delete(oldestKey);
      }
    }
    weatherCache.set(cacheKey, {
      data: briefingObject,
      fetchedAt: Date.now(),
    });

    return Promise.resolve(briefingObject);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return Promise.reject(
        new Error(
          "Permintaan cuaca melebihi batas waktu. Periksa koneksi internet Anda lalu coba lagi."
        )
      );
    }
    const message =
      error instanceof Error && error.message && !error.message.includes("fetch")
        ? error.message
        : `Gagal memuat prakiraan cuaca ${location.label}. Periksa koneksi internet Anda lalu tekan tombol muat ulang.`;
    return Promise.reject(new Error(message));
  } finally {
    clearTimeout(timeoutId);
  }
}
