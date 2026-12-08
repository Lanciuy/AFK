// Hook manajemen daftar alarm, sinkronisasi tabel Supabase, state form input, dan aksi CRUD

import { router } from "expo-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  createAlarmInDbAsync,
  deleteAlarmFromDbAsync,
  fetchUserAlarmsFromDbAsync,
  toggleAlarmActiveInDbAsync,
  updateAlarmInDbAsync,
} from "@/services/alarmRepositoryService";
import { validateAndBuildAlarmAsync } from "@/services/alarmValidationService";
import { triggerLightImpactAsync } from "@/services/hapticsService";
import type { AlarmItem } from "@/types/alarm";

export function useAlarmManager() {
  const { user, isConfigured } = useAuth();
  const userId = user?.id ?? null;

  // State daftar seluruh alarm, status sinkronisasi cloud, dan item yang sedang diedit
  const [alarms, setAlarms] = useState<AlarmItem[]>([]);
  const [editingAlarm, setEditingAlarm] = useState<AlarmItem | null>(null);
  const [isSyncingAlarms, setIsSyncingAlarms] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // State visibilitas modal form, tahap wizard, proses simpan, dan modal ringtone
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [isRingtoneModalVisible, setIsRingtoneModalVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSavingAlarm, setIsSavingAlarm] = useState(false);

  // State field input pada form pengaturan alarm
  const [alarmName, setAlarmName] = useState("Bangun Pagi");
  const [hour, setHour] = useState("06");
  const [minute, setMinute] = useState("30");
  const [schedule, setSchedule] = useState("Daily");
  const [ringtone, setRingtone] = useState("Default");
  const [snoozeEnabled, setSnoozeEnabled] = useState(false);
  const [snoozeInterval, setSnoozeInterval] = useState("5");
  const [snoozeTimes, setSnoozeTimes] = useState("3");
  const [formError, setFormError] = useState("");

  // Muat daftar alarm milik akun aktif dari tabel public.alarms di Supabase
  useEffect(() => {
    let isMounted = true;

    if (!userId || !isConfigured) {
      Promise.resolve().then(() => {
        if (!isMounted) return;
        setAlarms([]);
        setSyncError(null);
        setIsSyncingAlarms(false);
      });
      return () => {
        isMounted = false;
      };
    }

    Promise.resolve()
      .then(() => {
        if (isMounted) {
          setIsSyncingAlarms(true);
          setSyncError(null);
        }
        return fetchUserAlarmsFromDbAsync(userId);
      })
      .then((remoteAlarms) => {
        if (isMounted) {
          setAlarms(remoteAlarms);
        }
      })
      .catch((error: Error) => {
        if (isMounted) {
          setSyncError(error.message);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsSyncingAlarms(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [userId, isConfigured]);

  // Kembalikan seluruh input form ke nilai awal default
  const resetForm = () => {
    setAlarmName("Bangun Pagi");
    setHour("06");
    setMinute("30");
    setSchedule("Daily");
    setRingtone("Default");
    setSnoozeEnabled(false);
    setSnoozeInterval("5");
    setSnoozeTimes("3");
    setFormError("");
  };

  // Ubah status aktif/nonaktif alarm secara optimistik lalu sinkronkan ke Supabase
  const toggleAlarm = (id: string) => {
    const target = alarms.find((item) => item.id === id);
    if (!target) return;

    void triggerLightImpactAsync();
    const nextActive = !target.isActive;
    setSyncError(null);
    setAlarms((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isActive: nextActive } : item
      )
    );

    if (userId && isConfigured) {
      toggleAlarmActiveInDbAsync(userId, id, nextActive).catch(
        (error: Error) => {
          setSyncError(error.message);
          setAlarms((prev) =>
            prev.map((item) =>
              item.id === id ? { ...item, isActive: target.isActive } : item
            )
          );
        }
      );
    }
  };

  // Hapus satu item alarm dari daftar lokal sekaligus dari tabel Supabase
  const deleteAlarm = (id: string) => {
    const previousList = alarms;
    setSyncError(null);
    setAlarms((prev) => prev.filter((item) => item.id !== id));

    if (userId && isConfigured) {
      deleteAlarmFromDbAsync(userId, id).catch((error: Error) => {
        setSyncError(error.message);
        setAlarms(previousList);
      });
    }
  };

  // Buka modal form kosong untuk menambah alarm baru
  const openAddModal = () => {
    void triggerLightImpactAsync();
    resetForm();
    setEditingAlarm(null);
    setCurrentStep(1);
    setIsAddModalVisible(true);
  };

  // Isi form dengan data alarm yang dipilih lalu buka modal dalam mode edit
  const openEditModal = (item: AlarmItem) => {
    const [h = "07", m = "00"] = item.time.split(":");
    setEditingAlarm(item);
    setAlarmName(item.label);
    setHour(h);
    setMinute(m);
    setSchedule(item.schedule);
    setRingtone(item.ringtone);
    setSnoozeEnabled(item.snoozeEnabled);
    setSnoozeInterval(String(item.snoozeInterval));
    setSnoozeTimes(String(item.snoozeTimes));
    setFormError("");
    setCurrentStep(1);
    setIsAddModalVisible(true);
  };

  // Tutup seluruh modal form dan bersihkan state edit
  const closeAlarmModal = () => {
    setIsAddModalVisible(false);
    setIsRingtoneModalVisible(false);
    setEditingAlarm(null);
    setCurrentStep(1);
    resetForm();
  };

  // Navigasi ke halaman detail status alarm dengan mengirim parameter item
  const handleInspectAlarm = (item: AlarmItem) => {
    router.push({
      pathname: "/alarm-detail",
      params: {
        id: item.id,
        label: item.label,
        time: item.time,
        schedule: item.schedule,
        ringtone: item.ringtone,
        snoozeEnabled: String(item.snoozeEnabled),
        snoozeInterval: String(item.snoozeInterval),
        snoozeTimes: String(item.snoozeTimes),
      },
    });
  };

  // Validasi input secara asinkron, simpan ke Supabase & daftar lokal, lalu buka layar status
  const saveAlarm = () => {
    if (isSavingAlarm) return;

    setIsSavingAlarm(true);
    setFormError("");
    setSyncError(null);

    const payload = {
      alarmName,
      hour,
      minute,
      schedule,
      ringtone,
      snoozeEnabled,
      snoozeInterval,
      snoozeTimes,
    };

    validateAndBuildAlarmAsync(payload, alarms, editingAlarm)
      .then((builtAlarm: AlarmItem) => {
        if (!userId || !isConfigured) {
          return builtAlarm;
        }
        return editingAlarm
          ? updateAlarmInDbAsync(userId, builtAlarm)
          : createAlarmInDbAsync(userId, builtAlarm);
      })
      .then((savedAlarm: AlarmItem) => {
        if (editingAlarm) {
          setAlarms((prev) =>
            prev.map((item) =>
              item.id === editingAlarm.id ? savedAlarm : item
            )
          );
        } else {
          setAlarms((prev) => [savedAlarm, ...prev]);
        }

        closeAlarmModal();
        setTimeout(() => {
          handleInspectAlarm(savedAlarm);
        }, 120);
      })
      .catch((error: unknown) => {
        const message =
          error instanceof Error && error.message
            ? error.message
            : "Gagal menyimpan alarm. Silakan coba lagi.";
        setFormError(message);
      })
      .finally(() => {
        setIsSavingAlarm(false);
      });
  };

  // Hitung jumlah alarm yang sedang dalam posisi aktif
  const activeAlarmCount = alarms.filter((item) => item.isActive).length;

  return {
    alarms,
    editingAlarm,
    activeAlarmCount,
    isSyncingAlarms,
    syncError,
    currentStep,
    setCurrentStep,
    isSavingAlarm,
    isAddModalVisible,
    isRingtoneModalVisible,
    setIsRingtoneModalVisible,
    formState: {
      alarmName,
      hour,
      minute,
      schedule,
      ringtone,
      snoozeEnabled,
      snoozeInterval,
      snoozeTimes,
      formError,
    },
    formSetters: {
      setAlarmName,
      setHour,
      setMinute,
      setSchedule,
      setRingtone,
      setSnoozeEnabled,
      setSnoozeInterval,
      setSnoozeTimes,
      setFormError,
    },
    actions: {
      toggleAlarm,
      deleteAlarm,
      openAddModal,
      openEditModal,
      closeAlarmModal,
      handleInspectAlarm,
      saveAlarm,
    },
  };
}
