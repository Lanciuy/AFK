// Layanan infrastruktur akses lokasi GPS perangkat menggunakan modul expo-location

import * as Location from "expo-location";
import { Platform } from "react-native";
import type { WeatherLocationOption } from "@/types/alarm";

// Membentuk label wilayah yang mudah dibaca dari hasil reverse geocoding
function formatResolvedRegionName(
  geocode: Location.LocationGeocodedAddress | undefined,
  latitude: number,
  longitude: number
): string {
  if (!geocode) {
    return `GPS (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`;
  }

  const parts = [
    geocode.district || geocode.subregion || geocode.street,
    geocode.city || geocode.region,
  ].filter((part): part is string => Boolean(part && part.trim().length > 0));

  const uniqueParts = Array.from(new Set(parts));
  if (uniqueParts.length === 0) {
    return `GPS (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`;
  }

  return `${uniqueParts.join(", ")} (GPS)`;
}

const GPS_TIMEOUT_MS = 10_000;

// Membatasi waktu tunggu GPS agar tidak menggantung selamanya saat sinyal dalam ruangan lemah
async function getCurrentPositionWithTimeoutAsync(): Promise<Location.LocationObject> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error("GPS_TIMEOUT"));
    }, GPS_TIMEOUT_MS);
  });

  try {
    return await Promise.race([
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }),
      timeoutPromise,
    ]);
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
  }
}

// Meminta izin foreground, membaca koordinat GPS terkini, dan memetakannya menjadi opsi lokasi cuaca
export async function fetchCurrentWeatherLocationAsync(): Promise<WeatherLocationOption> {
  if (Platform.OS !== "web") {
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      return Promise.reject(
        new Error(
          "Layanan GPS perangkat sedang nonaktif. Aktifkan lokasi perangkat lalu coba lagi."
        )
      );
    }
  }

  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== Location.PermissionStatus.GRANTED) {
    const deniedMessage = permission.canAskAgain
      ? "Izin akses lokasi diperlukan untuk membaca cuaca sesuai posisi Anda."
      : "Izin lokasi ditolak permanen. Buka pengaturan aplikasi untuk mengaktifkan akses lokasi.";
    return Promise.reject(new Error(deniedMessage));
  }

  let position: Location.LocationObject | null = null;
  try {
    position = await getCurrentPositionWithTimeoutAsync();
  } catch {
    position = await Location.getLastKnownPositionAsync();
  }

  if (!position) {
    return Promise.reject(
      new Error(
        "Koordinat GPS belum berhasil diperoleh. Pastikan sinyal lokasi tersedia lalu coba lagi."
      )
    );
  }

  const { latitude, longitude } = position.coords;

  // Reverse geocoding diisolasi agar kegagalan layanan alamat tidak menggagalkan pengambilan cuaca
  let primaryAddress: Location.LocationGeocodedAddress | undefined;
  if (Platform.OS !== "web") {
    try {
      const addresses = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });
      primaryAddress = addresses[0];
    } catch {
      primaryAddress = undefined;
    }
  }

  return {
    id: "gps-current",
    label: "Lokasi Saya (GPS)",
    regionName: formatResolvedRegionName(primaryAddress, latitude, longitude),
    latitude,
    longitude,
    isGps: true,
  };
}
