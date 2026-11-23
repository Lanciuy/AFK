// Layanan integrasi External API prakiraan cuaca pagi multi-daerah

import { WEATHER_LOCATIONS } from "@/data/alarmData";
import type {
  ExternalWeatherApiResponse,
  MorningBriefing,
  WeatherLocationOption,
} from "@/types/alarm";
import { mapWeatherCodeToLabel } from "@/utils/timeUtils";

// Custom async function: mengambil data cuaca real-time berdasarkan lokasi pilihan menggunakan fetch(), .then(), Promise.resolve(), dan Promise.reject()
export async function fetchExternalMorningBriefingAsync(
  location: WeatherLocationOption = WEATHER_LOCATIONS[0]
): Promise<MorningBriefing> {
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
    const briefingObject: MorningBriefing = {
      temperature: Math.round(weatherData.current_weather.temperature),
      windSpeed: weatherData.current_weather.windspeed,
      weatherLabel: mapWeatherCodeToLabel(
        weatherData.current_weather.weathercode
      ),
      locationName: location.regionName,
      lastUpdated: new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    return Promise.resolve(briefingObject);
  } catch (error) {
    const message =
      error instanceof Error && error.message && !error.message.includes("fetch")
        ? error.message
        : `Gagal memuat prakiraan cuaca ${location.label}. Periksa koneksi internet Anda lalu tekan tombol muat ulang.`;
    return Promise.reject(new Error(message));
  }
}
