// Halaman Pusat Notifikasi (Modul 6): orkestrator 4 tab modular (Lokal, Token Push, Uji Remote, Log & Rute)

import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Device from "expo-device";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LocalNotificationsTab from "@/components/notifications/LocalNotificationsTab";
import NotificationLogsTab from "@/components/notifications/NotificationLogsTab";
import PushTokenTab from "@/components/notifications/PushTokenTab";
import RemotePushTab, {
  type RouteTargetOption,
} from "@/components/notifications/RemotePushTab";
import ThemeToggle from "@/components/ThemeToggle";
import { useNotifications } from "@/context/NotificationContext";
import { useTheme } from "@/context/ThemeContext";
import {
  cancelSpecificNotificationAsync,
  clearAllNotificationsAsync,
  getExpoProjectId,
  scheduleDailyReminderAsync,
  scheduleDelayedNotificationAsync,
  scheduleInstantNotificationAsync,
  sendRemotePushTestAsync,
} from "@/services/notificationService";
import { notificationStyles } from "@/styles/notificationStyles";
import type {
  AlarmNotificationPayload,
  NotificationTargetScreen,
  RemotePushSendResult,
} from "@/types/notification";

type NotificationTabId = "local" | "token" | "remote" | "logs";

const EXPO_PUSH_TOOL_URL = "https://expo.dev/notifications";

const ROUTE_TARGETS: RouteTargetOption[] = [
  {
    screen: "/alarm-detail",
    label: "Detail Alarm",
    description: "Membuka /alarm-detail lengkap dengan parameter alarm uji coba.",
  },
  {
    screen: "/notifications",
    label: "Pusat Notifikasi",
    description: "Mengarahkan langsung ke halaman /notifications.",
  },
  {
    screen: "/",
    label: "Beranda Alarm",
    description: "Kembali ke daftar utama alarm (/).",
  },
];

export default function NotificationsScreen() {
  const { theme } = useTheme();
  const {
    pushRegistration,
    isRegisteringPush,
    lastScheduledId,
    scheduledNotifications,
    notificationLogs,
    registerPushTokenAsync,
    refreshScheduledNotificationsAsync,
    setLastScheduledId,
    clearNotificationLogs,
  } = useNotifications();

  const [activeTab, setActiveTab] = useState<NotificationTabId>("local");
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  // State tab Lokal & Terjadwal
  const [isLocalBusy, setIsLocalBusy] = useState(false);
  const [dailyHour, setDailyHour] = useState("07");
  const [dailyMinute, setDailyMinute] = useState("00");

  // State tab Token Push
  const [tokenCopied, setTokenCopied] = useState(false);
  const tokenCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const payloadCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  // State tab Pengujian Push Jarak Jauh
  const [remoteToken, setRemoteToken] = useState(pushRegistration?.token ?? "");
  const [remoteTitle, setRemoteTitle] = useState("Pengingat Alarm Pagi!");
  const [remoteBody, setRemoteBody] = useState(
    "Waktunya bangun dan cek prakiraan cuaca hari ini."
  );
  const [remoteTargetScreen, setRemoteTargetScreen] =
    useState<NotificationTargetScreen>("/alarm-detail");
  const [isSendingRemote, setIsSendingRemote] = useState(false);
  const [remoteResult, setRemoteResult] =
    useState<RemotePushSendResult | null>(null);
  const [payloadCopied, setPayloadCopied] = useState(false);

  const projectId = getExpoProjectId();

  useEffect(() => {
    void refreshScheduledNotificationsAsync();
    return () => {
      if (tokenCopyTimerRef.current !== null) {
        clearTimeout(tokenCopyTimerRef.current);
      }
      if (payloadCopyTimerRef.current !== null) {
        clearTimeout(payloadCopyTimerRef.current);
      }
    };
  }, [refreshScheduledNotificationsAsync]);

  const remoteDataPayload = useMemo<AlarmNotificationPayload>(() => {
    if (remoteTargetScreen === "/alarm-detail") {
      return {
        screen: "/alarm-detail",
        id: "remote-771",
        label: "Alarm Uji Push Cloud",
        time: "07:00",
        schedule: "Daily",
        ringtone: "Default",
        snoozeEnabled: "true",
        snoozeInterval: "5",
        snoozeTimes: "3",
        source: "remote-push",
      };
    }

    return {
      screen: remoteTargetScreen,
      source: "remote-push",
    };
  }, [remoteTargetScreen]);

  const remotePreviewJson = useMemo(
    () =>
      JSON.stringify(
        {
          to: remoteToken.trim() || "ExponentPushToken[xxxxxxxxxxxx]",
          title: remoteTitle.trim() || "Notifikasi Push Jarak Jauh",
          body: remoteBody.trim() || "Uji kirim dari Expo Push API.",
          sound: "default",
          channelId: "default",
          data: remoteDataPayload,
        },
        null,
        2
      ),
    [remoteBody, remoteDataPayload, remoteTitle, remoteToken]
  );

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  // --- Aksi Tab 1: Lokal & Terjadwal ---
  const handleTriggerInstant = async () => {
    setIsLocalBusy(true);
    setFeedbackBanner(null);
    try {
      const id = await scheduleInstantNotificationAsync();
      setFeedbackBanner({
        tone: "success",
        text: `Notifikasi instan dikirim (ID: ${id.slice(0, 12)}...).`,
      });
      await refreshScheduledNotificationsAsync();
    } catch (error) {
      setFeedbackBanner({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Gagal mengirim notifikasi instan.",
      });
    } finally {
      setIsLocalBusy(false);
    }
  };

  const handleScheduleDelayed = async (seconds = 5) => {
    setIsLocalBusy(true);
    setFeedbackBanner(null);
    try {
      const id = await scheduleDelayedNotificationAsync(
        seconds,
        `Pengingat ${seconds} Detik`,
        "Ketuk notifikasi ini untuk menguji perutean langsung ke Detail Alarm.",
        {
          screen: "/alarm-detail",
          id: `delayed-${seconds}s`,
          label: `Pengingat ${seconds} Detik`,
          time: "07:00",
          schedule: "Tomorrow",
          ringtone: "Default",
          source: "local-delayed",
        }
      );
      setLastScheduledId(id);
      setFeedbackBanner({
        tone: "success",
        text: `Pengingat dijadwalkan dalam ${seconds} detik. ID disimpan: ${id.slice(0, 16)}...`,
      });
      await refreshScheduledNotificationsAsync();
    } catch (error) {
      setFeedbackBanner({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Gagal menjadwalkan pengingat tertunda.",
      });
    } finally {
      setIsLocalBusy(false);
    }
  };

  const handleScheduleDaily = async () => {
    const hourNum = Number.parseInt(dailyHour, 10);
    const minuteNum = Number.parseInt(dailyMinute, 10);

    if (
      Number.isNaN(hourNum) ||
      Number.isNaN(minuteNum) ||
      hourNum < 0 ||
      hourNum > 23 ||
      minuteNum < 0 ||
      minuteNum > 59
    ) {
      setFeedbackBanner({
        tone: "error",
        text: "Masukkan jam valid (00–23) dan menit valid (00–59).",
      });
      return;
    }

    const hh = String(hourNum).padStart(2, "0");
    const mm = String(minuteNum).padStart(2, "0");

    setIsLocalBusy(true);
    setFeedbackBanner(null);
    try {
      const id = await scheduleDailyReminderAsync(
        hourNum,
        minuteNum,
        `Alarm Harian ${hh}:${mm}`,
        "Pengingat harian berulang aktif. Ketuk untuk membuka detail alarm.",
        {
          screen: "/alarm-detail",
          id: `daily-${hh}${mm}`,
          label: "Alarm Harian Berulang",
          time: `${hh}:${mm}`,
          schedule: "Daily",
          ringtone: "Default",
          source: "local-daily",
        }
      );
      setLastScheduledId(id);
      setFeedbackBanner({
        tone: "success",
        text: `Alarm harian dijadwalkan pukul ${hh}:${mm} (ID: ${id.slice(0, 16)}...).`,
      });
      await refreshScheduledNotificationsAsync();
    } catch (error) {
      setFeedbackBanner({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Gagal menjadwalkan alarm harian.",
      });
    } finally {
      setIsLocalBusy(false);
    }
  };

  const handleCancelNotificationById = async (notificationId: string) => {
    setIsLocalBusy(true);
    setFeedbackBanner(null);
    try {
      await cancelSpecificNotificationAsync(notificationId);
      if (lastScheduledId === notificationId) {
        setLastScheduledId(null);
      }
      setFeedbackBanner({
        tone: "success",
        text: `Notifikasi terjadwal dibatalkan (${notificationId.slice(0, 16)}...).`,
      });
      await refreshScheduledNotificationsAsync();
    } catch (error) {
      setFeedbackBanner({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Gagal membatalkan notifikasi.",
      });
    } finally {
      setIsLocalBusy(false);
    }
  };

  const handleClearAllNotifications = () => {
    const confirmMessage =
      "Seluruh notifikasi terjadwal yang belum berbunyi dan notifikasi aktif di baki sistem akan dihapus. Lanjutkan?";

    const executeClear = () => {
      void (async () => {
        setIsLocalBusy(true);
        try {
          await clearAllNotificationsAsync();
          setLastScheduledId(null);
          setFeedbackBanner({
            tone: "success",
            text: "Semua notifikasi terjadwal dan baki notifikasi berhasil dibersihkan.",
          });
          await refreshScheduledNotificationsAsync();
        } catch (error) {
          setFeedbackBanner({
            tone: "error",
            text:
              error instanceof Error
                ? error.message
                : "Gagal membersihkan notifikasi.",
          });
        } finally {
          setIsLocalBusy(false);
        }
      })();
    };

    if (Platform.OS === "web") {
      if (
        typeof globalThis.confirm !== "function" ||
        globalThis.confirm(confirmMessage)
      ) {
        executeClear();
      }
      return;
    }

    Alert.alert("Bersihkan Semua Notifikasi", confirmMessage, [
      { text: "Batal", style: "cancel" },
      { text: "Bersihkan", style: "destructive", onPress: executeClear },
    ]);
  };

  // --- Aksi Tab 2: Token Push ---
  const handleRegisterPushToken = async () => {
    setFeedbackBanner(null);
    setTokenCopied(false);
    const result = await registerPushTokenAsync();
    if (result.token) {
      setRemoteToken(result.token);
      setFeedbackBanner({ tone: "success", text: result.statusMessage });
    } else if (result.errorMessage) {
      setFeedbackBanner({ tone: "error", text: result.errorMessage });
    }
  };

  const handleCopyToken = async () => {
    if (!pushRegistration?.token) return;
    await Clipboard.setStringAsync(pushRegistration.token);
    if (tokenCopyTimerRef.current !== null) {
      clearTimeout(tokenCopyTimerRef.current);
    }
    setTokenCopied(true);
    tokenCopyTimerRef.current = setTimeout(() => {
      tokenCopyTimerRef.current = null;
      setTokenCopied(false);
    }, 2000);
  };

  // --- Aksi Tab 3: Uji Remote Push ---
  const handleSendRemotePush = async () => {
    setIsSendingRemote(true);
    setRemoteResult(null);
    try {
      const result = await sendRemotePushTestAsync({
        to: remoteToken,
        title: remoteTitle,
        body: remoteBody,
        data: remoteDataPayload,
      });
      setRemoteResult(result);
    } finally {
      setIsSendingRemote(false);
    }
  };

  const handleCopyPayload = async () => {
    await Clipboard.setStringAsync(remotePreviewJson);
    if (payloadCopyTimerRef.current !== null) {
      clearTimeout(payloadCopyTimerRef.current);
    }
    setPayloadCopied(true);
    payloadCopyTimerRef.current = setTimeout(() => {
      payloadCopyTimerRef.current = null;
      setPayloadCopied(false);
    }, 2000);
  };

  const handleOpenExpoPushTool = async () => {
    try {
      await WebBrowser.openBrowserAsync(EXPO_PUSH_TOOL_URL);
    } catch {
      const errorText = `Gagal membuka browser. Silakan buka ${EXPO_PUSH_TOOL_URL} secara manual.`;
      if (Platform.OS === "web") {
        setFeedbackBanner({ tone: "error", text: errorText });
      } else {
        Alert.alert("Gagal Membuka Browser", errorText);
      }
    }
  };

  const tabs: {
    id: NotificationTabId;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    count?: number;
  }[] = [
    {
      id: "local",
      label: "Lokal",
      icon: "alarm-outline",
      count: scheduledNotifications.length || undefined,
    },
    { id: "token", label: "Token Push", icon: "key-outline" },
    { id: "remote", label: "Uji Remote", icon: "paper-plane-outline" },
    {
      id: "logs",
      label: "Log & Rute",
      icon: "git-branch-outline",
      count: notificationLogs.length || undefined,
    },
  ];

  const isPhysicalDeviceNow =
    pushRegistration?.isPhysicalDevice ??
    (Platform.OS !== "web" && Device.isDevice);

  return (
    <SafeAreaView
      style={[
        notificationStyles.safeArea,
        { backgroundColor: theme.headerBackground },
      ]}
    >
      {/* Header */}
      <View style={notificationStyles.header}>
        <View style={notificationStyles.headerLeft}>
          <Pressable
            onPress={handleGoBack}
            style={({ pressed }) => [
              notificationStyles.iconButton,
              { opacity: pressed ? 0.75 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke halaman sebelumnya"
            hitSlop={6}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </Pressable>
          <View style={notificationStyles.headerTitleGroup}>
            <Text style={notificationStyles.headerTitle}>Pusat Notifikasi</Text>
            <Text style={notificationStyles.headerSubtitle}>
              Lokal, Token Push, Uji Remote &amp; Perutean
            </Text>
          </View>
        </View>

        <ThemeToggle />
      </View>

      <KeyboardAvoidingView
        style={[
          notificationStyles.bodyContainer,
          { backgroundColor: theme.background },
        ]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* Navigasi tab 4 bagian */}
        <View style={notificationStyles.tabBarWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={notificationStyles.tabScrollContent}
          >
            {tabs.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => {
                    setActiveTab(tab.id);
                    setFeedbackBanner(null);
                  }}
                  style={({ pressed }) => [
                    notificationStyles.tabChip,
                    {
                      backgroundColor: isSelected
                        ? theme.selectedBackground
                        : theme.card,
                      borderColor: isSelected
                        ? theme.selectedBorder
                        : theme.border,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isSelected }}
                >
                  <Ionicons
                    name={tab.icon}
                    size={16}
                    color={isSelected ? theme.primary : theme.secondaryText}
                  />
                  <Text
                    style={[
                      notificationStyles.tabChipText,
                      {
                        color: isSelected ? theme.primary : theme.secondaryText,
                      },
                    ]}
                  >
                    {tab.label}
                  </Text>
                  {typeof tab.count === "number" ? (
                    <View
                      style={[
                        notificationStyles.tabBadge,
                        {
                          backgroundColor: isSelected
                            ? theme.primary
                            : theme.inputBackground,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          notificationStyles.tabBadgeText,
                          {
                            color: isSelected ? "#ffffff" : theme.secondaryText,
                          },
                        ]}
                      >
                        {tab.count}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView
          contentContainerStyle={notificationStyles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {feedbackBanner ? (
            <View
              style={[
                notificationStyles.statusBanner,
                {
                  backgroundColor:
                    feedbackBanner.tone === "success"
                      ? "rgba(16, 185, 129, 0.12)"
                      : "rgba(239, 68, 68, 0.12)",
                  borderColor:
                    feedbackBanner.tone === "success"
                      ? "rgba(16, 185, 129, 0.4)"
                      : "rgba(239, 68, 68, 0.4)",
                },
              ]}
            >
              <Ionicons
                name={
                  feedbackBanner.tone === "success"
                    ? "checkmark-circle"
                    : "alert-circle"
                }
                size={18}
                color={
                  feedbackBanner.tone === "success" ? "#10b981" : "#ef4444"
                }
              />
              <Text
                style={[
                  notificationStyles.statusBannerText,
                  {
                    color:
                      feedbackBanner.tone === "success" ? "#10b981" : "#ef4444",
                  },
                ]}
              >
                {feedbackBanner.text}
              </Text>
            </View>
          ) : null}

          {activeTab === "local" ? (
            <LocalNotificationsTab
              isLocalBusy={isLocalBusy}
              dailyHour={dailyHour}
              dailyMinute={dailyMinute}
              setDailyHour={setDailyHour}
              setDailyMinute={setDailyMinute}
              lastScheduledId={lastScheduledId}
              scheduledNotifications={scheduledNotifications}
              onTriggerInstant={() => void handleTriggerInstant()}
              onScheduleDelayed={(sec) => void handleScheduleDelayed(sec)}
              onScheduleDaily={() => void handleScheduleDaily()}
              onRefreshScheduled={() =>
                void refreshScheduledNotificationsAsync()
              }
              onCancelById={(id) => void handleCancelNotificationById(id)}
              onClearAll={handleClearAllNotifications}
            />
          ) : null}

          {activeTab === "token" ? (
            <PushTokenTab
              pushRegistration={pushRegistration}
              isRegisteringPush={isRegisteringPush}
              isPhysicalDeviceNow={isPhysicalDeviceNow}
              projectId={projectId}
              tokenCopied={tokenCopied}
              onRegisterPushToken={() => void handleRegisterPushToken()}
              onCopyToken={() => void handleCopyToken()}
              onOpenRemoteTab={() => setActiveTab("remote")}
            />
          ) : null}

          {activeTab === "remote" ? (
            <RemotePushTab
              pushToken={pushRegistration?.token ?? null}
              remoteToken={remoteToken}
              setRemoteToken={setRemoteToken}
              remoteTitle={remoteTitle}
              setRemoteTitle={setRemoteTitle}
              remoteBody={remoteBody}
              setRemoteBody={setRemoteBody}
              remoteTargetScreen={remoteTargetScreen}
              setRemoteTargetScreen={setRemoteTargetScreen}
              routeTargets={ROUTE_TARGETS}
              isSendingRemote={isSendingRemote}
              remoteResult={remoteResult}
              remotePreviewJson={remotePreviewJson}
              payloadCopied={payloadCopied}
              onSendRemotePush={() => void handleSendRemotePush()}
              onCopyPayload={() => void handleCopyPayload()}
              onOpenExpoPushTool={() => void handleOpenExpoPushTool()}
            />
          ) : null}

          {activeTab === "logs" ? (
            <NotificationLogsTab
              isLocalBusy={isLocalBusy}
              notificationLogs={notificationLogs}
              onScheduleDeepLinkTest={() => void handleScheduleDelayed(3)}
              onClearLogs={clearNotificationLogs}
            />
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
