// Definisi tipe data untuk sistem notifikasi lokal, push jarak jauh, dan perutean muatan

export type NotificationTargetScreen = "/" | "/alarm-detail" | "/notifications";

// Muatan data kustom (payload) yang disisipkan pada notifikasi lokal maupun push jarak jauh
export interface AlarmNotificationPayload {
  screen?: string;
  id?: string;
  label?: string;
  time?: string;
  schedule?: string;
  ringtone?: string;
  snoozeEnabled?: string;
  snoozeInterval?: string;
  snoozeTimes?: string;
  source?:
    | "local-instant"
    | "local-delayed"
    | "local-daily"
    | "alarm-sync"
    | "remote-push";
  [key: string]: unknown;
}

// Kondisi siklus hidup aplikasi saat notifikasi diterima atau diketuk pengguna
export type NotificationLifecycleState =
  | "foreground"
  | "background-tap"
  | "cold-start";

// Catatan riwayat notifikasi untuk ditampilkan pada panel Log & Rute
export interface NotificationLogEntry {
  id: string;
  lifecycle: NotificationLifecycleState;
  title: string;
  body: string;
  targetScreen: NotificationTargetScreen;
  data: Record<string, unknown>;
  receivedAt: string;
}

// Hasil proses validasi perangkat, saluran Android, izin OS, dan pengambilan ExponentPushToken
export interface PushRegistrationResult {
  token: string | null;
  isPhysicalDevice: boolean;
  permissionStatus: string;
  channelConfigured: boolean;
  projectId: string | null;
  statusMessage: string;
  errorMessage: string | null;
}

// Hasil pengiriman uji coba HTTP POST ke Expo Push API
export interface RemotePushSendResult {
  ok: boolean;
  httpStatus: number;
  summary: string;
  rawResponse: string;
}

// Ringkasan notifikasi terjadwal agar mudah ditampilkan dan dibatalkan per item
export interface ScheduledNotificationSummary {
  identifier: string;
  title: string;
  body: string;
  triggerSummary: string;
  data: Record<string, unknown>;
}
