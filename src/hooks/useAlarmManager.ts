// Hook manajemen daftar alarm, sinkronisasi tabel Supabase, visibilitas modal, dan aksi CRUD ringan

import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationContext";
import {
  createAlarmInDbAsync,
  deleteAlarmFromDbAsync,
  fetchUserAlarmsFromDbAsync,
  toggleAlarmActiveInDbAsync,
  updateAlarmInDbAsync,
} from "@/services/alarmRepositoryService";
import { validateAndBuildAlarmAsync } from "@/services/alarmValidationService";
import { triggerLightImpactAsync } from "@/services/hapticsService";
import {
  cancelAlarmNotificationAsync,
  syncAlarmNotificationAsync,
  syncMissingActiveAlarmsSilentlyAsync,
} from "@/services/notificationService";
import type { AlarmFormPayload, AlarmItem } from "@/types/alarm";

export function useAlarmManager() {
  const { user, isConfigured } = useAuth();
  const { refreshScheduledNotificationsAsync } = useNotifications();
  const userId = user?.id ?? null;

  // State daftar seluruh alarm, status sinkronisasi cloud, dan item yang sedang diedit
  const [alarms, setAlarms] = useState<AlarmItem[]>([]);
  const alarmsRef = useRef<AlarmItem[]>([]);
  const [editingAlarm, setEditingAlarm] = useState<AlarmItem | null>(null);
  const editingAlarmRef = useRef<AlarmItem | null>(null);
  const [isSyncingAlarms, setIsSyncingAlarms] = useState(false);
  const [isRefreshingAlarms, setIsRefreshingAlarms] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // State visibilitas modal form & proses simpan (input form diisolasi di dalam AlarmForm)
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [isSavingAlarm, setIsSavingAlarm] = useState(false);
  const isSavingRef = useRef(false);
  const inspectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (inspectTimerRef.current !== null) {
        clearTimeout(inspectTimerRef.current);
        inspectTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    alarmsRef.current = alarms;
  }, [alarms]);

  useEffect(() => {
    editingAlarmRef.current = editingAlarm;
  }, [editingAlarm]);

  // Muat daftar alarm milik akun aktif dari tabel public.alarms di Supabase
  useEffect(() => {
    let isMounted = true;
    let deferredSyncTimer: ReturnType<typeof setTimeout> | null = null;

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
        if (!isMounted) return;
        setAlarms(remoteAlarms);
        // Tunda sinkronisasi jadwal latar belakang agar render awal dan scroll tetap mulus
        deferredSyncTimer = setTimeout(() => {
          void syncMissingActiveAlarmsSilentlyAsync(remoteAlarms).then(() => {
            if (isMounted) {
              void refreshScheduledNotificationsAsync();
            }
          });
        }, 1500);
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
      if (deferredSyncTimer !== null) {
        clearTimeout(deferredSyncTimer);
      }
    };
  }, [userId, isConfigured, refreshScheduledNotificationsAsync]);

  // Ubah status aktif/nonaktif alarm secara optimistik lalu sinkronkan ke Supabase
  const toggleAlarm = useCallback(
    (id: string) => {
      const target = alarmsRef.current.find((item) => item.id === id);
      if (!target) return;

      void triggerLightImpactAsync();
      const nextActive = !target.isActive;
      setSyncError(null);
      setAlarms((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, isActive: nextActive } : item
        )
      );

      const syncPromise = nextActive
        ? syncAlarmNotificationAsync({ ...target, isActive: true })
        : cancelAlarmNotificationAsync(id);
      void syncPromise.finally(() => {
        void refreshScheduledNotificationsAsync();
      });

      if (userId && isConfigured) {
        toggleAlarmActiveInDbAsync(userId, id, nextActive).catch(
          (error: Error) => {
            setSyncError(error.message);
            setAlarms((prev) =>
              prev.map((item) =>
                item.id === id ? { ...item, isActive: target.isActive } : item
              )
            );
            void syncAlarmNotificationAsync(target).finally(() => {
              void refreshScheduledNotificationsAsync();
            });
          }
        );
      }
    },
    [userId, isConfigured, refreshScheduledNotificationsAsync]
  );

  // Muat ulang daftar alarm dari Supabase sekaligus segarkan antrean notifikasi lokal
  const refreshAlarms = useCallback(async () => {
    if (!userId || !isConfigured) {
      await refreshScheduledNotificationsAsync();
      return;
    }

    setIsRefreshingAlarms(true);
    setSyncError(null);
    try {
      const [remoteAlarms] = await Promise.all([
        fetchUserAlarmsFromDbAsync(userId),
        refreshScheduledNotificationsAsync(),
      ]);
      setAlarms(remoteAlarms);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Gagal memuat ulang daftar alarm dari Supabase.";
      setSyncError(message);
    } finally {
      setIsRefreshingAlarms(false);
    }
  }, [userId, isConfigured, refreshScheduledNotificationsAsync]);

  // Hapus satu item alarm dari daftar lokal, notifikasi terjadwal, sekaligus tabel Supabase
  const deleteAlarm = useCallback(
    (id: string) => {
      const previousList = alarmsRef.current;
      const deletedTarget = previousList.find((item) => item.id === id);
      setSyncError(null);
      setAlarms((prev) => prev.filter((item) => item.id !== id));

      void cancelAlarmNotificationAsync(id).finally(() => {
        void refreshScheduledNotificationsAsync();
      });

      if (userId && isConfigured) {
        deleteAlarmFromDbAsync(userId, id).catch((error: Error) => {
          setSyncError(error.message);
          if (deletedTarget) {
            setAlarms((prev) =>
              prev.some((i) => i.id === deletedTarget.id)
                ? prev
                : [deletedTarget, ...prev]
            );
          }
          if (deletedTarget?.isActive) {
            void syncAlarmNotificationAsync(deletedTarget).finally(() => {
              void refreshScheduledNotificationsAsync();
            });
          }
        });
      }
    },
    [userId, isConfigured, refreshScheduledNotificationsAsync]
  );

  // Buka modal form kosong untuk menambah alarm baru
  const openAddModal = useCallback(() => {
    void triggerLightImpactAsync();
    setEditingAlarm(null);
    setIsAddModalVisible(true);
  }, []);

  // Buka modal form dalam mode edit untuk alarm yang dipilih
  const openEditModal = useCallback((item: AlarmItem) => {
    setEditingAlarm(item);
    setIsAddModalVisible(true);
  }, []);

  // Tutup modal form dan bersihkan referensi item edit
  const closeAlarmModal = useCallback(() => {
    setIsAddModalVisible(false);
    setEditingAlarm(null);
  }, []);

  // Navigasi ke halaman detail status alarm dengan mengirim parameter item
  const handleInspectAlarm = useCallback((item: AlarmItem) => {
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
  }, []);

  // Validasi payload dari AlarmForm, simpan ke Supabase & daftar lokal, lalu buka layar status
  const saveAlarm = useCallback(
    async (payload: AlarmFormPayload): Promise<void> => {
      if (isSavingRef.current) return;

      isSavingRef.current = true;
      setIsSavingAlarm(true);
      setSyncError(null);

      try {
        const currentEditing = editingAlarmRef.current;
        const builtAlarm = await validateAndBuildAlarmAsync(
          payload,
          alarmsRef.current,
          currentEditing
        );

        const savedAlarm =
          userId && isConfigured
            ? currentEditing
              ? await updateAlarmInDbAsync(userId, builtAlarm)
              : await createAlarmInDbAsync(userId, builtAlarm)
            : builtAlarm;

        if (currentEditing) {
          setAlarms((prev) =>
            prev.map((item) =>
              item.id === currentEditing.id ? savedAlarm : item
            )
          );
        } else {
          setAlarms((prev) => [savedAlarm, ...prev]);
        }

        void syncAlarmNotificationAsync(savedAlarm).finally(() => {
          void refreshScheduledNotificationsAsync();
        });

        closeAlarmModal();
        if (inspectTimerRef.current !== null) {
          clearTimeout(inspectTimerRef.current);
        }
        inspectTimerRef.current = setTimeout(() => {
          inspectTimerRef.current = null;
          handleInspectAlarm(savedAlarm);
        }, 120);
      } finally {
        isSavingRef.current = false;
        setIsSavingAlarm(false);
      }
    },
    [
      userId,
      isConfigured,
      refreshScheduledNotificationsAsync,
      closeAlarmModal,
      handleInspectAlarm,
    ]
  );

  // Hitung jumlah alarm yang sedang dalam posisi aktif
  const activeAlarmCount = useMemo(
    () => alarms.filter((item) => item.isActive).length,
    [alarms]
  );

  return {
    alarms,
    editingAlarm,
    activeAlarmCount,
    isSyncingAlarms,
    isRefreshingAlarms,
    syncError,
    isSavingAlarm,
    isAddModalVisible,
    actions: {
      toggleAlarm,
      deleteAlarm,
      refreshAlarms,
      openAddModal,
      openEditModal,
      closeAlarmModal,
      handleInspectAlarm,
      saveAlarm,
    },
  };
}
