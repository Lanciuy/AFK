// Context autentikasi global beserta langganan sesi real-time Supabase

import type { Session, User } from "@supabase/supabase-js";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { clearUserAlarmsCache } from "@/services/alarmRepositoryService";
import { cancelAllAlarmSyncedNotificationsAsync } from "@/services/notificationService";
import { isSupabaseConfigured, supabase } from "@/services/supabaseClient";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  isInitializing: boolean;
  isAuthLoading: boolean;
  authError: string | null;
  authNotice: string | null;
  isConfigured: boolean;
  clearAuthMessages: () => void;
  signInWithEmailAsync: (email: string, password: string) => Promise<boolean>;
  signUpWithEmailAsync: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<boolean>;
  signOutAsync: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Menerjemahkan pesan error autentikasi Supabase ke Bahasa Indonesia untuk UI
function formatSupabaseAuthError(rawMessage: string): string {
  const normalized = rawMessage.toLowerCase();
  if (normalized.includes("invalid login credentials")) {
    return "Email atau kata sandi tidak sesuai. Periksa kembali lalu coba lagi.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Email belum diverifikasi. Silakan buka tautan konfirmasi di kotak masuk Anda.";
  }
  if (normalized.includes("user already registered")) {
    return "Email ini sudah terdaftar. Silakan masuk menggunakan akun tersebut.";
  }
  if (normalized.includes("password should be at least")) {
    return "Kata sandi minimal harus terdiri dari 6 karakter.";
  }
  if (normalized.includes("network") || normalized.includes("fetch")) {
    return "Gagal terhubung ke server Supabase. Periksa koneksi internet Anda.";
  }
  return rawMessage || "Terjadi kendala saat memproses autentikasi.";
}

// Provider global yang menyuplai state sesi real-time dan aksi Sign Up / Sign In / Sign Out
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const authBusyRef = useRef(false);

  // Memuat sesi tersimpan dari SecureStore dan berlangganan perubahan sesi secara real-time
  useEffect(() => {
    let isMounted = true;

    if (!isSupabaseConfigured) {
      Promise.resolve().then(() => {
        if (isMounted) {
          setIsInitializing(false);
        }
      });
      return () => {
        isMounted = false;
      };
    }

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!isMounted) return;
        if (error) {
          setAuthError(formatSupabaseAuthError(error.message));
        }
        setSession(data.session ?? null);
      })
      .catch(() => {
        if (isMounted) {
          setAuthError("Gagal membaca sesi tersimpan dari perangkat.");
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsInitializing(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return;
      setSession(nextSession);
      setIsInitializing(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Menghapus pesan error dan notifikasi di halaman autentikasi
  const clearAuthMessages = useCallback(() => {
    setAuthError(null);
    setAuthNotice(null);
  }, []);

  // Proses masuk akun (Sign In) menggunakan email dan kata sandi
  const signInWithEmailAsync = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      if (authBusyRef.current) return false;
      setAuthError(null);
      setAuthNotice(null);

      if (!isSupabaseConfigured) {
        setAuthError(
          "File .env belum diisi. Masukkan EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY lalu restart Expo."
        );
        return false;
      }

      const trimmedEmail = email.trim();
      if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
        setAuthError("Masukkan alamat email yang valid.");
        return false;
      }
      if (!password) {
        setAuthError("Kata sandi wajib diisi.");
        return false;
      }

      authBusyRef.current = true;
      setIsAuthLoading(true);
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) {
          setAuthError(formatSupabaseAuthError(error.message));
          return false;
        }

        setSession(data.session ?? null);
        return true;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Gagal masuk ke akun.";
        setAuthError(formatSupabaseAuthError(message));
        return false;
      } finally {
        authBusyRef.current = false;
        setIsAuthLoading(false);
      }
    },
    []
  );

  // Proses pendaftaran akun baru (Sign Up) beserta nama profil pengguna
  const signUpWithEmailAsync = useCallback(
    async (
      email: string,
      password: string,
      fullName: string
    ): Promise<boolean> => {
      if (authBusyRef.current) return false;
      setAuthError(null);
      setAuthNotice(null);

      if (!isSupabaseConfigured) {
        setAuthError(
          "File .env belum diisi. Masukkan EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY lalu restart Expo."
        );
        return false;
      }

      const trimmedName = fullName.trim();
      const trimmedEmail = email.trim();

      if (!trimmedName) {
        setAuthError("Nama lengkap wajib diisi.");
        return false;
      }
      if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
        setAuthError("Masukkan alamat email yang valid.");
        return false;
      }
      if (password.length < 6) {
        setAuthError("Kata sandi minimal harus 6 karakter.");
        return false;
      }

      authBusyRef.current = true;
      setIsAuthLoading(true);
      try {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              full_name: trimmedName,
            },
          },
        });

        if (error) {
          setAuthError(formatSupabaseAuthError(error.message));
          return false;
        }

        if (data.session) {
          setSession(data.session);
        } else {
          setAuthNotice(
            "Pendaftaran berhasil! Periksa email Anda untuk verifikasi sebelum masuk."
          );
        }
        return true;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Gagal mendaftarkan akun.";
        setAuthError(formatSupabaseAuthError(message));
        return false;
      } finally {
        authBusyRef.current = false;
        setIsAuthLoading(false);
      }
    },
    []
  );

  // Proses keluar akun (Sign Out), batalkan jadwal alarm aktif di perangkat, dan hapus token dari SecureStore
  const signOutAsync = useCallback(async (): Promise<void> => {
    if (authBusyRef.current) return;
    authBusyRef.current = true;
    setAuthError(null);
    setAuthNotice(null);

    try {
      clearUserAlarmsCache();
      await cancelAllAlarmSyncedNotificationsAsync();
    } catch {
      // Tetap lanjutkan proses keluar akun meski pembatalan notifikasi gagal
    }

    if (!isSupabaseConfigured) {
      authBusyRef.current = false;
      setSession(null);
      return;
    }

    setIsAuthLoading(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthError(formatSupabaseAuthError(error.message));
        return;
      }
      setSession(null);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gagal keluar dari akun.";
      setAuthError(formatSupabaseAuthError(message));
    } finally {
      authBusyRef.current = false;
      setIsAuthLoading(false);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isInitializing,
      isAuthLoading,
      authError,
      authNotice,
      isConfigured: isSupabaseConfigured,
      clearAuthMessages,
      signInWithEmailAsync,
      signUpWithEmailAsync,
      signOutAsync,
    }),
    [
      session,
      isInitializing,
      isAuthLoading,
      authError,
      authNotice,
      clearAuthMessages,
      signInWithEmailAsync,
      signUpWithEmailAsync,
      signOutAsync,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook untuk mengakses state sesi autentikasi dan aksi login/register/logout
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
