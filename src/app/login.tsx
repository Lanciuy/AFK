// Halaman masuk akun (Sign In) menggunakan Supabase Auth beserta status loading

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { authStyles } from "@/styles/authStyles";

export default function LoginScreen() {
  const { theme } = useTheme();
  const {
    isAuthLoading,
    authError,
    authNotice,
    isConfigured,
    clearAuthMessages,
    signInWithEmailAsync,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Memproses login dan membersihkan pesan sebelumnya
  const handleSignIn = () => {
    void signInWithEmailAsync(email, password);
  };

  // Berpindah ke halaman pendaftaran akun baru
  const handleGoToRegister = () => {
    clearAuthMessages();
    router.push("/register");
  };

  return (
    <SafeAreaView
      style={[
        authStyles.safeArea,
        { backgroundColor: theme.headerBackground },
      ]}
    >
      {/* Header halaman masuk */}
      <View
        style={[
          authStyles.header,
          { backgroundColor: theme.headerBackground },
        ]}
      >
        <View style={authStyles.headerBrand}>
          <Ionicons name="alarm" size={24} color="#ffffff" />
          <Text style={authStyles.headerTitle}>Alarm Cloud</Text>
        </View>
        <ThemeToggle />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={[
            authStyles.scrollContainer,
            { backgroundColor: theme.background },
          ]}
          contentContainerStyle={authStyles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[
              authStyles.card,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[authStyles.title, { color: theme.text }]}>
              Masuk ke Akun
            </Text>
            <Text style={[authStyles.subtitle, { color: theme.secondaryText }]}>
              Simpan dan sinkronkan daftar alarm Anda secara aman di Supabase.
            </Text>

            {/* Peringatan visual jika kredensial .env belum diisi */}
            {!isConfigured ? (
              <View
                style={[
                  authStyles.envBanner,
                  {
                    backgroundColor: "rgba(245, 158, 11, 0.14)",
                    borderColor: "rgba(245, 158, 11, 0.45)",
                  },
                ]}
              >
                <Ionicons name="warning-outline" size={18} color="#d97706" />
                <Text style={[authStyles.envBannerText, { color: "#d97706" }]}>
                  Kredensial Supabase pada file .env masih kosong. Isi
                  EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY
                  lalu mulai ulang server Expo.
                </Text>
              </View>
            ) : null}

            {/* Kolom input email */}
            <View style={authStyles.inputGroup}>
              <Text style={[authStyles.label, { color: theme.secondaryText }]}>
                Email
              </Text>
              <View
                style={[
                  authStyles.inputWrapper,
                  {
                    backgroundColor: theme.inputBackground,
                    borderColor: theme.border,
                  },
                ]}
              >
                <TextInput
                  value={email}
                  onChangeText={(text) => {
                    if (authError || authNotice) clearAuthMessages();
                    setEmail(text);
                  }}
                  placeholder="nama@email.com"
                  placeholderTextColor={theme.mutedText}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isAuthLoading}
                  style={[authStyles.input, { color: theme.text }]}
                  accessibilityLabel="Email masuk"
                />
              </View>
            </View>

            {/* Kolom input kata sandi beserta tombol intip password */}
            <View style={authStyles.inputGroup}>
              <Text style={[authStyles.label, { color: theme.secondaryText }]}>
                Kata Sandi
              </Text>
              <View
                style={[
                  authStyles.inputWrapper,
                  {
                    backgroundColor: theme.inputBackground,
                    borderColor: theme.border,
                  },
                ]}
              >
                <TextInput
                  value={password}
                  onChangeText={(text) => {
                    if (authError || authNotice) clearAuthMessages();
                    setPassword(text);
                  }}
                  placeholder="Masukkan kata sandi"
                  placeholderTextColor={theme.mutedText}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  editable={!isAuthLoading}
                  onSubmitEditing={handleSignIn}
                  style={[authStyles.input, { color: theme.text }]}
                  accessibilityLabel="Kata sandi masuk"
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={authStyles.passwordToggle}
                  accessibilityRole="button"
                  accessibilityLabel="Tampilkan atau sembunyikan kata sandi"
                >
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color={theme.mutedText}
                  />
                </Pressable>
              </View>
            </View>

            {/* Banner error atau notifikasi proses autentikasi */}
            {authError ? (
              <View
                style={[
                  authStyles.errorBox,
                  {
                    backgroundColor: "rgba(239, 68, 68, 0.12)",
                    borderColor: "rgba(239, 68, 68, 0.35)",
                  },
                ]}
              >
                <Ionicons name="alert-circle" size={16} color="#ef4444" />
                <Text style={[authStyles.errorText, { color: "#ef4444" }]}>
                  {authError}
                </Text>
              </View>
            ) : null}

            {authNotice ? (
              <View
                style={[
                  authStyles.noticeBox,
                  {
                    backgroundColor: "rgba(16, 185, 129, 0.12)",
                    borderColor: "rgba(16, 185, 129, 0.35)",
                  },
                ]}
              >
                <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                <Text style={[authStyles.noticeText, { color: "#10b981" }]}>
                  {authNotice}
                </Text>
              </View>
            ) : null}

            {/* Tombol Sign In dengan indikator loading */}
            <Pressable
              onPress={handleSignIn}
              disabled={isAuthLoading}
              style={({ pressed }) => [
                authStyles.submitButton,
                {
                  backgroundColor: theme.primary,
                  opacity: pressed && !isAuthLoading ? 0.85 : 1,
                },
                isAuthLoading && authStyles.submitButtonDisabled,
              ]}
              accessibilityRole="button"
            >
              {isAuthLoading ? (
                <>
                  <ActivityIndicator size="small" color="#ffffff" />
                  <Text style={authStyles.submitButtonText}>Memproses...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="log-in-outline" size={20} color="#ffffff" />
                  <Text style={authStyles.submitButtonText}>Masuk</Text>
                </>
              )}
            </Pressable>

            {/* Tautan menuju layar pendaftaran */}
            <View style={authStyles.footerRow}>
              <Text
                style={[authStyles.footerText, { color: theme.secondaryText }]}
              >
                Belum punya akun?
              </Text>
              <Pressable onPress={handleGoToRegister} disabled={isAuthLoading}>
                <Text style={[authStyles.footerLink, { color: theme.primary }]}>
                  Daftar Sekarang
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
