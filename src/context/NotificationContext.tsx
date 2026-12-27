// Context global untuk status registrasi push, antrean terjadwal, pendengar siklus hidup, dan perutean muatan notifikasi

import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Platform } from "react-native";
import { useAuth } from "@/context/AuthContext";
import {
  listScheduledNotificationsAsync,
  registerForPushNotificationsAsync,
  resolveNotificationTarget,
} from "@/services/notificationService";
import { getAutoOpenOnForegroundAlarmAsync } from "@/services/preferencesService";
import type {
  NotificationLifecycleState,
  NotificationLogEntry,
  PushRegistrationResult,
  ScheduledNotificationSummary,
} from "@/types/notification";

interface PendingRouteRequest {
  data: unknown;
  title: string;
  body: string;
  autoTrigger?: boolean;
  triggerNonce?: string;
}

interface NotificationContextValue {
  pushRegistration: PushRegistrationResult | null;
  isRegisteringPush: boolean;
  lastScheduledId: string | null;
  scheduledNotifications: ScheduledNotificationSummary[];
  notificationLogs: NotificationLogEntry[];
  lastNotificationPayload: NotificationLogEntry | null;
  registerPushTokenAsync: () => Promise<PushRegistrationResult>;
  refreshScheduledNotificationsAsync: () => Promise<void>;
  setLastScheduledId: (id: string | null) => void;
  clearNotificationLogs: () => void;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(
  undefined
);

const MAX_LOG_ENTRIES = 20;

// Membentuk stempel waktu ringkas HH:mm:ss untuk log siklus hidup notifikasi
function formatCurrentTimestamp(): string {
  const now = new Date();
  return [
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
    String(now.getSeconds()).padStart(2, "0"),
  ].join(":");
}

// Menavigasi pengguna ke layar tujuan secara type-safe sesuai payload notifikasi
function navigateToNotificationTarget(request: PendingRouteRequest): void {
  const resolved = resolveNotificationTarget(request.data);

  if (resolved.screen === "/alarm-detail" && resolved.alarmParams) {
    router.push({
      pathname: "/alarm-detail",
      params: {
        ...resolved.alarmParams,
        fromNotification: "true",
        notificationTitle: request.title,
        notificationBody: request.body,
        autoTrigger: request.autoTrigger ? "true" : "false",
        triggerNonce: request.triggerNonce ?? "",
      },
    });
    return;
  }

  if (resolved.screen === "/notifications") {
    router.push("/notifications");
    return;
  }

  router.replace("/");
}

// Provider global yang mengelola listener Foreground, Background Tap, dan Cold-Start
export function NotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { session, isInitializing } = useAuth();

  const [pushRegistration, setPushRegistration] =
    useState<PushRegistrationResult | null>(null);
  const [isRegisteringPush, setIsRegisteringPush] = useState(false);
  const [lastScheduledId, setLastScheduledId] = useState<string | null>(null);
  const [scheduledNotifications, setScheduledNotifications] = useState<
    ScheduledNotificationSummary[]
  >([]);
  const [notificationLogs, setNotificationLogs] = useState<
    NotificationLogEntry[]
  >([]);

  // Ref untuk mencegah pemrosesan ganda pada response cold-start dan menyimpan rute yang tertunda sebelum login siap
  const handledResponseIdsRef = useRef<Set<string>>(new Set());
  const pendingRouteRef = useRef<PendingRouteRequest | null>(null);
  const authReadyRef = useRef<{ ready: boolean; authenticated: boolean }>({
    ready: !isInitializing,
    authenticated: Boolean(session),
  });

  useEffect(() => {
    authReadyRef.current = {
      ready: !isInitializing,
      authenticated: Boolean(session),
    };
  }, [isInitializing, session]);

  const appendLog = useCallback(
    (
      lifecycle: NotificationLifecycleState,
      notification: Notifications.Notification
    ) => {
      const content = notification.request.content;
      const rawData =
        content.data && typeof content.data === "object"
          ? (content.data as Record<string, unknown>)
          : {};
      const resolved = resolveNotificationTarget(rawData);

      const entry: NotificationLogEntry = {
        id: `${notification.request.identifier}-${Date.now()}-${lifecycle}`,
        lifecycle,
        title: content.title ?? "(Tanpa judul)",
        body: content.body ?? "",
        targetScreen: resolved.screen,
        data: rawData,
        receivedAt: formatCurrentTimestamp(),
      };

      setNotificationLogs((prev) => [entry, ...prev].slice(0, MAX_LOG_ENTRIES));
    },
    []
  );

  const refreshScheduledNotificationsAsync = useCallback(async () => {
    if (Platform.OS === "web") {
      setScheduledNotifications([]);
      return;
    }

    try {
      const list = await listScheduledNotificationsAsync();
      setScheduledNotifications(list);
    } catch {
      // Abaikan kegagalan pembacaan antrean terjadwal agar tidak mengganggu UI
    }
  }, []);

  const registerPushTokenAsync = useCallback(async () => {
    setIsRegisteringPush(true);
    try {
      const result = await registerForPushNotificationsAsync();
      setPushRegistration(result);
      return result;
    } finally {
      setIsRegisteringPush(false);
    }
  }, []);

  const clearNotificationLogs = useCallback(() => {
    setNotificationLogs([]);
  }, []);

  // Memproses ketukan notifikasi atau menyimpannya hingga sesi autentikasi siap
  const handleNotificationResponse = useCallback(
    (
      response: Notifications.NotificationResponse,
      lifecycle: "background-tap" | "cold-start"
    ) => {
      const responseKey = `${response.notification.request.identifier}:${response.actionIdentifier}`;
      if (lifecycle === "cold-start" && handledResponseIdsRef.current.has(responseKey)) {
        return;
      }
      handledResponseIdsRef.current.add(responseKey);

      appendLog(lifecycle, response.notification);

      const content = response.notification.request.content;
      const routeRequest: PendingRouteRequest = {
        data: content.data,
        title: content.title ?? "Notifikasi",
        body: content.body ?? "",
        autoTrigger: true,
        triggerNonce: response.notification.request.identifier,
      };

      if (authReadyRef.current.ready && authReadyRef.current.authenticated) {
        navigateToNotificationTarget(routeRequest);
      } else {
        pendingRouteRef.current = routeRequest;
      }

      // Bersihkan response terakhir agar tidak terpicu ulang pada reload berikutnya
      if (lifecycle === "cold-start") {
        Notifications.clearLastNotificationResponse();
      }
    },
    [appendLog]
  );

  // Eksekusi navigasi tertunda segera setelah verifikasi sesi selesai dan pengguna terautentikasi
  useEffect(() => {
    if (isInitializing || !session || !pendingRouteRef.current) {
      return;
    }

    const request = pendingRouteRef.current;
    pendingRouteRef.current = null;

    const timer = setTimeout(() => {
      navigateToNotificationTarget(request);
    }, 150);

    return () => {
      clearTimeout(timer);
    };
  }, [isInitializing, session]);

  // Registrasi ketiga lifecycle listener notifikasi dan pembersihan subscription dengan .remove()
  useEffect(() => {
    if (Platform.OS === "web") {
      return;
    }

    let isMounted = true;
    Promise.resolve()
      .then(() => listScheduledNotificationsAsync())
      .then((list) => {
        if (isMounted) {
          setScheduledNotifications(list);
        }
      })
      .catch(() => {
        // Abaikan kegagalan awal saat membaca antrean terjadwal
      });

    // 1. Cold-Start: periksa apakah aplikasi dibuka lewat ketukan notifikasi saat mati
    const initialResponse = Notifications.getLastNotificationResponse();
    if (initialResponse) {
      handleNotificationResponse(initialResponse, "cold-start");
    }

    // 2. Foreground: terpicu ketika notifikasi tiba saat aplikasi aktif di layar
    const receivedSubscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        appendLog("foreground", notification);
        void refreshScheduledNotificationsAsync();

        const resolved = resolveNotificationTarget(
          notification.request.content.data
        );
        if (
          resolved.screen === "/alarm-detail" &&
          authReadyRef.current.ready &&
          authReadyRef.current.authenticated
        ) {
          void getAutoOpenOnForegroundAlarmAsync().then((enabled) => {
            if (!enabled) return;
            navigateToNotificationTarget({
              data: notification.request.content.data,
              title: notification.request.content.title ?? "Alarm",
              body: notification.request.content.body ?? "",
              autoTrigger: true,
              triggerNonce: notification.request.identifier,
            });
          });
        }
      }
    );

    // 3. Background / Tap: terpicu ketika pengguna mengetuk banner di baki notifikasi
    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        handleNotificationResponse(response, "background-tap");
      });

    // Bersihkan langganan pendengar agar tidak terjadi kebocoran memori
    return () => {
      isMounted = false;
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [appendLog, handleNotificationResponse, refreshScheduledNotificationsAsync]);

  const lastNotificationPayload = notificationLogs[0] ?? null;

  const value = useMemo<NotificationContextValue>(
    () => ({
      pushRegistration,
      isRegisteringPush,
      lastScheduledId,
      scheduledNotifications,
      notificationLogs,
      lastNotificationPayload,
      registerPushTokenAsync,
      refreshScheduledNotificationsAsync,
      setLastScheduledId,
      clearNotificationLogs,
    }),
    [
      pushRegistration,
      isRegisteringPush,
      lastScheduledId,
      scheduledNotifications,
      notificationLogs,
      lastNotificationPayload,
      registerPushTokenAsync,
      refreshScheduledNotificationsAsync,
      clearNotificationLogs,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

// Hook untuk mengakses state dan aksi notifikasi dari halaman maupun komponen mana pun
export function useNotifications(): NotificationContextValue {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotifications must be used within a NotificationProvider"
    );
  }
  return context;
}
