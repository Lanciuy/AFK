// Kontainer modal form input dan edit alarm bertahap (Wizard 3 Langkah) dengan state lokal terisolasi

import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { validateStepInputAsync } from "@/services/alarmValidationService";
import {
  previewAlarmSoundAsync,
  stopAlarmSoundAsync,
} from "@/services/soundService";
import { formStyles } from "@/styles/formStyles";
import type { AlarmFormPayload, AlarmItem } from "@/types/alarm";

import RingtonePickerModal from "./alarm-form/RingtonePickerModal";
import StepScheduleAndRingtone from "./alarm-form/StepScheduleAndRingtone";
import StepSnoozeAndSummary from "./alarm-form/StepSnoozeAndSummary";
import StepTimeAndLabel from "./alarm-form/StepTimeAndLabel";
import WizardStepper from "./alarm-form/WizardStepper";

interface AlarmFormProps {
  visible: boolean;
  editingAlarm: AlarmItem | null;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: AlarmFormPayload) => Promise<void>;
}

function AlarmForm({
  visible,
  editingAlarm,
  isSaving,
  onClose,
  onSubmit,
}: AlarmFormProps) {
  const { theme } = useTheme();
  const isEditing = editingAlarm !== null;

  const [initialHour = "06", initialMinute = "30"] = (
    editingAlarm?.time ?? "06:30"
  ).split(":");

  // State input form terisolasi di dalam modal agar ketikan tidak me-render ulang seluruh Beranda
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [ringtoneModalVisible, setRingtoneModalVisible] = useState(false);
  const [alarmName, setAlarmName] = useState(
    editingAlarm?.label ?? "Bangun Pagi"
  );
  const [hour, setHour] = useState(initialHour);
  const [minute, setMinute] = useState(initialMinute);
  const [schedule, setSchedule] = useState(editingAlarm?.schedule ?? "Daily");
  const [ringtone, setRingtone] = useState(editingAlarm?.ringtone ?? "Default");
  const [snoozeEnabled, setSnoozeEnabled] = useState(
    editingAlarm?.snoozeEnabled ?? false
  );
  const [snoozeInterval, setSnoozeInterval] = useState(
    String(editingAlarm?.snoozeInterval ?? 5)
  );
  const [snoozeTimes, setSnoozeTimes] = useState(
    String(editingAlarm?.snoozeTimes ?? 3)
  );
  const [formError, setFormError] = useState("");

  // Nama ringtone yang sedang diputar pratinjaunya dan referensi timer pratinjau
  const [previewingRingtone, setPreviewingRingtone] = useState<string | null>(
    null
  );
  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Bersihkan timer pratinjau agar tidak memicu update state setelah unmount
  const clearPreviewTimer = () => {
    if (previewTimerRef.current !== null) {
      clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearPreviewTimer();
      stopAlarmSoundAsync().catch(() => {
        // Hentikan audio pratinjau jika komponen form dilepas
      });
    };
  }, []);

  // Putar pratinjau suara nada dering selama 3 detik
  const handlePreviewRingtone = (optionName: string) => {
    clearPreviewTimer();
    setPreviewingRingtone(optionName);
    previewAlarmSoundAsync(optionName, 3000)
      .then(() => {
        previewTimerRef.current = setTimeout(() => {
          previewTimerRef.current = null;
          setPreviewingRingtone((curr) => (curr === optionName ? null : curr));
        }, 3000);
      })
      .catch((err: Error) => {
        setFormError(err.message || "Gagal memutar pratinjau nada dering.");
        setPreviewingRingtone(null);
      });
  };

  // Simpan pilihan nada dering dan putar nada konfirmasi selama 2 detik
  const handleSelectRingtone = (optionName: string) => {
    clearPreviewTimer();
    setRingtone(optionName);
    previewAlarmSoundAsync(optionName, 2000).catch((err: Error) => {
      setFormError(err.message || "Gagal memutar pratinjau nada dering.");
    });
    setPreviewingRingtone(null);
    setRingtoneModalVisible(false);
  };

  // Tutup modal pemilihan nada dering dan hentikan audio pratinjau
  const handleCloseRingtoneModal = () => {
    clearPreviewTimer();
    stopAlarmSoundAsync().catch(() => {
      // Hentikan audio pratinjau saat modal ditutup
    });
    setPreviewingRingtone(null);
    setRingtoneModalVisible(false);
  };

  // Tutup form utama dan hentikan suara pratinjau
  const handleModalClose = () => {
    if (isSaving) return;
    clearPreviewTimer();
    stopAlarmSoundAsync().catch(() => {
      // Hentikan audio pratinjau saat form ditutup
    });
    setPreviewingRingtone(null);
    onClose();
  };

  // Validasi input langkah aktif sebelum berpindah ke langkah berikutnya
  const handleNextStep = () => {
    setFormError("");

    validateStepInputAsync(currentStep, {
      alarmName,
      hour,
      minute,
      schedule,
      ringtone,
      snoozeEnabled,
      snoozeInterval,
      snoozeTimes,
    })
      .then(() => {
        setCurrentStep((prev) => Math.min(prev + 1, 3));
      })
      .catch((error: Error) => {
        setFormError(error.message);
      });
  };

  // Kembali ke langkah sebelumnya dan bersihkan pesan error
  const handlePrevStep = () => {
    if (isSaving) return;
    setFormError("");
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  // Bersihkan pesan error seketika saat pengguna mulai memperbaiki input
  const clearErrorAndSet =
    <T,>(setter: React.Dispatch<React.SetStateAction<T>>) =>
    (value: T) => {
      if (formError) {
        setFormError("");
      }
      setter(value);
    };

  const handleSetAlarmName = clearErrorAndSet(setAlarmName);
  const handleSetHour = clearErrorAndSet(setHour);
  const handleSetMinute = clearErrorAndSet(setMinute);
  const handleSetSchedule = clearErrorAndSet(setSchedule);
  const handleSetSnoozeEnabled = clearErrorAndSet(setSnoozeEnabled);
  const handleSetSnoozeInterval = clearErrorAndSet(setSnoozeInterval);
  const handleSetSnoozeTimes = clearErrorAndSet(setSnoozeTimes);

  // Kirim payload ke useAlarmManager dan tangkap pesan error validasi/DB di dalam form
  const handleSavePress = () => {
    if (isSaving) return;
    setFormError("");

    onSubmit({
      alarmName,
      hour,
      minute,
      schedule,
      ringtone,
      snoozeEnabled,
      snoozeInterval,
      snoozeTimes,
    }).catch((error: unknown) => {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Gagal menyimpan alarm. Silakan coba lagi.";
      setFormError(message);
    });
  };

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={handleModalClose}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <View style={formStyles.modalOverlay}>
            <View
              style={[
                formStyles.modalCard,
                { backgroundColor: theme.surface },
              ]}
            >
              {/* Header tetap: judul form dan indikator progres langkah 1-2-3 */}
              <Text style={[formStyles.modalTitle, { color: theme.text }]}>
                {isEditing ? "Edit Alarm" : "Pengaturan Alarm Baru"}
              </Text>

              <WizardStepper currentStep={currentStep} />

              {/* Isi langkah aktif yang dapat digulir secara terpisah dari tombol aksi */}
              <ScrollView
                style={formStyles.modalBodyScroll}
                contentContainerStyle={formStyles.modalBodyContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {currentStep === 1 && (
                  <StepTimeAndLabel
                    hour={hour}
                    minute={minute}
                    alarmName={alarmName}
                    setHour={handleSetHour}
                    setMinute={handleSetMinute}
                    setAlarmName={handleSetAlarmName}
                  />
                )}

                {currentStep === 2 && (
                  <StepScheduleAndRingtone
                    schedule={schedule}
                    ringtone={ringtone}
                    previewingRingtone={previewingRingtone}
                    setSchedule={handleSetSchedule}
                    onOpenRingtoneModal={() => setRingtoneModalVisible(true)}
                    onPreviewRingtone={handlePreviewRingtone}
                  />
                )}

                {currentStep === 3 && (
                  <StepSnoozeAndSummary
                    snoozeEnabled={snoozeEnabled}
                    snoozeInterval={snoozeInterval}
                    snoozeTimes={snoozeTimes}
                    hour={hour}
                    minute={minute}
                    alarmName={alarmName}
                    schedule={schedule}
                    ringtone={ringtone}
                    setSnoozeEnabled={handleSetSnoozeEnabled}
                    setSnoozeInterval={handleSetSnoozeInterval}
                    setSnoozeTimes={handleSetSnoozeTimes}
                  />
                )}
              </ScrollView>

              {/* Banner pesan error validasi atau penyimpanan Supabase di atas tombol aksi */}
              {formError ? (
                <View style={formStyles.formErrorBox}>
                  <Ionicons name="alert-circle" size={16} color="#ef4444" />
                  <Text style={formStyles.formError}>{formError}</Text>
                </View>
              ) : null}

              {/* Footer tetap: tombol navigasi antar-langkah agar selalu responsif disentuh */}
              <View style={formStyles.modalActions}>
                {currentStep > 1 ? (
                  <Pressable
                    onPress={handlePrevStep}
                    disabled={isSaving}
                    style={[
                      formStyles.modalButton,
                      { backgroundColor: theme.cancelBackground },
                      isSaving && formStyles.buttonDisabled,
                    ]}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        formStyles.cancelButtonText,
                        { color: theme.cancelText },
                      ]}
                    >
                      Sebelumnya
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={handleModalClose}
                    disabled={isSaving}
                    style={[
                      formStyles.modalButton,
                      { backgroundColor: theme.cancelBackground },
                      isSaving && formStyles.buttonDisabled,
                    ]}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        formStyles.cancelButtonText,
                        { color: theme.cancelText },
                      ]}
                    >
                      Batal
                    </Text>
                  </Pressable>
                )}

                {currentStep < 3 ? (
                  <Pressable
                    onPress={handleNextStep}
                    style={({ pressed }) => [
                      formStyles.modalButton,
                      { backgroundColor: theme.primary },
                      pressed && { opacity: 0.85 },
                    ]}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[formStyles.saveButtonText, { color: "#ffffff" }]}
                    >
                      Lanjut
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={handleSavePress}
                    disabled={isSaving}
                    style={({ pressed }) => [
                      formStyles.modalButton,
                      formStyles.saveButton,
                      isSaving && formStyles.buttonDisabled,
                      pressed && { opacity: 0.85 },
                    ]}
                    accessibilityRole="button"
                  >
                    <View style={formStyles.saveButtonContent}>
                      {isSaving ? (
                        <>
                          <ActivityIndicator size="small" color="#ffffff" />
                          <Text style={formStyles.saveButtonText}>
                            Menyimpan...
                          </Text>
                        </>
                      ) : (
                        <Text style={formStyles.saveButtonText}>
                          {isEditing ? "Perbarui Alarm" : "Setel Alarm"}
                        </Text>
                      )}
                    </View>
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal daftar pilihan nada dering dan tes suara */}
      <RingtonePickerModal
        visible={ringtoneModalVisible}
        selectedRingtone={ringtone}
        previewingRingtone={previewingRingtone}
        onSelectRingtone={handleSelectRingtone}
        onPreviewRingtone={handlePreviewRingtone}
        onClose={handleCloseRingtoneModal}
      />
    </>
  );
}

export default React.memo(AlarmForm);
