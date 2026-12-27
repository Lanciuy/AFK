// Layanan inti notifikasi lokal, terjadwal, token push jarak jauh, dan perutean muatan (Modul 6)

import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import type { AlarmItem } from "@/types/alarm";
import type {
  AlarmNotificationPayload,
  NotificationTargetScreen,
  PushRegistrationResult,
  RemotePushSendResult,
  ScheduledNotificationSummary,
} from "@/types/notification";
import {
  computeNextAlarmDate,
  parseCustomScheduleDays,
} from "@/utils/timeUtils";

export const DEFAULT_CHANNEL_ID = "default";
export const ALARM_CHANNEL_ID = "alarm-alerts";
const ALARM_NOTIFICATION_MAP_KEY = "afk_alarm_notification_map";
const EXPO_PUSH_ENDPOINT = "https://exp.host/--/api/v2/push/send";

const WEEKDAY_NAMES_ID: Record<number, string> = {
  1: "Minggu",
  2: "Senin",
  3: "Selasa",
  4: "Rabu",
  5: "Kamis",
  6: "Jumat",
  7: "Sabtu",
};

// Cache in-memory sebagai cadangan bila SecureStore tidak tersedia (misalnya di Web)
let inMemoryAlarmMap: Record<string, string[]> = {};

// Konfigurasi perilaku notifikasi saat aplikasi sedang terbuka di layar (foreground)
export function configureForegroundNotificationHandler(): void {
  if (Platform.OS === "web") {
    return;
  }

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

// Aktifkan handler foreground segera saat modul layanan diimpor
configureForegroundNotificationHandler();

// Mengambil EAS projectId secara aman dari konfigurasi Expo
export function getExpoProjectId(): string | null {
  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId ??
    null;

  return typeof projectId === "string" && projectId.trim().length > 0
    ? projectId.trim()
    : null;
}

// Validasi perangkat keras fisik dan penyiapan saluran notifikasi Android 8.0+
export async function setupDeviceAndChannelAsync(): Promise<{
  isPhysicalDevice: boolean;
  channelConfigured: boolean;
  message: string;
}> {
  if (Platform.OS === "web") {
    return {
      isPhysicalDevice: false,
      channelConfigured: false,
      message: "Notifikasi push perangkat tidak didukung pada platform Web.",
    };
  }

  let channelConfigured = Platform.OS !== "android";

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL_ID, {
      name: "Notifikasi Alarm & Pengingat",
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#e53e3e",
      sound: "default",
    });

    await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, {
      name: "Peringatan Alarm Prioritas",
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 300, 200, 300],
      lightColor: "#e53e3e",
      sound: "default",
    });

    channelConfigured = true;
  }

  const isPhysicalDevice = Device.isDevice;

  return {
    isPhysicalDevice,
    channelConfigured,
    message: isPhysicalDevice
      ? "Perangkat fisik terdeteksi dan saluran notifikasi siap."
      : "Emulator/Simulator terdeteksi. Notifikasi lokal dapat diuji, tetapi token push jarak jauh memerlukan perangkat fisik.",
  };
}

// Memeriksa lalu meminta izin notifikasi dari sistem operasi
export async function ensureNotificationPermissionAsync(): Promise<string> {
  if (Platform.OS === "web") {
    return "denied";
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === "granted") {
    return existingStatus;
  }

  const { status: requestedStatus } =
    await Notifications.requestPermissionsAsync();
  return requestedStatus;
}

// Menjalankan seluruh langkah registrasi push token: cek perangkat, saluran Android, izin OS, dan fetch token
export async function registerForPushNotificationsAsync(): Promise<PushRegistrationResult> {
  const projectId = getExpoProjectId();

  if (Platform.OS === "web") {
    return {
      token: null,
      isPhysicalDevice: false,
      permissionStatus: "denied",
      channelConfigured: false,
      projectId,
      statusMessage: "Registrasi token push hanya berjalan di perangkat mobile.",
      errorMessage:
        "Platform Web tidak mendukung ExponentPushToken. Jalankan aplikasi di perangkat Android/iOS fisik.",
    };
  }

  const deviceSetup = await setupDeviceAndChannelAsync();
  const permissionStatus = await ensureNotificationPermissionAsync();

  if (!deviceSetup.isPhysicalDevice) {
    return {
      token: null,
      isPhysicalDevice: false,
      permissionStatus,
      channelConfigured: deviceSetup.channelConfigured,
      projectId,
      statusMessage: "Berjalan di Emulator/Simulator.",
      errorMessage:
        "Emulator tidak memiliki token perangkat keras unik untuk push jarak jauh. Gunakan perangkat fisik.",
    };
  }

  if (permissionStatus !== "granted") {
    return {
      token: null,
      isPhysicalDevice: true,
      permissionStatus,
      channelConfigured: deviceSetup.channelConfigured,
      projectId,
      statusMessage: "Izin notifikasi belum diberikan.",
      errorMessage:
        "Izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan perangkat agar dapat menerima push.",
    };
  }

  try {
    const pushTokenResponse = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    const token = pushTokenResponse.data;

    return {
      token,
      isPhysicalDevice: true,
      permissionStatus,
      channelConfigured: deviceSetup.channelConfigured,
      projectId,
      statusMessage: "Token push berhasil diperoleh dari Layanan Push Expo.",
      errorMessage: null,
    };
  } catch (error) {
    const rawMessage =
      error instanceof Error ? error.message : String(error ?? "Unknown error");
    const lowerMessage = rawMessage.toLowerCase();

    const isExpoGoOrFcmIssue =
      lowerMessage.includes("expo go") ||
      lowerMessage.includes("firebase") ||
      lowerMessage.includes("fcm") ||
      lowerMessage.includes("default firebaseapp") ||
      lowerMessage.includes("removed from expo go");

    const friendlyError = isExpoGoOrFcmIssue
      ? "Push jarak jauh Android di Expo SDK terbaru memerlukan Development Build dengan kredensial Firebase (FCM v1). Notifikasi lokal & terjadwal tetap berfungsi penuh di Expo Go."
      : `Gagal memperoleh token push: ${rawMessage}`;

    return {
      token: null,
      isPhysicalDevice: true,
      permissionStatus,
      channelConfigured: deviceSetup.channelConfigured,
      projectId,
      statusMessage: "Gagal mendaftarkan token push jarak jauh.",
      errorMessage: friendlyError,
    };
  }
}

// Memastikan izin & saluran siap sebelum menjadwalkan notifikasi lokal
async function prepareLocalNotificationAsync(): Promise<void> {
  if (Platform.OS === "web") {
    throw new Error(
      "Notifikasi lokal tidak didukung di Web. Jalankan aplikasi di Android atau iOS."
    );
  }

  await setupDeviceAndChannelAsync();
  const permissionStatus = await ensureNotificationPermissionAsync();
  if (permissionStatus !== "granted") {
    throw new Error(
      "Izin notifikasi ditolak. Izinkan notifikasi agar pengingat dapat ditampilkan."
    );
  }
}

// Memicu notifikasi lokal secara instan (trigger: null)
export async function scheduleInstantNotificationAsync(
  payload?: AlarmNotificationPayload
): Promise<string> {
  await prepareLocalNotificationAsync();

  return Notifications.scheduleNotificationAsync({
    content: {
      title: payload?.label
        ? `Pengingat: ${payload.label}`
        : "Notifikasi Instan Aktif",
      body: "Notifikasi lokal langsung muncul di foreground berkat setNotificationHandler.",
      sound: "default",
      data: {
        screen: "/alarm-detail",
        id: "instant-demo",
        label: "Bangun Pagi (Instan)",
        time: "07:00",
        schedule: "Daily",
        ringtone: "Default",
        source: "local-instant",
        ...payload,
      },
    },
    trigger: null,
  });
}

// Menjadwalkan notifikasi lokal tertunda berbasis interval detik (TIME_INTERVAL)
export async function scheduleDelayedNotificationAsync(
  seconds: number,
  title: string,
  body: string,
  payload?: AlarmNotificationPayload,
  channelId: string = DEFAULT_CHANNEL_ID
): Promise<string> {
  await prepareLocalNotificationAsync();

  const safeSeconds = Number.isFinite(seconds)
    ? Math.max(1, Math.floor(seconds))
    : 5;

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: "default",
      data: {
        screen: "/alarm-detail",
        id: "delayed-demo",
        label: "Pengingat Tertunda",
        time: "07:00",
        schedule: "Tomorrow",
        ringtone: "Default",
        source: "local-delayed",
        ...payload,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: safeSeconds,
      repeats: false,
      channelId: Platform.OS === "android" ? channelId : undefined,
    },
  });
}

// Menjadwalkan pengingat harian berulang pada jam dan menit tertentu (DAILY)
export async function scheduleDailyReminderAsync(
  hour: number,
  minute: number,
  title: string,
  body: string,
  payload?: AlarmNotificationPayload
): Promise<string> {
  await prepareLocalNotificationAsync();

  const safeHour = Number.isFinite(hour)
    ? Math.min(23, Math.max(0, Math.floor(hour)))
    : 7;
  const safeMinute = Number.isFinite(minute)
    ? Math.min(59, Math.max(0, Math.floor(minute)))
    : 0;

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: "default",
      data: {
        screen: "/alarm-detail",
        id: "daily-demo",
        label: "Alarm Harian",
        time: `${String(safeHour).padStart(2, "0")}:${String(safeMinute).padStart(2, "0")}`,
        schedule: "Daily",
        ringtone: "Default",
        source: "local-daily",
        ...payload,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: safeHour,
      minute: safeMinute,
      channelId: Platform.OS === "android" ? ALARM_CHANNEL_ID : undefined,
      delivery: Platform.OS === "android" ? "alarmClock" : undefined,
    },
  });
}

// Menjadwalkan pengingat mingguan pada hari (1=Minggu .. 7=Sabtu), jam, dan menit tertentu (WEEKLY)
export async function scheduleWeeklyReminderAsync(
  weekday: number,
  hour: number,
  minute: number,
  title: string,
  body: string,
  payload?: AlarmNotificationPayload
): Promise<string> {
  await prepareLocalNotificationAsync();

  const safeWeekday = Number.isFinite(weekday)
    ? Math.min(7, Math.max(1, Math.floor(weekday)))
    : 2;
  const safeHour = Number.isFinite(hour)
    ? Math.min(23, Math.max(0, Math.floor(hour)))
    : 7;
  const safeMinute = Number.isFinite(minute)
    ? Math.min(59, Math.max(0, Math.floor(minute)))
    : 0;

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: "default",
      data: {
        screen: "/alarm-detail",
        id: `weekly-${safeWeekday}`,
        label: "Alarm Mingguan",
        time: `${String(safeHour).padStart(2, "0")}:${String(safeMinute).padStart(2, "0")}`,
        schedule: WEEKDAY_NAMES_ID[safeWeekday] ?? "Weekly",
        ringtone: "Default",
        source: "local-daily",
        ...payload,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: safeWeekday,
      hour: safeHour,
      minute: safeMinute,
      channelId: Platform.OS === "android" ? ALARM_CHANNEL_ID : undefined,
      delivery: Platform.OS === "android" ? "alarmClock" : undefined,
    },
  });
}

// Menjadwalkan pengingat sekali jalan pada tanggal dan waktu spesifik (DATE)
export async function scheduleDateReminderAsync(
  date: Date,
  title: string,
  body: string,
  payload?: AlarmNotificationPayload
): Promise<string> {
  await prepareLocalNotificationAsync();

  const safeDate =
    date.getTime() > Date.now() + 1000
      ? date
      : new Date(Date.now() + 60 * 1000);

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: "default",
      data: {
        screen: "/alarm-detail",
        id: "date-reminder",
        label: "Pengingat Sekali",
        time: `${String(safeDate.getHours()).padStart(2, "0")}:${String(safeDate.getMinutes()).padStart(2, "0")}`,
        schedule: "Tomorrow",
        ringtone: "Default",
        source: "alarm-sync",
        ...payload,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: safeDate,
      channelId: Platform.OS === "android" ? ALARM_CHANNEL_ID : undefined,
      delivery: Platform.OS === "android" ? "alarmClock" : undefined,
    },
  });
}

// Menjadwalkan notifikasi tunda (snooze) sesuai interval menit yang dipilih pengguna
export async function scheduleSnoozeNotificationAsync(
  params: {
    id: string;
    label: string;
    time: string;
    schedule: string;
    ringtone: string;
    snoozeInterval: number;
    snoozeTimes: number;
  },
  intervalMinutes: number
): Promise<string> {
  const safeMinutes = Number.isFinite(intervalMinutes)
    ? Math.max(1, Math.floor(intervalMinutes))
    : 5;
  const seconds = safeMinutes * 60;

  return scheduleDelayedNotificationAsync(
    seconds,
    `Snooze: ${params.label}`,
    `Pengingat tunda ${safeMinutes} menit (alarm ${params.time}). Ketuk untuk membuka detail alarm.`,
    {
      screen: "/alarm-detail",
      id: params.id,
      label: params.label,
      time: params.time,
      schedule: params.schedule,
      ringtone: params.ringtone,
      snoozeEnabled: "true",
      snoozeInterval: String(params.snoozeInterval),
      snoozeTimes: String(params.snoozeTimes),
      source: "local-delayed",
    },
    ALARM_CHANNEL_ID
  );
}

// Membatalkan satu notifikasi terjadwal berdasarkan notificationId
export async function cancelSpecificNotificationAsync(
  notificationId: string
): Promise<void> {
  if (Platform.OS === "web" || !notificationId) {
    return;
  }

  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

// Membatalkan seluruh notifikasi terjadwal dan membersihkan baki notifikasi aktif
export async function clearAllNotificationsAsync(): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }

  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
  await saveAlarmNotificationMapAsync({});
}

// Mengubah objek trigger native menjadi ringkasan teks Bahasa Indonesia yang ringkas
function formatTriggerSummary(
  trigger: Notifications.NotificationTrigger | null | undefined
): string {
  if (!trigger || typeof trigger !== "object" || !("type" in trigger)) {
    return "Instan";
  }

  if (trigger.type === "daily") {
    const h = String(trigger.hour).padStart(2, "0");
    const m = String(trigger.minute).padStart(2, "0");
    return `Harian pukul ${h}:${m}`;
  }

  if (trigger.type === "weekly") {
    const h = String(trigger.hour).padStart(2, "0");
    const m = String(trigger.minute).padStart(2, "0");
    const dayName = WEEKDAY_NAMES_ID[trigger.weekday] ?? `Hari ${trigger.weekday}`;
    return `Setiap ${dayName} pukul ${h}:${m}`;
  }

  if (trigger.type === "timeInterval") {
    return trigger.repeats
      ? `Setiap ${trigger.seconds} detik`
      : `Sekali dalam ${trigger.seconds} detik`;
  }

  if (trigger.type === "calendar") {
    const calendarComponents =
      "dateComponents" in trigger &&
      trigger.dateComponents &&
      typeof trigger.dateComponents === "object"
        ? (trigger.dateComponents as {
            weekday?: number;
            hour?: number;
            minute?: number;
          })
        : null;
    const hourValue = calendarComponents
      ? calendarComponents.hour
      : "hour" in trigger
        ? trigger.hour
        : undefined;
    const minuteValue = calendarComponents
      ? calendarComponents.minute
      : "minute" in trigger
        ? trigger.minute
        : undefined;
    const weekdayValue = calendarComponents
      ? calendarComponents.weekday
      : "weekday" in trigger
        ? trigger.weekday
        : undefined;
    const h =
      typeof hourValue === "number" ? String(hourValue).padStart(2, "0") : "--";
    const m =
      typeof minuteValue === "number"
        ? String(minuteValue).padStart(2, "0")
        : "--";
    if (typeof weekdayValue === "number" && WEEKDAY_NAMES_ID[weekdayValue]) {
      return `Setiap ${WEEKDAY_NAMES_ID[weekdayValue]} pukul ${h}:${m}`;
    }
    return trigger.repeats ? `Harian pukul ${h}:${m}` : `Jadwal ${h}:${m}`;
  }

  if (trigger.type === "date") {
    const dateValue =
      trigger.date instanceof Date
        ? trigger.date
        : new Date(trigger.date as number);
    if (Number.isNaN(dateValue.getTime())) {
      return "Jadwal tanggal";
    }
    return `Pada ${dateValue.toLocaleString("id-ID")}`;
  }

  return `Tipe: ${String(trigger.type)}`;
}

// Mengambil daftar seluruh notifikasi terjadwal yang masih aktif di sistem
export async function listScheduledNotificationsAsync(): Promise<
  ScheduledNotificationSummary[]
> {
  if (Platform.OS === "web") {
    return [];
  }

  const requests = await Notifications.getAllScheduledNotificationsAsync();
  return requests.map((req) => ({
    identifier: req.identifier,
    title: req.content.title ?? "(Tanpa judul)",
    body: req.content.body ?? "",
    triggerSummary: formatTriggerSummary(req.trigger),
    data: (req.content.data ?? {}) as Record<string, unknown>,
  }));
}

// Menormalisasi peta alarmId -> string[] agar format lama (string tunggal) tetap terdukung
function normalizeAlarmMap(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }

  const normalized: Record<string, string[]> = {};
  for (const [alarmId, value] of Object.entries(
    raw as Record<string, unknown>
  )) {
    if (typeof value === "string" && value.trim().length > 0) {
      normalized[alarmId] = [value];
    } else if (Array.isArray(value)) {
      const validIds = value.filter(
        (v): v is string => typeof v === "string" && v.trim().length > 0
      );
      if (validIds.length > 0) {
        normalized[alarmId] = validIds;
      }
    }
  }
  return normalized;
}

// Membaca peta alarmId -> notificationId[] dari SecureStore dengan fallback memori
async function loadAlarmNotificationMapAsync(): Promise<
  Record<string, string[]>
> {
  if (Platform.OS === "web") {
    return { ...inMemoryAlarmMap };
  }

  try {
    const raw = await SecureStore.getItemAsync(ALARM_NOTIFICATION_MAP_KEY);
    if (!raw) {
      return { ...inMemoryAlarmMap };
    }
    const parsed = JSON.parse(raw) as unknown;
    inMemoryAlarmMap = normalizeAlarmMap(parsed);
    return { ...inMemoryAlarmMap };
  } catch {
    // Gunakan cache in-memory bila pembacaan SecureStore gagal
  }

  return { ...inMemoryAlarmMap };
}

// Menyimpan peta alarmId -> notificationId[] ke SecureStore
async function saveAlarmNotificationMapAsync(
  map: Record<string, string[]>
): Promise<void> {
  inMemoryAlarmMap = { ...map };

  if (Platform.OS === "web") {
    return;
  }

  try {
    await SecureStore.setItemAsync(
      ALARM_NOTIFICATION_MAP_KEY,
      JSON.stringify(map)
    );
  } catch {
    // Abaikan kegagalan persistensi agar operasi CRUD alarm utama tidak terblokir
  }
}

// Menjadwalkan trigger notifikasi OS untuk satu alarm tanpa menyentuh SecureStore
async function scheduleTriggersForAlarmAsync(
  alarm: AlarmItem
): Promise<string[]> {
  const [hourStr = "07", minuteStr = "00"] = alarm.time.split(":");
  const hour = Number.parseInt(hourStr, 10);
  const minute = Number.parseInt(minuteStr, 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return [];
  }

  const title = `Alarm ${alarm.time} • ${alarm.label}`;
  const body = `Jadwal ${alarm.schedule} • Nada dering ${alarm.ringtone}. Ketuk untuk membuka detail alarm.`;
  const payload: AlarmNotificationPayload = {
    screen: "/alarm-detail",
    id: alarm.id,
    label: alarm.label,
    time: alarm.time,
    schedule: alarm.schedule,
    ringtone: alarm.ringtone,
    snoozeEnabled: String(alarm.snoozeEnabled),
    snoozeInterval: String(alarm.snoozeInterval),
    snoozeTimes: String(alarm.snoozeTimes),
    source: "alarm-sync",
  };

  const normalizedSchedule = alarm.schedule.trim().toLowerCase();

  if (normalizedSchedule === "weekdays") {
    // Senin (2) hingga Jumat (6) pada penomoran Expo (1=Minggu, 7=Sabtu)
    const weekdayNumbers = [2, 3, 4, 5, 6];
    return Promise.all(
      weekdayNumbers.map((weekday) =>
        scheduleWeeklyReminderAsync(weekday, hour, minute, title, body, payload)
      )
    );
  }

  if (
    normalizedSchedule === "saturdays" ||
    normalizedSchedule === "saturday"
  ) {
    const id = await scheduleWeeklyReminderAsync(
      7,
      hour,
      minute,
      title,
      body,
      payload
    );
    return [id];
  }

  if (normalizedSchedule === "tomorrow") {
    const targetDate = computeNextAlarmDate(alarm.time, "Tomorrow");
    const id = await scheduleDateReminderAsync(
      targetDate,
      title,
      body,
      payload
    );
    return [id];
  }

  const customDays = parseCustomScheduleDays(alarm.schedule);
  if (customDays.length > 0) {
    return Promise.all(
      customDays.map((jsDay) =>
        scheduleWeeklyReminderAsync(
          jsDay + 1,
          hour,
          minute,
          title,
          body,
          payload
        )
      )
    );
  }

  const id = await scheduleDailyReminderAsync(
    hour,
    minute,
    title,
    body,
    payload
  );
  return [id];
}

// Menyinkronkan jadwal notifikasi lokal sesuai tipe jadwal (Daily, Weekdays, Saturdays, Tomorrow, atau hari kustom)
export async function syncAlarmNotificationAsync(
  alarm: AlarmItem
): Promise<string[]> {
  if (Platform.OS === "web") {
    return [];
  }

  try {
    const map = await loadAlarmNotificationMapAsync();
    const existingIds = map[alarm.id] ?? [];
    if (existingIds.length > 0) {
      await Promise.all(
        existingIds.map((nid) => cancelSpecificNotificationAsync(nid))
      );
      delete map[alarm.id];
    }

    if (!alarm.isActive) {
      await saveAlarmNotificationMapAsync(map);
      return [];
    }

    const permission = await Notifications.getPermissionsAsync();
    let status = permission.status;
    if (status === "undetermined") {
      const requested = await Notifications.requestPermissionsAsync();
      status = requested.status;
    }

    if (status !== "granted") {
      await saveAlarmNotificationMapAsync(map);
      return [];
    }

    const createdIds = await scheduleTriggersForAlarmAsync(alarm);
    if (createdIds.length > 0) {
      map[alarm.id] = createdIds;
    }
    await saveAlarmNotificationMapAsync(map);
    return createdIds;
  } catch {
    return [];
  }
}

// Membatalkan seluruh notifikasi lokal yang terkait dengan satu ID alarm
export async function cancelAlarmNotificationAsync(
  alarmId: string
): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }

  try {
    const map = await loadAlarmNotificationMapAsync();
    const existingIds = map[alarmId] ?? [];
    if (existingIds.length > 0) {
      await Promise.all(
        existingIds.map((nid) => cancelSpecificNotificationAsync(nid))
      );
      delete map[alarmId];
      await saveAlarmNotificationMapAsync(map);
    }
  } catch {
    // Abaikan error pembatalan agar penghapusan alarm tetap berjalan mulus
  }
}

// Membatalkan seluruh notifikasi yang tersinkron dengan alarm (dipakai saat pengguna keluar akun)
export async function cancelAllAlarmSyncedNotificationsAsync(): Promise<void> {
  if (Platform.OS === "web") {
    inMemoryAlarmMap = {};
    return;
  }

  try {
    const map = await loadAlarmNotificationMapAsync();
    const allIds = Object.values(map).flat();
    if (allIds.length > 0) {
      await Promise.all(
        allIds.map((nid) => cancelSpecificNotificationAsync(nid))
      );
    }
    await saveAlarmNotificationMapAsync({});
  } catch {
    // Abaikan kegagalan pembatalan agar proses keluar akun tetap berjalan lancar
  }
}

// Menyinkronkan ulang seluruh alarm aktif dengan hanya 1× baca & 1× tulis SecureStore
export async function syncAllActiveAlarmsAsync(alarms: AlarmItem[]): Promise<{
  syncedCount: number;
  scheduledIdsCount: number;
  permissionGranted: boolean;
}> {
  if (Platform.OS === "web") {
    return { syncedCount: 0, scheduledIdsCount: 0, permissionGranted: false };
  }

  await setupDeviceAndChannelAsync();
  const status = await ensureNotificationPermissionAsync();
  if (status !== "granted") {
    return { syncedCount: 0, scheduledIdsCount: 0, permissionGranted: false };
  }

  await cancelAllAlarmSyncedNotificationsAsync();

  const activeAlarms = alarms.filter((item) => item.isActive);
  const nextMap: Record<string, string[]> = {};
  let syncedCount = 0;
  let scheduledIdsCount = 0;

  for (const alarm of activeAlarms) {
    try {
      const ids = await scheduleTriggersForAlarmAsync(alarm);
      if (ids.length > 0) {
        nextMap[alarm.id] = ids;
        syncedCount += 1;
        scheduledIdsCount += ids.length;
      }
    } catch {
      // Lanjutkan alarm berikutnya bila satu alarm gagal dijadwalkan
    }
  }

  await saveAlarmNotificationMapAsync(nextMap);
  return { syncedCount, scheduledIdsCount, permissionGranted: true };
}

// Menyelaraskan alarm aktif yang belum memiliki jadwal OS dengan batch 1× baca & maksimal 1× tulis
export async function syncMissingActiveAlarmsSilentlyAsync(
  alarms: AlarmItem[]
): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }

  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") {
      return;
    }

    const map = await loadAlarmNotificationMapAsync();
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const liveIds = new Set(scheduled.map((r) => r.identifier));
    const activeAlarms = alarms.filter((item) => item.isActive);
    let hasChanges = false;

    for (const alarm of activeAlarms) {
      const existing = map[alarm.id];
      const isOneShotTomorrow =
        alarm.schedule.trim().toLowerCase() === "tomorrow";

      let needsSchedule = false;
      if (isOneShotTomorrow) {
        needsSchedule = !existing || existing.length === 0;
      } else {
        const hasLiveSchedule = Boolean(
          existing &&
            existing.length > 0 &&
            existing.some((id) => liveIds.has(id))
        );
        needsSchedule = !hasLiveSchedule;
      }

      if (needsSchedule) {
        if (existing && existing.length > 0) {
          await Promise.all(
            existing.map((nid) => cancelSpecificNotificationAsync(nid))
          );
          delete map[alarm.id];
          hasChanges = true;
        }
        try {
          const ids = await scheduleTriggersForAlarmAsync(alarm);
          if (ids.length > 0) {
            map[alarm.id] = ids;
            hasChanges = true;
          }
        } catch {
          // Lewati alarm yang gagal dijadwalkan tanpa menghentikan sisa antrean
        }
      }
    }

    if (hasChanges) {
      await saveAlarmNotificationMapAsync(map);
    }
  } catch {
    // Abaikan kegagalan sinkronisasi latar belakang agar pemuatan daftar alarm tidak terganggu
  }
}

// Mengirim permintaan HTTP POST langsung ke Expo Push API untuk menguji push jarak jauh
export async function sendRemotePushTestAsync(params: {
  to: string;
  title: string;
  body: string;
  data: AlarmNotificationPayload;
}): Promise<RemotePushSendResult> {
  const token = params.to.trim();
  const isValidToken =
    token.startsWith("ExponentPushToken[") ||
    token.startsWith("ExpoPushToken[");

  if (!isValidToken) {
    return {
      ok: false,
      httpStatus: 0,
      summary:
        "Format token tidak valid. Pastikan diawali ExponentPushToken[...] atau ExpoPushToken[...].",
      rawResponse: JSON.stringify(
        { error: "INVALID_PUSH_TOKEN_FORMAT", received: token },
        null,
        2
      ),
    };
  }

  const requestBody = {
    to: token,
    title: params.title.trim() || "Notifikasi Push Jarak Jauh",
    body: params.body.trim() || "Uji kirim dari Expo Push API.",
    sound: "default",
    channelId: DEFAULT_CHANNEL_ID,
    data: params.data,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12_000);

  try {
    const response = await fetch(EXPO_PUSH_ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });

    const rawText = await response.text();
    let json: {
      data?: { status?: string; message?: string; id?: string };
      errors?: { message?: string }[];
    } | null = null;
    try {
      json = JSON.parse(rawText) as {
        data?: { status?: string; message?: string; id?: string };
        errors?: { message?: string }[];
      };
    } catch {
      json = null;
    }

    const ticketStatus = json?.data?.status;
    const isTicketOk = response.ok && ticketStatus === "ok";
    const summary = isTicketOk
      ? `Berhasil dikirim! Ticket ID: ${json?.data?.id ?? "-"}`
      : json?.data?.message ??
        json?.errors?.[0]?.message ??
        `Respons server HTTP ${response.status}${!json ? " (bukan format JSON)" : ""}`;

    return {
      ok: isTicketOk,
      httpStatus: response.status,
      summary,
      rawResponse: json ? JSON.stringify(json, null, 2) : rawText,
    };
  } catch (error) {
    const message =
      error instanceof Error && error.name === "AbortError"
        ? "Permintaan ke server Expo Push melebihi batas waktu (12 detik)."
        : error instanceof Error
          ? error.message
          : "Gagal menghubungi server Expo.";
    return {
      ok: false,
      httpStatus: 0,
      summary: `Koneksi gagal: ${message}`,
      rawResponse: JSON.stringify({ error: message }, null, 2),
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

// Mengekstrak dan memvalidasi tujuan layar dari muatan data notifikasi (Codelab 3)
export function resolveNotificationTarget(rawData: unknown): {
  screen: NotificationTargetScreen;
  alarmParams?: {
    id: string;
    label: string;
    time: string;
    schedule: string;
    ringtone: string;
    snoozeEnabled: string;
    snoozeInterval: string;
    snoozeTimes: string;
  };
} {
  const data =
    rawData && typeof rawData === "object" && !Array.isArray(rawData)
      ? (rawData as Record<string, unknown>)
      : {};

  const requestedScreen =
    typeof data.screen === "string" ? data.screen.trim() : "";

  if (requestedScreen === "/alarm-detail") {
    return {
      screen: "/alarm-detail",
      alarmParams: {
        id: typeof data.id === "string" ? data.id : "notif-demo",
        label:
          typeof data.label === "string"
            ? data.label
            : "Pengingat Notifikasi",
        time: typeof data.time === "string" ? data.time : "07:00",
        schedule: typeof data.schedule === "string" ? data.schedule : "Daily",
        ringtone: typeof data.ringtone === "string" ? data.ringtone : "Default",
        snoozeEnabled:
          typeof data.snoozeEnabled === "string" ? data.snoozeEnabled : "false",
        snoozeInterval:
          typeof data.snoozeInterval === "string" ? data.snoozeInterval : "5",
        snoozeTimes:
          typeof data.snoozeTimes === "string" ? data.snoozeTimes : "3",
      },
    };
  }

  if (requestedScreen === "/notifications") {
    return { screen: "/notifications" };
  }

  // Fallback aman ke beranda jika tujuan tidak ditentukan atau tidak dikenali
  return { screen: "/" };
}
