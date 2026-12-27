// Halaman Pengaturan & Profil: ringkasan akun, preferensi alarm & tema, sinkronisasi OS, dan keluar akun

import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationContext";
import { useTheme } from "@/context/ThemeContext";
import {
  fetchUserAlarmsFromDbAsync,
  getCachedUserAlarms,
} from "@/services/alarmRepositoryService";
import { triggerLightImpactAsync } from "@/services/hapticsService";
import { syncAllActiveAlarmsAsync } from "@/services/notificationService";
import {
  getAutoOpenOnForegroundAlarmAsync,
  getChallengeDifficultyAsync,
  getDefaultChallengeModeAsync,
  getFadeInVolumeAsync,
  setAutoOpenOnForegroundAlarmAsync,
  setChallengeDifficultyAsync,
  setDefaultChallengeModeAsync,
  setFadeInVolumeAsync,
} from "@/services/preferencesService";
import {
  getWakeStatsAsync,
  resetWakeStatsAsync,
  type WakeStats,
} from "@/services/wakeStatsService";
import { settingsStyles } from "@/styles/settingsStyles";
import type {
  AlarmChallengeDifficulty,
  AlarmChallengeMode,
  AlarmItem,
} from "@/types/alarm";

export default function SettingsScreen() {
  const { theme, isDarkMode, toggleTheme } = useTheme();
  const { user, isConfigured, isAuthLoading, signOutAsync } = useAuth();
  const { scheduledNotifications, refreshScheduledNotificationsAsync } =
    useNotifications();

  const userId = user?.id ?? null;
  const fullName =
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    user?.email?.split("@")[0] ||
    "Pengguna";
  const userEmail = user?.email ?? "Mode lokal";
  const initialLetter = fullName.charAt(0).toUpperCase() || "P";

  const [alarms, setAlarms] = useState<AlarmItem[]>(() =>
    userId ? (getCachedUserAlarms(userId) ?? []) : []
  );
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  const [defaultChallenge, setDefaultChallenge] =
    useState<AlarmChallengeMode>("math");
  const [difficulty, setDifficulty] =
    useState<AlarmChallengeDifficulty>("medium");
  const [fadeInVolume, setFadeInVolume] = useState(true);
  const [autoOpenFg, setAutoOpenFg] = useState(true);
  const [wakeStats, setWakeStats] = useState<WakeStats>({
    currentStreak: 0,
    bestStreak: 0,
    totalCompleted: 0,
    totalSnoozes: 0,
    totalElapsedSeconds: 0,
    lastCompletedDate: null,
  });

  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  // Segarkan statistik, preferensi, dan antrean OS setiap kali halaman Pengaturan kembali difokuskan
  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      Promise.all([
        getDefaultChallengeModeAsync(),
        getChallengeDifficultyAsync(),
        getFadeInVolumeAsync(),
        getAutoOpenOnForegroundAlarmAsync(),
        getWakeStatsAsync(),
        refreshScheduledNotificationsAsync(),
      ])
        .then(
          ([
            savedChallenge,
            savedDifficulty,
            savedFadeIn,
            savedAutoOpen,
            savedStats,
          ]) => {
            if (!isActive) return;
            setDefaultChallenge(savedChallenge);
            setDifficulty(savedDifficulty);
            setFadeInVolume(savedFadeIn);
            setAutoOpenFg(savedAutoOpen);
            setWakeStats(savedStats);
          }
        )
        .catch(() => {
          // Gunakan nilai default jika pembacaan preferensi gagal
        });

      if (userId && isConfigured) {
        const cached = getCachedUserAlarms(userId);
        if (cached) {
          setAlarms(cached);
        } else {
          Promise.resolve()
            .then(() => {
              if (isActive) setIsLoadingStats(true);
              return fetchUserAlarmsFromDbAsync(userId);
            })
            .then((remoteAlarms) => {
              if (isActive) setAlarms(remoteAlarms);
            })
            .catch(() => {
              // Biarkan statistik bernilai sebelumnya jika gagal terhubung ke cloud
            })
            .finally(() => {
              if (isActive) setIsLoadingStats(false);
            });
        }
      }

      return () => {
        isActive = false;
      };
    }, [userId, isConfigured, refreshScheduledNotificationsAsync])
  );

  const totalAlarms = alarms.length;
  const activeAlarms = alarms.filter((item) => item.isActive).length;

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  const handleChangeChallenge = (mode: AlarmChallengeMode) => {
    void triggerLightImpactAsync();
    setDefaultChallenge(mode);
    void setDefaultChallengeModeAsync(mode);
  };

  const handleToggleAutoOpen = (next: boolean) => {
    void triggerLightImpactAsync();
    setAutoOpenFg(next);
    void setAutoOpenOnForegroundAlarmAsync(next);
  };

  const handleChangeDifficulty = (next: AlarmChallengeDifficulty) => {
    void triggerLightImpactAsync();
    setDifficulty(next);
    void setChallengeDifficultyAsync(next);
  };

  const handleToggleFadeIn = (next: boolean) => {
    void triggerLightImpactAsync();
    setFadeInVolume(next);
    void setFadeInVolumeAsync(next);
  };

  const handleResetWakeStats = () => {
    const message = "Reset seluruh riwayat streak dan statistik bangun pagi?";
    const executeReset = () => {
      void resetWakeStatsAsync().then((cleared) => setWakeStats(cleared));
    };

    if (Platform.OS === "web") {
      if (
        typeof globalThis.confirm !== "function" ||
        globalThis.confirm(message)
      ) {
        executeReset();
      }
      return;
    }

    Alert.alert("Reset Statistik", message, [
      { text: "Batal", style: "cancel" },
      { text: "Reset", style: "destructive", onPress: executeReset },
    ]);
  };

  const avgWakeSeconds =
    wakeStats.totalCompleted > 0
      ? Math.round(wakeStats.totalElapsedSeconds / wakeStats.totalCompleted)
      : 0;
  const hasWakeStats =
    wakeStats.totalCompleted > 0 || wakeStats.totalSnoozes > 0;

  const handleSyncAllToOs = async () => {
    if (isSyncingAll) return;
    setIsSyncingAll(true);
    setSyncFeedback(null);

    try {
      const sourceAlarms =
        userId && isConfigured
          ? await fetchUserAlarmsFromDbAsync(userId)
          : alarms;
      setAlarms(sourceAlarms);

      const result = await syncAllActiveAlarmsAsync(sourceAlarms);
      await refreshScheduledNotificationsAsync();

      if (Platform.OS === "web") {
        setSyncFeedback({
          tone: "error",
          text: "Penjadwalan notifikasi OS hanya tersedia di Android/iOS.",
        });
      } else if (!result.permissionGranted) {
        setSyncFeedback({
          tone: "error",
          text: "Izin notifikasi belum diberikan. Aktifkan izin notifikasi pada pengaturan HP.",
        });
      } else {
        setSyncFeedback({
          tone: "success",
          text: `Berhasil menyinkronkan ${result.syncedCount} alarm aktif (${result.scheduledIdsCount} jadwal OS).`,
        });
      }
    } catch (error) {
      setSyncFeedback({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Gagal menyinkronkan jadwal alarm ke sistem OS.",
      });
    } finally {
      setIsSyncingAll(false);
    }
  };

  const handleConfirmSignOut = () => {
    const message =
      "Keluar dari akun ini? Jadwal notifikasi alarm akun akan dibersihkan dari perangkat.";
    if (Platform.OS === "web") {
      const confirmed =
        typeof globalThis.confirm === "function"
          ? globalThis.confirm(message)
          : true;
      if (confirmed) {
        void signOutAsync();
      }
      return;
    }

    Alert.alert("Keluar Akun", message, [
      { text: "Batal", style: "cancel" },
      {
        text: "Keluar",
        style: "destructive",
        onPress: () => {
          void signOutAsync();
        },
      },
    ]);
  };

  const switchThumbColor = (active: boolean) =>
    active ? theme.primary : isDarkMode ? "#64748b" : "#f1f5f9";
  const webSwitchProps = (active: boolean) =>
    Platform.OS === "web" ? { activeThumbColor: switchThumbColor(active) } : {};

  return (
    <SafeAreaView
      style={[
        settingsStyles.safeArea,
        { backgroundColor: theme.headerBackground },
      ]}
    >
      {/* Header */}
      <View style={settingsStyles.header}>
        <View style={settingsStyles.headerLeft}>
          <Pressable
            onPress={handleGoBack}
            style={({ pressed }) => [
              settingsStyles.backButton,
              { opacity: pressed ? 0.78 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke beranda"
            hitSlop={6}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </Pressable>
          <Text style={settingsStyles.headerTitle}>Pengaturan &amp; Profil</Text>
        </View>
        <ThemeToggle />
      </View>

      <ScrollView
        style={[
          settingsStyles.bodyContainer,
          { backgroundColor: theme.background },
        ]}
        contentContainerStyle={settingsStyles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Kartu Profil Pengguna */}
        <View
          style={[
            settingsStyles.sectionCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={settingsStyles.profileRow}>
            <View
              style={[
                settingsStyles.avatarCircle,
                { backgroundColor: theme.primary },
              ]}
            >
              <Text style={settingsStyles.avatarText}>{initialLetter}</Text>
            </View>
            <View style={settingsStyles.profileMeta}>
              <Text
                numberOfLines={1}
                style={[settingsStyles.profileName, { color: theme.text }]}
              >
                {fullName}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  settingsStyles.profileEmail,
                  { color: theme.secondaryText },
                ]}
              >
                {userEmail}
              </Text>
              <View
                style={[
                  settingsStyles.statusPill,
                  {
                    backgroundColor: isConfigured
                      ? "rgba(16, 185, 129, 0.14)"
                      : "rgba(245, 158, 11, 0.14)",
                  },
                ]}
              >
                <Ionicons
                  name={isConfigured ? "cloud-done-outline" : "cloud-offline-outline"}
                  size={13}
                  color={isConfigured ? "#10b981" : "#d97706"}
                />
                <Text
                  style={[
                    settingsStyles.statusPillText,
                    { color: isConfigured ? "#10b981" : "#d97706" },
                  ]}
                >
                  {isConfigured ? "Tersinkron Supabase" : "Mode Lokal"}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Ringkasan Statistik Sistem */}
        <View
          style={[
            settingsStyles.sectionCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={settingsStyles.sectionTitleRow}>
            <Ionicons
              name="stats-chart-outline"
              size={18}
              color={theme.primary}
            />
            <Text style={[settingsStyles.sectionTitle, { color: theme.text }]}>
              Ringkasan Sistem
            </Text>
          </View>

          <View style={settingsStyles.statsRow}>
            <View
              style={[
                settingsStyles.statBox,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.border,
                },
              ]}
            >
              {isLoadingStats ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <Text style={[settingsStyles.statValue, { color: theme.text }]}>
                  {totalAlarms}
                </Text>
              )}
              <Text
                style={[settingsStyles.statLabel, { color: theme.mutedText }]}
              >
                Total Alarm
              </Text>
            </View>

            <View
              style={[
                settingsStyles.statBox,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.border,
                },
              ]}
            >
              {isLoadingStats ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <Text
                  style={[settingsStyles.statValue, { color: theme.primary }]}
                >
                  {activeAlarms}
                </Text>
              )}
              <Text
                style={[settingsStyles.statLabel, { color: theme.mutedText }]}
              >
                Alarm Aktif
              </Text>
            </View>

            <View
              style={[
                settingsStyles.statBox,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[settingsStyles.statValue, { color: "#10b981" }]}>
                {scheduledNotifications.length}
              </Text>
              <Text
                style={[settingsStyles.statLabel, { color: theme.mutedText }]}
              >
                Antrean OS
              </Text>
            </View>
          </View>
        </View>

        {/* Statistik & Streak Bangun Pagi */}
        <View
          style={[
            settingsStyles.sectionCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={settingsStyles.sectionHeaderRow}>
            <View style={settingsStyles.sectionTitleRow}>
              <Ionicons name="flame-outline" size={18} color={theme.primary} />
              <Text style={[settingsStyles.sectionTitle, { color: theme.text }]}>
                Statistik &amp; Streak Bangun
              </Text>
            </View>
            {hasWakeStats ? (
              <Pressable
                onPress={handleResetWakeStats}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Text style={settingsStyles.resetLinkText}>Reset</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={settingsStyles.statsRow}>
            <View
              style={[
                settingsStyles.statBox,
                {
                  backgroundColor: theme.selectedBackground,
                  borderColor: theme.selectedBorder,
                },
              ]}
            >
              <Text
                style={[settingsStyles.statValue, { color: theme.primary }]}
              >
                {wakeStats.currentStreak}
              </Text>
              <Text
                style={[settingsStyles.statLabel, { color: theme.mutedText }]}
              >
                Streak (hari)
              </Text>
            </View>

            <View
              style={[
                settingsStyles.statBox,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[settingsStyles.statValue, { color: theme.text }]}>
                {wakeStats.bestStreak}
              </Text>
              <Text
                style={[settingsStyles.statLabel, { color: theme.mutedText }]}
              >
                Rekor (hari)
              </Text>
            </View>

            <View
              style={[
                settingsStyles.statBox,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[settingsStyles.statValue, { color: "#10b981" }]}>
                {wakeStats.totalCompleted}
              </Text>
              <Text
                style={[settingsStyles.statLabel, { color: theme.mutedText }]}
              >
                Tantangan
              </Text>
            </View>
          </View>

          <Text
            style={[
              settingsStyles.preferenceSubtitle,
              { color: theme.mutedText },
            ]}
          >
            {hasWakeStats
              ? `Rata-rata bangun: ${avgWakeSeconds} detik • Total snooze: ${wakeStats.totalSnoozes}×`
              : "Selesaikan tantangan alarm pertamamu untuk mulai mencatat streak bangun pagi."}
          </Text>
        </View>

        {/* Preferensi Alarm & Tampilan */}
        <View
          style={[
            settingsStyles.sectionCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={settingsStyles.sectionTitleRow}>
            <Ionicons
              name="options-outline"
              size={18}
              color={theme.primary}
            />
            <Text style={[settingsStyles.sectionTitle, { color: theme.text }]}>
              Preferensi Alarm &amp; Tampilan
            </Text>
          </View>

          <View style={settingsStyles.preferenceRow}>
            <View style={settingsStyles.preferenceTextGroup}>
              <Text
                style={[settingsStyles.preferenceTitle, { color: theme.text }]}
              >
                Mode Gelap
              </Text>
              <Text
                style={[
                  settingsStyles.preferenceSubtitle,
                  { color: theme.mutedText },
                ]}
              >
                Tampilan nyaman untuk malam hari (disimpan otomatis)
              </Text>
            </View>
            <Switch
              value={isDarkMode}
              onValueChange={toggleTheme}
              trackColor={{
                false: isDarkMode ? "#334155" : "#cbd5e1",
                true: isDarkMode ? "#7f1d1d" : "#fecaca",
              }}
              thumbColor={switchThumbColor(isDarkMode)}
              {...webSwitchProps(isDarkMode)}
              accessibilityLabel="Aktifkan Mode Gelap"
            />
          </View>

          <View
            style={[
              settingsStyles.divider,
              { backgroundColor: theme.border },
            ]}
          />

          <View style={{ gap: 6 }}>
            <Text
              style={[settingsStyles.preferenceTitle, { color: theme.text }]}
            >
              Tantangan Bangun Default
            </Text>
            <Text
              style={[
                settingsStyles.preferenceSubtitle,
                { color: theme.mutedText },
              ]}
            >
              Dipilih otomatis saat simulasi atau notifikasi alarm berbunyi
            </Text>
            <View style={settingsStyles.challengeChipRow}>
              <Pressable
                onPress={() => handleChangeChallenge("math")}
                style={({ pressed }) => [
                  settingsStyles.challengeChip,
                  {
                    backgroundColor:
                      defaultChallenge === "math"
                        ? theme.selectedBackground
                        : theme.inputBackground,
                    borderColor:
                      defaultChallenge === "math"
                        ? theme.selectedBorder
                        : theme.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
                accessibilityRole="radio"
                accessibilityState={{ checked: defaultChallenge === "math" }}
              >
                <Ionicons
                  name="calculator-outline"
                  size={16}
                  color={
                    defaultChallenge === "math"
                      ? theme.primary
                      : theme.secondaryText
                  }
                />
                <Text
                  style={[
                    settingsStyles.challengeChipText,
                    {
                      color:
                        defaultChallenge === "math"
                          ? theme.primary
                          : theme.secondaryText,
                    },
                  ]}
                >
                  Matematika
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleChangeChallenge("shake")}
                style={({ pressed }) => [
                  settingsStyles.challengeChip,
                  {
                    backgroundColor:
                      defaultChallenge === "shake"
                        ? theme.selectedBackground
                        : theme.inputBackground,
                    borderColor:
                      defaultChallenge === "shake"
                        ? theme.selectedBorder
                        : theme.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
                accessibilityRole="radio"
                accessibilityState={{ checked: defaultChallenge === "shake" }}
              >
                <Ionicons
                  name="phone-portrait-outline"
                  size={16}
                  color={
                    defaultChallenge === "shake"
                      ? theme.primary
                      : theme.secondaryText
                  }
                />
                <Text
                  style={[
                    settingsStyles.challengeChipText,
                    {
                      color:
                        defaultChallenge === "shake"
                          ? theme.primary
                          : theme.secondaryText,
                    },
                  ]}
                >
                  Goyangkan HP
                </Text>
              </Pressable>
            </View>
          </View>

          <View
            style={[
              settingsStyles.divider,
              { backgroundColor: theme.border },
            ]}
          />

          <View style={{ gap: 6 }}>
            <Text
              style={[settingsStyles.preferenceTitle, { color: theme.text }]}
            >
              Tingkat Kesulitan Tantangan
            </Text>
            <Text
              style={[
                settingsStyles.preferenceSubtitle,
                { color: theme.mutedText },
              ]}
            >
              {difficulty === "easy"
                ? "Ringan: penjumlahan sederhana atau 6× goyangan HP"
                : difficulty === "hard"
                  ? "Menantang: hitungan 2 langkah atau 15× goyangan HP"
                  : "Seimbang: operasi standar atau 10× goyangan HP"}
            </Text>
            <View style={settingsStyles.challengeChipRow}>
              {(
                [
                  { id: "easy", label: "Mudah" },
                  { id: "medium", label: "Sedang" },
                  { id: "hard", label: "Sulit" },
                ] as const
              ).map((option) => {
                const isSelected = difficulty === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => handleChangeDifficulty(option.id)}
                    style={({ pressed }) => [
                      settingsStyles.challengeChip,
                      {
                        backgroundColor: isSelected
                          ? theme.selectedBackground
                          : theme.inputBackground,
                        borderColor: isSelected
                          ? theme.selectedBorder
                          : theme.border,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                  >
                    <Text
                      style={[
                        settingsStyles.challengeChipText,
                        {
                          color: isSelected
                            ? theme.primary
                            : theme.secondaryText,
                        },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View
            style={[
              settingsStyles.divider,
              { backgroundColor: theme.border },
            ]}
          />

          <View style={settingsStyles.preferenceRow}>
            <View style={settingsStyles.preferenceTextGroup}>
              <Text
                style={[settingsStyles.preferenceTitle, { color: theme.text }]}
              >
                Volume Naik Bertahap (Fade-In)
              </Text>
              <Text
                style={[
                  settingsStyles.preferenceSubtitle,
                  { color: theme.mutedText },
                ]}
              >
                Mulai dering dari lembut lalu naik perlahan ke volume penuh
              </Text>
            </View>
            <Switch
              value={fadeInVolume}
              onValueChange={handleToggleFadeIn}
              trackColor={{
                false: isDarkMode ? "#334155" : "#cbd5e1",
                true: isDarkMode ? "#7f1d1d" : "#fecaca",
              }}
              thumbColor={switchThumbColor(fadeInVolume)}
              {...webSwitchProps(fadeInVolume)}
              accessibilityLabel="Aktifkan volume naik bertahap"
            />
          </View>

          <View
            style={[
              settingsStyles.divider,
              { backgroundColor: theme.border },
            ]}
          />

          <View style={settingsStyles.preferenceRow}>
            <View style={settingsStyles.preferenceTextGroup}>
              <Text
                style={[settingsStyles.preferenceTitle, { color: theme.text }]}
              >
                Buka Layar Dering Otomatis
              </Text>
              <Text
                style={[
                  settingsStyles.preferenceSubtitle,
                  { color: theme.mutedText },
                ]}
              >
                Langsung buka tantangan &amp; bunyikan alarm saat notifikasi tiba ketika aplikasi sedang dibuka
              </Text>
            </View>
            <Switch
              value={autoOpenFg}
              onValueChange={handleToggleAutoOpen}
              trackColor={{
                false: isDarkMode ? "#334155" : "#cbd5e1",
                true: isDarkMode ? "#7f1d1d" : "#fecaca",
              }}
              thumbColor={switchThumbColor(autoOpenFg)}
              {...webSwitchProps(autoOpenFg)}
              accessibilityLabel="Buka layar dering otomatis saat foreground"
            />
          </View>
        </View>

        {/* Notifikasi & Sinkronisasi OS */}
        <View
          style={[
            settingsStyles.sectionCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={settingsStyles.sectionTitleRow}>
            <Ionicons
              name="notifications-outline"
              size={18}
              color={theme.primary}
            />
            <Text style={[settingsStyles.sectionTitle, { color: theme.text }]}>
              Notifikasi &amp; Sinkronisasi OS
            </Text>
          </View>

          <Pressable
            onPress={() => void handleSyncAllToOs()}
            disabled={isSyncingAll}
            style={({ pressed }) => [
              settingsStyles.primaryButton,
              {
                backgroundColor: theme.primary,
                opacity: pressed || isSyncingAll ? 0.8 : 1,
              },
            ]}
            accessibilityRole="button"
          >
            {isSyncingAll ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Ionicons name="sync-outline" size={18} color="#ffffff" />
            )}
            <Text style={settingsStyles.primaryButtonText}>
              {isSyncingAll
                ? "Menyinkronkan..."
                : "Sinkronkan Semua Alarm Aktif ke OS"}
            </Text>
          </Pressable>

          {syncFeedback ? (
            <View
              style={[
                settingsStyles.feedbackBanner,
                {
                  backgroundColor:
                    syncFeedback.tone === "success"
                      ? "rgba(16, 185, 129, 0.12)"
                      : "rgba(239, 68, 68, 0.12)",
                  borderColor:
                    syncFeedback.tone === "success"
                      ? "rgba(16, 185, 129, 0.4)"
                      : "rgba(239, 68, 68, 0.4)",
                },
              ]}
            >
              <Ionicons
                name={
                  syncFeedback.tone === "success"
                    ? "checkmark-circle"
                    : "alert-circle"
                }
                size={18}
                color={
                  syncFeedback.tone === "success" ? "#10b981" : "#ef4444"
                }
              />
              <Text
                style={[
                  settingsStyles.feedbackText,
                  {
                    color:
                      syncFeedback.tone === "success" ? "#10b981" : "#ef4444",
                  },
                ]}
              >
                {syncFeedback.text}
              </Text>
            </View>
          ) : null}

          <Pressable
            onPress={() => router.push("/notifications")}
            style={({ pressed }) => [
              settingsStyles.secondaryButton,
              {
                backgroundColor: theme.inputBackground,
                borderColor: theme.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
            accessibilityRole="button"
          >
            <Ionicons
              name="paper-plane-outline"
              size={18}
              color={theme.text}
            />
            <Text
              style={[
                settingsStyles.secondaryButtonText,
                { color: theme.text },
              ]}
            >
              Pusat Notifikasi &amp; Push (Modul 6)
            </Text>
          </Pressable>
        </View>

        {/* Keluar Akun */}
        <View
          style={[
            settingsStyles.sectionCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Pressable
            onPress={handleConfirmSignOut}
            disabled={isAuthLoading}
            style={({ pressed }) => [
              settingsStyles.dangerButton,
              { opacity: pressed || isAuthLoading ? 0.78 : 1 },
            ]}
            accessibilityRole="button"
          >
            {isAuthLoading ? (
              <ActivityIndicator size="small" color="#ef4444" />
            ) : (
              <Ionicons name="log-out-outline" size={18} color="#ef4444" />
            )}
            <Text style={settingsStyles.dangerButtonText}>
              Keluar dari Akun
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
