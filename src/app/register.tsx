// Halaman pendaftaran akun baru (Sign Up) beserta validasi dan indikator loading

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

export default function RegisterScreen() {
  const { theme } = useTheme();
  const {
    isAuthLoading,
    authError,
    authNotice,
    isConfigured,
    clearAuthMessages,
    signUpWithEmailAsync,
  } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Kembali ke halaman masuk dan bersihkan pesan autentikasi
  const handleBackToLogin = () => {
    clearAuthMessages();
    setLocalError(null);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/login");
    }
  };

  // Validasi kecocokan kata sandi lalu jalankan pendaftaran Supabase Sign Up
  const handleSignUp = () => {
    setLocalError(null);
    clearAuthMessages();

    if (password !== confirmPassword) {
      setLocalError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    void signUpWithEmailAsync(email, password, fullName);
  };

  const displayedError = localError ?? authError;

  return (
    <SafeAreaView
      style={[
        authStyles.safeArea,
        { backgroundColor: theme.headerBackground },
      ]}
    >
      {/* Header halaman registrasi */}
      <View
        style={[
          authStyles.header,
          { backgroundColor: theme.headerBackground },
        ]}
      >
        <View style={authStyles.headerLeft}>
          <Pressable
            onPress={handleBackToLogin}
            style={({ pressed }) => [
              authStyles.backButton,
              { opacity: pressed ? 0.78 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke halaman masuk"
          >
            <Ionicons name="arrow-back" size={20} color="#ffffff" />
          </Pressable>
          <Text style={authStyles.headerTitle}>Buat Akun Baru</Text>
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
              Daftar Akun Alarm
            </Text>
            <Text style={[authStyles.subtitle, { color: theme.secondaryText }]}>
              Buat akun untuk menyimpan jadwal alarm dan profil Anda di cloud.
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
                  Kredensial Supabase pada file .env masih kosong. Isi terlebih
                  dahulu sebelum mendaftar.
                </Text>
              </View>
            ) : null}

            {/* Input nama lengkap pengguna */}
            <View style={authStyles.inputGroup}>
              <Text style={[authStyles.label, { color: theme.secondaryText }]}>
                Nama Lengkap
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
                  value={fullName}
                  onChangeText={(text) => {
                    if (localError) setLocalError(null);
                    if (authError || authNotice) clearAuthMessages();
                    setFullName(text);
                  }}
                  placeholder="Contoh: Budi Santoso"
                  placeholderTextColor={theme.mutedText}
                  editable={!isAuthLoading}
                  style={[authStyles.input, { color: theme.text }]}
                  accessibilityLabel="Nama lengkap"
                />
              </View>
            </View>

            {/* Input email pengguna */}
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
                    if (localError) setLocalError(null);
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
                  accessibilityLabel="Email pendaftaran"
                />
              </View>
            </View>

            {/* Input kata sandi baru */}
            <View style={authStyles.inputGroup}>
              <Text style={[authStyles.label, { color: theme.secondaryText }]}>
                Kata Sandi (Min. 6 Karakter)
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
                    if (localError) setLocalError(null);
                    if (authError || authNotice) clearAuthMessages();
                    setPassword(text);
                  }}
                  placeholder="Buat kata sandi"
                  placeholderTextColor={theme.mutedText}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  editable={!isAuthLoading}
                  style={[authStyles.input, { color: theme.text }]}
                  accessibilityLabel="Kata sandi baru"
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

            {/* Input konfirmasi kata sandi */}
            <View style={authStyles.inputGroup}>
              <Text style={[authStyles.label, { color: theme.secondaryText }]}>
                Konfirmasi Kata Sandi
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
                  value={confirmPassword}
                  onChangeText={(text) => {
                    if (localError) setLocalError(null);
                    if (authError || authNotice) clearAuthMessages();
                    setConfirmPassword(text);
                  }}
                  placeholder="Ulangi kata sandi"
                  placeholderTextColor={theme.mutedText}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  editable={!isAuthLoading}
                  onSubmitEditing={handleSignUp}
                  style={[authStyles.input, { color: theme.text }]}
                  accessibilityLabel="Konfirmasi kata sandi"
                />
              </View>
            </View>

            {/* Banner error atau notifikasi sukses pendaftaran */}
            {displayedError ? (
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
                  {displayedError}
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

            {/* Tombol Sign Up dengan indikator loading */}
            <Pressable
              onPress={handleSignUp}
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
                  <Text style={authStyles.submitButtonText}>
                    Mendaftarkan...
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons
                    name="person-add-outline"
                    size={20}
                    color="#ffffff"
                  />
                  <Text style={authStyles.submitButtonText}>Daftar Akun</Text>
                </>
              )}
            </Pressable>

            {/* Tautan kembali ke halaman masuk */}
            <View style={authStyles.footerRow}>
              <Text
                style={[authStyles.footerText, { color: theme.secondaryText }]}
              >
                Sudah punya akun?
              </Text>
              <Pressable onPress={handleBackToLogin} disabled={isAuthLoading}>
                <Text style={[authStyles.footerLink, { color: theme.primary }]}>
                  Masuk di sini
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
