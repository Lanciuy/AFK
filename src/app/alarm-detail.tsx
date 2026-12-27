// Halaman detail status alarm dan orkestrasi simulasi dering secara modular

import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AlarmQuickReminderSection from "@/components/alarm-detail/AlarmQuickReminderSection";
import AlarmSimulationSection from "@/components/alarm-detail/AlarmSimulationSection";
import MorningBriefingCard from "@/components/MorningBriefingCard";
import ThemeToggle from "@/components/ThemeToggle";
import { useNotifications } from "@/context/NotificationContext";
import { useTheme } from "@/context/ThemeContext";
import { useAlarmSimulation } from "@/hooks/useAlarmSimulation";
import { useMinuteTick } from "@/hooks/useLiveClock";
import { useMorningBriefing } from "@/hooks/useMorningBriefing";
import { triggerErrorHapticAsync } from "@/services/hapticsService";
import {
  cancelSpecificNotificationAsync,
  scheduleDelayedNotificationAsync,
  scheduleSnoozeNotificationAsync,
} from "@/services/notificationService";
import { detailStyles } from "@/styles/detailStyles";
import { calculateRemainingTime } from "@/utils/timeUtils";

interface AlarmDetailParams {
  id?: string;
  label?: string;
  time?: string;
  schedule?: string;
  ringtone?: string;
  snoozeEnabled?: string;
  snoozeInterval?: string;
  snoozeTimes?: string;
  fromNotification?: string;
  notificationTitle?: string;
  notificationBody?: string;
  autoTrigger?: string;
  triggerNonce?: string;
}

export default function AlarmDetailScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    label?: string;
    time?: string;
    schedule?: string;
    ringtone?: string;
    snoozeEnabled?: string;
    snoozeInterval?: string;
    snoozeTimes?: string;
    fromNotification?: string;
    notificationTitle?: string;
    notificationBody?: string;
    autoTrigger?: string;
    triggerNonce?: string;
  }>();

  const alarmKey = params.id ?? "1";
  // Key berdasarkan alarmId memastikan state snooze/pengingat reset bersih saat berpindah alarm via router.replace
  return <AlarmDetailContent key={alarmKey} params={params} />;
}

function AlarmDetailContent({ params }: { params: AlarmDetailParams }) {
  const { theme } = useTheme();
  const { refreshScheduledNotificationsAsync, setLastScheduledId } =
    useNotifications();

  const alarmId = params.id ?? "1";
  const shortAlarmId = alarmId.length > 8 ? alarmId.slice(0, 8) : alarmId;
  const alarmLabel = params.label ?? "Bangun Pagi";
  const alarmTime = params.time ?? "07:00";
  const alarmSchedule = params.schedule ?? "Daily";
  const alarmRingtone = params.ringtone ?? "Default";
  const isSnooze = params.snoozeEnabled === "true";
  const snoozeInterval = params.snoozeInterval ?? "5";
  const snoozeTimes = params.snoozeTimes ?? "3";
  const snoozeIntervalNum = Math.max(1, Number.parseInt(snoozeInterval, 10) || 5);
  const snoozeTimesNum = Math.max(1, Number.parseInt(snoozeTimes, 10) || 3);
  const openedFromNotification = params.fromNotification === "true";
  const notificationTitle = params.notificationTitle;
  const autoTriggerKey =
    params.autoTrigger === "true"
      ? params.triggerNonce && params.triggerNonce.length > 0
        ? params.triggerNonce
        : `${alarmId}-notif`
      : undefined;

  // Pembaruan sisa waktu alarm hanya setiap menit berganti (bukan 1×/detik)
  const minuteTick = useMinuteTick();
  const remainingTimeLabel =
    minuteTick >= 0
      ? calculateRemainingTime(alarmTime, alarmSchedule)
      : calculateRemainingTime(alarmTime, alarmSchedule);

  const [quickNotifId, setQuickNotifId] = useState<string | null>(null);
  const [quickNotifBusy, setQuickNotifBusy] = useState(false);
  const [quickNotifMessage, setQuickNotifMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const [snoozeUsedCount, setSnoozeUsedCount] = useState(0);
  const [activeSnoozeNotifId, setActiveSnoozeNotifId] = useState<string | null>(
    null
  );
  const [snoozeBusy, setSnoozeBusy] = useState(false);
  const [snoozeStatus, setSnoozeStatus] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const {
    isSimulating,
    elapsedSeconds,
    challengeMode,
    setChallengeMode,
    mathQuestion,
    userAnswer,
    challengeError,
    shakeCount,
    targetShakes,
    currentGForce,
    isSensorAvailable,
    startSimulation,
    snoozeSimulation,
    refreshMathQuestion,
    handleAnswerChange,
    submitChallengeAndStop,
  } = useAlarmSimulation(alarmRingtone, autoTriggerKey, () => {
    setSnoozeStatus(null);
    setActiveSnoozeNotifId(null);
  });

  const {
    briefing,
    isLoading,
    isLocatingGps,
    errorMessage,
    selectedLocation,
    locations,
    selectLocation,
    selectCurrentGpsLocation,
    refreshBriefing,
  } = useMorningBriefing();

  const scrollViewRef = useRef<ScrollViewInstance | null>(null);

  const handleGoBack = () => {
    if (isSimulating) {
      void triggerErrorHapticAsync();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  // Auto-scroll ke panel tantangan dan blokir tombol kembali hardware Android saat alarm aktif berdering
  useEffect(() => {
    if (!isSimulating) {
      return;
    }

    scrollViewRef.current?.scrollTo({ y: 0, animated: true });

    const backSub = BackHandler.addEventListener("hardwareBackPress", () => {
      void triggerErrorHapticAsync();
      return true;
    });

    return () => {
      backSub.remove();
    };
  }, [isSimulating]);

  const handleScheduleQuickReminder = async () => {
    setQuickNotifBusy(true);
    setQuickNotifMessage(null);
    try {
      const id = await scheduleDelayedNotificationAsync(
        5,
        `Pengingat: ${alarmLabel}`,
        `Alarm pukul ${alarmTime} (${alarmSchedule}). Ketuk untuk kembali ke detail ini.`,
        {
          screen: "/alarm-detail",
          id: alarmId,
          label: alarmLabel,
          time: alarmTime,
          schedule: alarmSchedule,
          ringtone: alarmRingtone,
          snoozeEnabled: String(isSnooze),
          snoozeInterval,
          snoozeTimes,
          source: "local-delayed",
        }
      );
      setQuickNotifId(id);
      setLastScheduledId(id);
      setQuickNotifMessage({
        tone: "success",
        text: "Dijadwalkan dalam 5 detik.",
      });
      await refreshScheduledNotificationsAsync();
    } catch (error) {
      setQuickNotifMessage({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Gagal menjadwalkan pengingat notifikasi.",
      });
    } finally {
      setQuickNotifBusy(false);
    }
  };

  const handleCancelQuickReminder = async () => {
    if (!quickNotifId) return;
    setQuickNotifBusy(true);
    try {
      await cancelSpecificNotificationAsync(quickNotifId);
      setQuickNotifId(null);
      setQuickNotifMessage({
        tone: "success",
        text: "Pengingat dibatalkan.",
      });
      await refreshScheduledNotificationsAsync();
    } catch (error) {
      setQuickNotifMessage({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Gagal membatalkan pengingat notifikasi.",
      });
    } finally {
      setQuickNotifBusy(false);
    }
  };

  const handleSnoozeSimulation = async () => {
    if (snoozeBusy || snoozeUsedCount >= snoozeTimesNum) return;
    setSnoozeBusy(true);
    snoozeSimulation();
    const nextUsed = snoozeUsedCount + 1;
    setSnoozeUsedCount(nextUsed);

    if (Platform.OS === "web") {
      setSnoozeStatus({
        tone: "success",
        text: `Alarm ditunda ${snoozeIntervalNum} menit (${nextUsed}/${snoozeTimesNum}). Notifikasi tunda hanya aktif di Android/iOS.`,
      });
      setSnoozeBusy(false);
      return;
    }

    try {
      const notifId = await scheduleSnoozeNotificationAsync(
        {
          id: alarmId,
          label: alarmLabel,
          time: alarmTime,
          schedule: alarmSchedule,
          ringtone: alarmRingtone,
          snoozeInterval: snoozeIntervalNum,
          snoozeTimes: snoozeTimesNum,
        },
        snoozeIntervalNum
      );
      setActiveSnoozeNotifId(notifId);
      setLastScheduledId(notifId);
      setSnoozeStatus({
        tone: "success",
        text: `Alarm ditunda ${snoozeIntervalNum} menit (${nextUsed}/${snoozeTimesNum}). Notifikasi pengingat dijadwalkan.`,
      });
      await refreshScheduledNotificationsAsync();
    } catch (error) {
      setSnoozeStatus({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Dering dihentikan, tetapi gagal menjadwalkan notifikasi tunda.",
      });
    } finally {
      setSnoozeBusy(false);
    }
  };

  const handleCancelSnooze = async () => {
    if (!activeSnoozeNotifId || snoozeBusy) return;
    setSnoozeBusy(true);
    try {
      await cancelSpecificNotificationAsync(activeSnoozeNotifId);
      setActiveSnoozeNotifId(null);
      setSnoozeStatus({
        tone: "success",
        text: "Jadwal tunda (snooze) berhasil dibatalkan.",
      });
      await refreshScheduledNotificationsAsync();
    } catch (error) {
      setSnoozeStatus({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Gagal membatalkan jadwal tunda (snooze).",
      });
    } finally {
      setSnoozeBusy(false);
    }
  };

  const simulationSection = (
    <AlarmSimulationSection
      alarmTime={alarmTime}
      alarmLabel={alarmLabel}
      isSimulating={isSimulating}
      elapsedSeconds={elapsedSeconds}
      challengeMode={challengeMode}
      onSelectChallengeMode={setChallengeMode}
      mathQuestion={mathQuestion}
      userAnswer={userAnswer}
      challengeError={challengeError}
      onChangeAnswer={handleAnswerChange}
      onRefreshQuestion={refreshMathQuestion}
      onSubmitChallenge={submitChallengeAndStop}
      shakeCount={shakeCount}
      targetShakes={targetShakes}
      currentGForce={currentGForce}
      isSensorAvailable={isSensorAvailable}
      isSnooze={isSnooze}
      snoozeIntervalNum={snoozeIntervalNum}
      snoozeTimesNum={snoozeTimesNum}
      snoozeUsedCount={snoozeUsedCount}
      snoozeBusy={snoozeBusy}
      snoozeStatus={snoozeStatus}
      activeSnoozeNotifId={activeSnoozeNotifId}
      onStartSimulation={() => {
        setSnoozeStatus(null);
        startSimulation();
      }}
      onSnoozeSimulation={() => void handleSnoozeSimulation()}
      onCancelSnooze={() => void handleCancelSnooze()}
    />
  );

  return (
    <SafeAreaView
      style={[
        detailStyles.safeArea,
        { backgroundColor: theme.headerBackground },
      ]}
    >
      {/* Header bar */}
      <View style={detailStyles.header}>
        <View style={detailStyles.headerLeft}>
          <Pressable
            onPress={handleGoBack}
            style={({ pressed }) => [
              detailStyles.iconButton,
              {
                opacity: isSimulating ? 0.45 : pressed ? 0.78 : 1,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={
              isSimulating
                ? "Selesaikan tantangan terlebih dahulu untuk keluar"
                : "Kembali ke daftar alarm"
            }
            hitSlop={8}
          >
            <Ionicons
              name={isSimulating ? "lock-closed" : "arrow-back"}
              size={20}
              color="#ffffff"
            />
          </Pressable>
          <Text style={detailStyles.headerTitle}>
            {isSimulating ? "Alarm Berbunyi!" : "Detail Alarm"}
          </Text>
        </View>

        <ThemeToggle />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          ref={scrollViewRef}
          style={[
            detailStyles.bodyContainer,
            { backgroundColor: theme.background },
          ]}
          contentContainerStyle={detailStyles.bodyContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Saat alarm berbunyi, panel tantangan tampil paling atas */}
          {isSimulating ? simulationSection : null}

          {/* Banner konfirmasi alarm aktif */}
          <View
            style={[
              detailStyles.successBanner,
              {
                backgroundColor: theme.selectedBackground,
                borderColor: theme.selectedBorder,
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={22} color={theme.primary} />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  detailStyles.successBannerTitle,
                  { color: theme.primary },
                ]}
              >
                ALARM BERHASIL DISETEL &amp; AKTIF
              </Text>
              <Text
                style={[
                  detailStyles.successBannerSubtitle,
                  { color: theme.secondaryText },
                ]}
              >
                Akan berbunyi dalam {remainingTimeLabel}
              </Text>
              {openedFromNotification ? (
                <View style={detailStyles.notifOriginPill}>
                  <Ionicons name="notifications" size={12} color="#10b981" />
                  <Text style={detailStyles.notifOriginText}>
                    Dibuka dari Notifikasi
                    {notificationTitle ? ` • ${notificationTitle}` : ""}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* Kartu jam dan rincian jadwal */}
          <View
            style={[
              detailStyles.mainCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[detailStyles.labelBadge, { color: theme.primary }]}>
              {alarmLabel} • #{shortAlarmId}
            </Text>
            <Text style={[detailStyles.bigTimeText, { color: theme.text }]}>
              {alarmTime}
            </Text>
            <View style={detailStyles.badgeRow}>
              <View
                style={[
                  detailStyles.subBadge,
                  { backgroundColor: theme.selectedBackground },
                ]}
              >
                <Ionicons
                  name="calendar-outline"
                  size={14}
                  color={theme.primary}
                />
                <Text
                  style={[detailStyles.subBadgeText, { color: theme.primary }]}
                >
                  {alarmSchedule}
                </Text>
              </View>

              <View
                style={[
                  detailStyles.subBadge,
                  { backgroundColor: theme.inputBackground },
                ]}
              >
                <Ionicons
                  name="musical-notes-outline"
                  size={14}
                  color={theme.secondaryText}
                />
                <Text
                  style={[
                    detailStyles.subBadgeText,
                    { color: theme.secondaryText },
                  ]}
                >
                  {alarmRingtone}
                </Text>
              </View>
            </View>
          </View>

          {/* Panel simulasi saat tidak berbunyi */}
          {!isSimulating ? simulationSection : null}

          {/* Kartu cuaca reusable yang sama dengan halaman Beranda */}
          <MorningBriefingCard
            title="Kondisi Cuaca Saat Alarm Berbunyi"
            briefing={briefing}
            isLoading={isLoading}
            isLocatingGps={isLocatingGps}
            errorMessage={errorMessage}
            selectedLocation={selectedLocation}
            locations={locations}
            onSelectLocation={selectLocation}
            onSelectGps={selectCurrentGpsLocation}
            onRefresh={refreshBriefing}
          />

          {/* Konfigurasi tunda (snooze) */}
          <View
            style={[
              detailStyles.sectionCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[detailStyles.sectionTitle, { color: theme.text }]}>
              Konfigurasi Tunda (Snooze)
            </Text>
            <View style={detailStyles.paramRow}>
              <Text
                style={[
                  detailStyles.paramLabel,
                  { color: theme.secondaryText },
                ]}
              >
                Status Snooze
              </Text>
              <Text
                style={[
                  detailStyles.paramValue,
                  { color: isSnooze ? theme.primary : theme.mutedText },
                ]}
              >
                {isSnooze ? "Aktif" : "Nonaktif"}
              </Text>
            </View>

            {isSnooze ? (
              <>
                <View style={detailStyles.paramRow}>
                  <Text
                    style={[
                      detailStyles.paramLabel,
                      { color: theme.secondaryText },
                    ]}
                  >
                    Interval
                  </Text>
                  <Text
                    style={[detailStyles.paramValue, { color: theme.text }]}
                  >
                    {snoozeInterval} menit sekali
                  </Text>
                </View>
                <View style={detailStyles.paramRow}>
                  <Text
                    style={[
                      detailStyles.paramLabel,
                      { color: theme.secondaryText },
                    ]}
                  >
                    Frekuensi
                  </Text>
                  <Text
                    style={[detailStyles.paramValue, { color: theme.text }]}
                  >
                    {snoozeTimes} kali pengulangan
                  </Text>
                </View>
              </>
            ) : null}
          </View>

          {/* Pengingat notifikasi cepat 5 detik */}
          <AlarmQuickReminderSection
            quickNotifId={quickNotifId}
            quickNotifBusy={quickNotifBusy}
            quickNotifMessage={quickNotifMessage}
            onSchedule={() => void handleScheduleQuickReminder()}
            onCancel={() => void handleCancelQuickReminder()}
          />

          {/* Tombol navigasi (disembunyikan saat alarm berdering agar fokus ke tantangan/snooze) */}
          {!isSimulating ? (
            <View style={detailStyles.navButtonGroup}>
              <Pressable
                onPress={handleGoBack}
                style={({ pressed }) => [
                  detailStyles.navActionButton,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
                accessibilityRole="button"
              >
                <Ionicons
                  name="arrow-back-outline"
                  size={18}
                  color={theme.text}
                />
                <Text style={[detailStyles.navButtonText, { color: theme.text }]}>
                  Kembali ke Daftar
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.replace("/")}
                style={({ pressed }) => [
                  detailStyles.navActionButton,
                  {
                    backgroundColor: theme.primary,
                    borderColor: theme.primary,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
                accessibilityRole="button"
              >
                <Ionicons name="checkmark-done" size={18} color="#ffffff" />
                <Text style={[detailStyles.navButtonText, { color: "#ffffff" }]}>
                  Selesai &amp; Ke Beranda
                </Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
