// Data awal dan konstanta konfigurasi alarm

import type {
  ScheduleOption,
  WeatherLocationOption,
} from "@/types/alarm";

// Daftar pilihan kota/daerah untuk pemantauan cuaca real-time Open-Meteo
export const WEATHER_LOCATIONS: readonly WeatherLocationOption[] = [
  {
    id: "malang",
    label: "Malang",
    regionName: "Malang, Jawa Timur",
    latitude: -7.9797,
    longitude: 112.6304,
  },
  {
    id: "batu",
    label: "Batu",
    regionName: "Kota Batu, Jawa Timur",
    latitude: -7.8671,
    longitude: 112.5239,
  },
  {
    id: "surabaya",
    label: "Surabaya",
    regionName: "Surabaya, Jawa Timur",
    latitude: -7.2575,
    longitude: 112.7521,
  },
  {
    id: "jakarta",
    label: "Jakarta",
    regionName: "Jakarta, DKI Jakarta",
    latitude: -6.2088,
    longitude: 106.8456,
  },
  {
    id: "bandung",
    label: "Bandung",
    regionName: "Bandung, Jawa Barat",
    latitude: -6.9175,
    longitude: 107.6191,
  },
  {
    id: "yogyakarta",
    label: "Yogyakarta",
    regionName: "Yogyakarta, DIY",
    latitude: -7.7956,
    longitude: 110.3695,
  },
  {
    id: "semarang",
    label: "Semarang",
    regionName: "Semarang, Jawa Tengah",
    latitude: -6.9667,
    longitude: 110.4167,
  },
  {
    id: "denpasar",
    label: "Denpasar",
    regionName: "Denpasar, Bali",
    latitude: -8.6705,
    longitude: 115.2126,
  },
  {
    id: "makassar",
    label: "Makassar",
    regionName: "Makassar, Sulawesi Selatan",
    latitude: -5.1477,
    longitude: 119.4327,
  },
];

// Opsi jadwal pengulangan alarm
export const SCHEDULE_OPTIONS: readonly ScheduleOption[] = [
  "Weekdays",
  "Daily",
  "Saturdays",
  "Tomorrow",
];

// Pilihan preset waktu cepat pada form alarm
export const QUICK_TIME_PRESETS = [
  { label: "05:00 Subuh", h: "05", m: "00" },
  { label: "06:00 Pagi", h: "06", m: "00" },
  { label: "07:00 Masuk", h: "07", m: "00" },
  { label: "12:30 Siang", h: "12", m: "30" },
  { label: "21:30 Malam", h: "21", m: "30" },
] as const;

// Daftar nama nada dering alarm
export const RINGTONES: readonly string[] = [
  "Default",
  "Offline Chime (Lokal)",
  "Alarm Classic",
  "Digital Beep",
  "Morning Chime",
  "Gentle Breeze",
  "Radar Pulse",
  "Cosmic Bell",
  "Forest Birds",
  "Zen Garden",
  "Ocean Waves",
  "Upbeat Melody",
  "Sunrise Glow",
  "Echo Drop",
  "Neon Synth",
];

// Tautan file audio MP3 untuk masing-masing nada dering
export const RINGTONE_AUDIO_MAP: Record<string, string> = {
  Default: "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3",
  "Alarm Classic":
    "https://assets.mixkit.co/active_storage/sfx/2871/2871-preview.mp3",
  "Digital Beep":
    "https://assets.mixkit.co/active_storage/sfx/2870/2870-preview.mp3",
  "Morning Chime":
    "https://assets.mixkit.co/active_storage/sfx/1003/1003-preview.mp3",
  "Gentle Breeze":
    "https://assets.mixkit.co/active_storage/sfx/1004/1004-preview.mp3",
  "Radar Pulse":
    "https://assets.mixkit.co/active_storage/sfx/998/998-preview.mp3",
  "Cosmic Bell":
    "https://assets.mixkit.co/active_storage/sfx/1006/1006-preview.mp3",
  "Forest Birds":
    "https://assets.mixkit.co/active_storage/sfx/2868/2868-preview.mp3",
  "Zen Garden":
    "https://assets.mixkit.co/active_storage/sfx/1002/1002-preview.mp3",
  "Ocean Waves":
    "https://assets.mixkit.co/active_storage/sfx/1001/1001-preview.mp3",
  "Upbeat Melody":
    "https://assets.mixkit.co/active_storage/sfx/997/997-preview.mp3",
  "Sunrise Glow":
    "https://assets.mixkit.co/active_storage/sfx/2873/2873-preview.mp3",
  "Echo Drop":
    "https://assets.mixkit.co/active_storage/sfx/2874/2874-preview.mp3",
  "Neon Synth":
    "https://assets.mixkit.co/active_storage/sfx/1000/1000-preview.mp3",
};
