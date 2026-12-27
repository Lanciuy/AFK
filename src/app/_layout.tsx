// Konfigurasi navigasi utama Expo Router, AuthProvider global, dan Route Protection Guards

import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { NotificationProvider } from "@/context/NotificationContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import "@/services/notificationService";
import { authStyles } from "@/styles/authStyles";

// Komponen pembungkus paling atas untuk menyuplai tema, status sesi autentikasi, dan listener notifikasi global
export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <RootStack />
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

// Pengaturan daftar rute halaman dan proteksi akses berdasarkan status sesi login
function RootStack() {
  const { theme } = useTheme();
  const { session, isInitializing } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // Route Protection Guard otomatis mengarahkan tamu ke /login dan pengguna aktif ke /
  useEffect(() => {
    if (isInitializing) return;

    const currentRoute = segments[0];
    const inAuthScreen =
      currentRoute === "login" || currentRoute === "register";

    if (!session && !inAuthScreen) {
      router.replace("/login");
    } else if (session && inAuthScreen) {
      router.replace("/");
    }
  }, [session, isInitializing, segments, router]);

  // Layar pemuatan saat membaca token terenkripsi dari SecureStore ketika aplikasi dibuka
  if (isInitializing) {
    return (
      <View
        style={[
          authStyles.loadingScreen,
          { backgroundColor: theme.background },
        ]}
      >
        <ActivityIndicator size="large" color={theme.primary} />
        <Text
          style={[authStyles.loadingText, { color: theme.secondaryText }]}
        >
          Memverifikasi sesi keamanan...
        </Text>
      </View>
    );
  }

  return (
    <>
      {/* Ikon status bar disetel terang karena latar header selalu berwarna gelap */}
      <StatusBar style="light" />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
          animation: "slide_from_right",
        }}
      >
        {/* Rute terproteksi yang hanya bisa diakses ketika pengguna sudah login */}
        <Stack.Protected guard={Boolean(session)}>
          <Stack.Screen
            name="index"
            options={{
              title: "Alarm",
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="alarm-detail"
            options={{
              title: "Detail & Status Alarm",
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="notifications"
            options={{
              title: "Pusat Notifikasi",
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="settings"
            options={{
              title: "Pengaturan & Profil",
              headerShown: false,
            }}
          />
        </Stack.Protected>

        {/* Rute autentikasi yang hanya tersedia ketika pengguna belum login */}
        <Stack.Protected guard={!session}>
          <Stack.Screen
            name="login"
            options={{
              title: "Masuk",
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="register"
            options={{
              title: "Buat Akun Baru",
              headerShown: false,
            }}
          />
        </Stack.Protected>
      </Stack>
    </>
  );
}
