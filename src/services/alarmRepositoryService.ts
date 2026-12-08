// Layanan sinkronisasi CRUD data alarm pada tabel public.alarms di Supabase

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

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return Promise.reject(
      new Error(`Gagal memuat daftar alarm dari Supabase: ${error.message}`)
    );
  }

  return ((data ?? []) as AlarmDbRow[]).map(mapRowToAlarmItem);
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
    .select("*")
    .single();

  if (error || !data) {
    return Promise.reject(
      new Error(
        `Gagal menyimpan alarm baru ke Supabase: ${error?.message ?? "Data tidak kembali"}`
      )
    );
  }

  return mapRowToAlarmItem(data as AlarmDbRow);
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
    .select("*")
    .single();

  if (error || !data) {
    return Promise.reject(
      new Error(
        `Gagal memperbarui alarm di Supabase: ${error?.message ?? "Data tidak ditemukan"}`
      )
    );
  }

  return mapRowToAlarmItem(data as AlarmDbRow);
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
}
