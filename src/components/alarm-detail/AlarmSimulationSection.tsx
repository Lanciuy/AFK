// Komponen panel simulasi/dering alarm aktif, tantangan bangun, dan tombol snooze

import { Ionicons } from "@expo/vector-icons";
import React, { useEffect } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import MathChallengeBox from "@/components/MathChallengeBox";
import ShakeChallengeBox from "@/components/ShakeChallengeBox";
import { useTheme } from "@/context/ThemeContext";
import { detailStyles } from "@/styles/detailStyles";
import type { AlarmChallengeMode } from "@/types/alarm";
import type { MathQuestion } from "@/utils/mathChallengeUtils";
import { formatElapsedMMSS } from "@/utils/timeUtils";

interface AlarmSimulationSectionProps {
  alarmTime: string;
  alarmLabel: string;
  isSimulating: boolean;
  elapsedSeconds: number;
  challengeMode: AlarmChallengeMode;
  onSelectChallengeMode: (mode: AlarmChallengeMode) => void;
  mathQuestion: MathQuestion;
  userAnswer: string;
  challengeError: string | null;
  onChangeAnswer: (text: string) => void;
  onRefreshQuestion: () => void;
  onSubmitChallenge: () => void;
  shakeCount: number;
  targetShakes: number;
  currentGForce: number;
  isSensorAvailable: boolean | null;
  isSnooze: boolean;
  snoozeIntervalNum: number;
  snoozeTimesNum: number;
  snoozeUsedCount: number;
  snoozeBusy: boolean;
  snoozeStatus: { tone: "success" | "error"; text: string } | null;
  activeSnoozeNotifId: string | null;
  onStartSimulation: () => void;
  onSnoozeSimulation: () => void;
  onCancelSnooze: () => void;
}

export default function AlarmSimulationSection({
  alarmTime,
  alarmLabel,
  isSimulating,
  elapsedSeconds,
  challengeMode,
  onSelectChallengeMode,
  mathQuestion,
  userAnswer,
  challengeError,
  onChangeAnswer,
  onRefreshQuestion,
  onSubmitChallenge,
  shakeCount,
  targetShakes,
  currentGForce,
  isSensorAvailable,
  isSnooze,
  snoozeIntervalNum,
  snoozeTimesNum,
  snoozeUsedCount,
  snoozeBusy,
  snoozeStatus,
  activeSnoozeNotifId,
  onStartSimulation,
  onSnoozeSimulation,
  onCancelSnooze,
}: AlarmSimulationSectionProps) {
  const { theme } = useTheme();
  const pulseScale = useSharedValue(1);

  // Animasi denyut halus pada kotak waktu hanya saat alarm sedang berdering
  useEffect(() => {
    if (isSimulating) {
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.025, {
            duration: 750,
            easing: Easing.inOut(Easing.ease),
          }),
          withTiming(1, {
            duration: 750,
            easing: Easing.inOut(Easing.ease),
          })
        ),
        -1,
        false
      );
    } else {
      cancelAnimation(pulseScale);
      pulseScale.value = withTiming(1, { duration: 180 });
    }

    return () => {
      cancelAnimation(pulseScale);
    };
  }, [isSimulating, pulseScale]);

  const pulseAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  return (
    <View
      style={[
        detailStyles.sectionCard,
        {
          backgroundColor: theme.card,
          borderColor: isSimulating ? theme.primary : theme.border,
        },
      ]}
    >
      <View style={detailStyles.sectionHeader}>
        <Ionicons
          name={isSimulating ? "alarm" : "alarm-outline"}
          size={22}
          color={isSimulating ? theme.primary : theme.secondaryText}
        />
        <Text style={[detailStyles.sectionTitle, { color: theme.text }]}>
          {isSimulating
            ? `Alarm Berbunyi • ${alarmTime} (${alarmLabel})`
            : "Simulasi Dering Alarm"}
        </Text>
      </View>

      <Text
        style={[
          detailStyles.sectionDescription,
          { color: theme.secondaryText },
        ]}
      >
        {isSimulating
          ? "Selesaikan tantangan di bawah ini atau pilih Tunda (Snooze) untuk menghentikan dering alarm."
          : "Uji coba bunyi alarm secara langsung untuk memastikan volume dan nada dering berfungsi dengan baik."}
      </Text>

      <Animated.View
        style={[
          detailStyles.timerBox,
          {
            backgroundColor: theme.inputBackground,
            borderColor: isSimulating ? theme.primary : theme.border,
          },
          pulseAnimatedStyle,
        ]}
      >
        <Text
          style={[detailStyles.timerLabel, { color: theme.secondaryText }]}
        >
          {isSimulating ? "Alarm Sedang Berdering" : "Simulasi Siap"}
        </Text>
        <Text
          style={[
            detailStyles.timerValue,
            { color: isSimulating ? theme.primary : theme.mutedText },
          ]}
        >
          {formatElapsedMMSS(elapsedSeconds)}
        </Text>
      </Animated.View>

      {/* Pilihan mode tantangan untuk menghentikan dering alarm */}
      <View style={detailStyles.challengeModeRow}>
        <Pressable
          onPress={() => onSelectChallengeMode("math")}
          style={({ pressed }) => [
            detailStyles.challengeModeChip,
            {
              backgroundColor:
                challengeMode === "math"
                  ? theme.selectedBackground
                  : theme.inputBackground,
              borderColor:
                challengeMode === "math"
                  ? theme.selectedBorder
                  : theme.border,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
          accessibilityRole="radio"
          accessibilityState={{ checked: challengeMode === "math" }}
        >
          <Ionicons
            name="calculator-outline"
            size={16}
            color={
              challengeMode === "math" ? theme.primary : theme.secondaryText
            }
          />
          <Text
            style={[
              detailStyles.challengeModeText,
              {
                color:
                  challengeMode === "math"
                    ? theme.primary
                    : theme.secondaryText,
              },
            ]}
          >
            Hitung Matematika
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onSelectChallengeMode("shake")}
          style={({ pressed }) => [
            detailStyles.challengeModeChip,
            {
              backgroundColor:
                challengeMode === "shake"
                  ? theme.selectedBackground
                  : theme.inputBackground,
              borderColor:
                challengeMode === "shake"
                  ? theme.selectedBorder
                  : theme.border,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
          accessibilityRole="radio"
          accessibilityState={{ checked: challengeMode === "shake" }}
        >
          <Ionicons
            name="phone-portrait-outline"
            size={16}
            color={
              challengeMode === "shake" ? theme.primary : theme.secondaryText
            }
          />
          <Text
            style={[
              detailStyles.challengeModeText,
              {
                color:
                  challengeMode === "shake"
                    ? theme.primary
                    : theme.secondaryText,
              },
            ]}
          >
            Goyangkan HP
          </Text>
        </Pressable>
      </View>

      {/* Tantangan aktif saat berdering, atau tombol mulai simulasi */}
      {isSimulating ? (
        <>
          {challengeMode === "shake" ? (
            <ShakeChallengeBox
              shakeCount={shakeCount}
              targetShakes={targetShakes}
              currentGForce={currentGForce}
              isSensorAvailable={isSensorAvailable}
              onSwitchToMath={() => onSelectChallengeMode("math")}
            />
          ) : (
            <MathChallengeBox
              question={mathQuestion}
              userAnswer={userAnswer}
              errorMessage={challengeError}
              onChangeAnswer={onChangeAnswer}
              onRefreshQuestion={onRefreshQuestion}
              onSubmitChallenge={onSubmitChallenge}
            />
          )}

          {isSnooze && snoozeUsedCount < snoozeTimesNum ? (
            <Pressable
              onPress={onSnoozeSimulation}
              disabled={snoozeBusy}
              style={({ pressed }) => [
                detailStyles.snoozeActionButton,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.border,
                  opacity: pressed || snoozeBusy ? 0.78 : 1,
                },
              ]}
              accessibilityRole="button"
            >
              {snoozeBusy ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <Ionicons name="bed-outline" size={18} color={theme.text} />
              )}
              <Text style={[detailStyles.navButtonText, { color: theme.text }]}>
                Tunda {snoozeIntervalNum} Menit (Sisa{" "}
                {snoozeTimesNum - snoozeUsedCount}×)
              </Text>
            </Pressable>
          ) : null}
        </>
      ) : (
        <>
          {snoozeStatus ? (
            <View
              style={[
                detailStyles.snoozeBanner,
                {
                  backgroundColor:
                    snoozeStatus.tone === "success"
                      ? "rgba(16, 185, 129, 0.12)"
                      : "rgba(239, 68, 68, 0.12)",
                  borderColor:
                    snoozeStatus.tone === "success"
                      ? "rgba(16, 185, 129, 0.35)"
                      : "rgba(239, 68, 68, 0.35)",
                },
              ]}
            >
              <Ionicons
                name={
                  snoozeStatus.tone === "success"
                    ? "time-outline"
                    : "alert-circle"
                }
                size={16}
                color={
                  snoozeStatus.tone === "success" ? "#10b981" : "#ef4444"
                }
              />
              <Text
                style={[
                  detailStyles.sectionDescription,
                  {
                    flex: 1,
                    fontSize: 12,
                    fontWeight: "600",
                    color:
                      snoozeStatus.tone === "success" ? "#10b981" : "#ef4444",
                  },
                ]}
              >
                {snoozeStatus.text}
              </Text>
            </View>
          ) : null}

          {activeSnoozeNotifId ? (
            <Pressable
              onPress={onCancelSnooze}
              disabled={snoozeBusy}
              style={({ pressed }) => [
                detailStyles.snoozeActionButton,
                {
                  borderColor: "rgba(239, 68, 68, 0.45)",
                  backgroundColor: "rgba(239, 68, 68, 0.08)",
                  opacity: pressed || snoozeBusy ? 0.8 : 1,
                },
              ]}
              accessibilityRole="button"
            >
              <Ionicons
                name="close-circle-outline"
                size={18}
                color="#ef4444"
              />
              <Text style={[detailStyles.navButtonText, { color: "#ef4444" }]}>
                Batalkan Tunda
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={onStartSimulation}
            style={({ pressed }) => [
              detailStyles.simulateButton,
              {
                backgroundColor: "#10b981",
                minHeight: 44,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
            accessibilityRole="button"
          >
            <Ionicons name="play-circle-outline" size={20} color="#ffffff" />
            <Text style={detailStyles.simulateButtonText}>
              Tes Bunyikan Alarm Sekarang
            </Text>
          </Pressable>
        </>
      )}
    </View>
  );
}
