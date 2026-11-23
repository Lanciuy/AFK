// Inisialisasi klien Supabase dengan penyimpanan token terenkripsi expo-secure-store

import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";
import { secureStorageAdapter } from "@/services/secureStorageAdapter";

const rawSupabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? "").trim();
const rawSupabaseAnonKey = (
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? ""
).trim();

// Penanda apakah variabel URL dan Anon Key pada .env sudah diisi oleh pengguna
export const isSupabaseConfigured =
  rawSupabaseUrl.length > 0 &&
  rawSupabaseAnonKey.length > 0 &&
  /^https?:\/\//i.test(rawSupabaseUrl);

// Fallback placeholder mencegah error inisialisasi modul saat .env masih dibiarkan kosong
const effectiveUrl = isSupabaseConfigured
  ? rawSupabaseUrl
  : "https://placeholder.supabase.co";
const effectiveKey = isSupabaseConfigured
  ? rawSupabaseAnonKey
  : "placeholder-anon-key";

export const supabase = createClient(effectiveUrl, effectiveKey, {
  auth: {
    storage: secureStorageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Menyelaraskan refresh token otomatis dengan siklus aktif/latar belakang aplikasi native
if (Platform.OS !== "web" && isSupabaseConfigured) {
  AppState.addEventListener("change", (nextAppState) => {
    if (nextAppState === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
