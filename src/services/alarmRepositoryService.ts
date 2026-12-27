// Layanan sinkronisasi CRUD data alarm pada tabel public.alarms di Supabase dengan cache memori & kolom spesifik

import { supabase } from "@/services/supabaseClient";
import type { AlarmItem } from "@/types/alarm";

interface AlarmDbRow {
  id: string;
  user_id: string;
  time: string;
  label: string;
  schedule: string;
  ringtone: string;
  snooze_enabled: boolean;
  snooze_interval: number;
  snooze_times: number;
  is_active: boolean;
}

const ALARM_SELECT_COLUMNS =
  "id, user_id, time, label, schedule, ringtone, snooze_enabled, snooze_interval, snooze_times, is_active";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALARM_CACHE_TTL_MS = 2 * 60 * 1000;
const userAlarmsCache = new Map<
  string,
  { items: AlarmItem[]; fetchedAt: number }
>();

// Mengambil daftar alarm dari cache memori jika masih segar (<= 2 menit)
export function getCachedUserAlarms(userId: string): AlarmItem[] | null {
  const entry = userAlarmsCache.get(userId);
  if (!entry) {
    return null;
  }
  if (Date.now() - entry.fetchedAt > ALARM_CACHE_TTL_MS) {
    userAlarmsCache.delete(userId);
    return null;
  }
  return [...entry.items];
}

// Membersihkan cache daftar alarm pengguna (dipanggil saat keluar akun)
export function clearUserAlarmsCache(userId?: string): void {
  if (userId) {
    userAlarmsCache.delete(userId);
  } else {
    userAlarmsCache.clear();
  }
}

function setUserAlarmsCache(userId: string, items: AlarmItem[]): void {
  userAlarmsCache.set(userId, { items: [...items], fetchedAt: Date.now() });
}

// Konversi baris tabel database (snake_case) menjadi model AlarmItem (camelCase)
function mapRowToAlarmItem(row: AlarmDbRow): AlarmItem {
  return {
    id: row.id,
    time: row.time,
    label: row.label,
    schedule: row.schedule,
    ringtone: row.ringtone,
    snoozeEnabled: row.snooze_enabled,
    snoozeInterval: row.snooze_interval,
    snoozeTimes: row.snooze_times,
    isActive: row.is_active,
  };
}

// Mengambil daftar alarm milik pengguna langsung dari tabel public.alarms
export async function fetchUserAlarmsFromDbAsync(
  userId: string
): Promise<AlarmItem[]> {
  const { data, error } = await supabase
    .from("alarms")
    .select(ALARM_SELECT_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return Promise.reject(
      new Error(`Gagal memuat daftar alarm dari Supabase: ${error.message}`)
    );
  }

  const mapped = ((data ?? []) as AlarmDbRow[]).map(mapRowToAlarmItem);
  setUserAlarmsCache(userId, mapped);
  return mapped;
}

// Menyimpan alarm baru ke tabel public.alarms milik pengguna
export async function createAlarmInDbAsync(
  userId: string,
  alarm: AlarmItem
): Promise<AlarmItem> {
  const { data, error } = await supabase
    .from("alarms")
    .insert({
      user_id: userId,
      time: alarm.time,
      label: alarm.label,
      schedule: alarm.schedule,
      ringtone: alarm.ringtone,
      snooze_enabled: alarm.snoozeEnabled,
      snooze_interval: alarm.snoozeInterval,
      snooze_times: alarm.snoozeTimes,
      is_active: alarm.isActive,
    })
    .select(ALARM_SELECT_COLUMNS)
    .single();

  if (error || !data) {
    return Promise.reject(
      new Error(
        `Gagal menyimpan alarm baru ke Supabase: ${error?.message ?? "Data tidak kembali"}`
      )
    );
  }

  const created = mapRowToAlarmItem(data as AlarmDbRow);
  const existing = userAlarmsCache.get(userId);
  if (existing) {
    setUserAlarmsCache(userId, [created, ...existing.items]);
  }
  return created;
}

// Memperbarui data alarm di tabel public.alarms berdasarkan ID
export async function updateAlarmInDbAsync(
  userId: string,
  alarm: AlarmItem
): Promise<AlarmItem> {
  if (!UUID_PATTERN.test(alarm.id)) {
    return createAlarmInDbAsync(userId, alarm);
  }

  const { data, error } = await supabase
    .from("alarms")
    .update({
      time: alarm.time,
      label: alarm.label,
      schedule: alarm.schedule,
      ringtone: alarm.ringtone,
      snooze_enabled: alarm.snoozeEnabled,
      snooze_interval: alarm.snoozeInterval,
      snooze_times: alarm.snoozeTimes,
      is_active: alarm.isActive,
    })
    .eq("id", alarm.id)
    .eq("user_id", userId)
    .select(ALARM_SELECT_COLUMNS)
    .single();

  if (error || !data) {
    return Promise.reject(
      new Error(
        `Gagal memperbarui alarm di Supabase: ${error?.message ?? "Data tidak ditemukan"}`
      )
    );
  }

  const updated = mapRowToAlarmItem(data as AlarmDbRow);
  const existing = userAlarmsCache.get(userId);
  if (existing) {
    setUserAlarmsCache(
      userId,
      existing.items.map((item) => (item.id === updated.id ? updated : item))
    );
  }
  return updated;
}

// Mengubah status aktif/nonaktif alarm pada tabel public.alarms
export async function toggleAlarmActiveInDbAsync(
  userId: string,
  alarmId: string,
  isActive: boolean
): Promise<void> {
  if (!UUID_PATTERN.test(alarmId)) {
    return;
  }

  const { error } = await supabase
    .from("alarms")
    .update({ is_active: isActive })
    .eq("id", alarmId)
    .eq("user_id", userId);

  if (error) {
    return Promise.reject(
      new Error(`Gagal mengubah status alarm di Supabase: ${error.message}`)
    );
  }

  const existing = userAlarmsCache.get(userId);
  if (existing) {
    setUserAlarmsCache(
      userId,
      existing.items.map((item) =>
        item.id === alarmId ? { ...item, isActive } : item
      )
    );
  }
}

// Menghapus satu data alarm dari tabel public.alarms
export async function deleteAlarmFromDbAsync(
  userId: string,
  alarmId: string
): Promise<void> {
  if (!UUID_PATTERN.test(alarmId)) {
    return;
  }

  const { error } = await supabase
    .from("alarms")
    .delete()
    .eq("id", alarmId)
    .eq("user_id", userId);

  if (error) {
    return Promise.reject(
      new Error(`Gagal menghapus alarm di Supabase: ${error.message}`)
    );
  }

  const existing = userAlarmsCache.get(userId);
  if (existing) {
    setUserAlarmsCache(
      userId,
      existing.items.filter((item) => item.id !== alarmId)
    );
  }
}
