// Komponen tantangan goyangkan perangkat berbasis Accelerometer (expo-sensors) untuk mematikan dering alarm

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { detailStyles } from "@/styles/detailStyles";

interface ShakeChallengeBoxProps {
  shakeCount: number;
  targetShakes: number;
  currentGForce: number;
  isSensorAvailable: boolean | null;
  onSwitchToMath: () => void;
}

export default function ShakeChallengeBox({
  shakeCount,
  targetShakes,
  currentGForce,
  isSensorAvailable,
  onSwitchToMath,
}: ShakeChallengeBoxProps) {
  const { theme } = useTheme();
  const progressRatio = Math.min(1, shakeCount / Math.max(1, targetShakes));
  const progressPercent = Math.round(progressRatio * 100);

  return (
    <View
      style={[
        detailStyles.challengeContainer,
        {
          backgroundColor: theme.selectedBackground,
          borderColor: theme.selectedBorder,
        },
      ]}
    >
      {/* Header kartu tantangan sensor gerak */}
      <View style={detailStyles.challengeHeaderRow}>
        <View style={detailStyles.challengeTitleRow}>
          <Ionicons
            name="phone-portrait-outline"
            size={18}
            color={theme.primary}
          />
          <Text style={[detailStyles.challengeTitle, { color: theme.primary }]}>
            Tantangan Goyangkan Perangkat
          </Text>
        </View>
      </View>

      {isSensorAvailable === false ? (
        <>
          {/* Fallback saat perangkat atau browser Web tidak menyediakan sensor akselerometer */}
          <View
            style={[
              detailStyles.challengeErrorBox,
              {
                backgroundColor: "rgba(239, 68, 68, 0.12)",
                borderColor: "rgba(239, 68, 68, 0.35)",
              },
            ]}
          >
            <Ionicons name="alert-circle" size={18} color="#ef4444" />
            <Text
              style={[detailStyles.challengeErrorText, { color: "#ef4444" }]}
            >
              Sensor akselerometer tidak tersedia di perangkat atau browser ini.
              Gunakan Tantangan Matematika untuk mematikan alarm.
            </Text>
          </View>

          <Pressable
            onPress={onSwitchToMath}
            style={[
              detailStyles.simulateButton,
              { backgroundColor: theme.primary, minHeight: 44 },
            ]}
            accessibilityRole="button"
          >
            <Ionicons name="calculator-outline" size={18} color="#ffffff" />
            <Text style={detailStyles.simulateButtonText}>
              Beralih ke Tantangan Matematika
            </Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text
            style={[
              detailStyles.challengeSubtitle,
              { color: theme.secondaryText },
            ]}
          >
            Goyangkan perangkat dengan tegas sebanyak {targetShakes} kali untuk
            menghentikan dering alarm secara otomatis.
          </Text>

          {/* Indikator jumlah goyangan, kekuatan G-force, dan progress bar */}
          <View
            style={[
              detailStyles.shakeMeterCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={detailStyles.shakeCountRow}>
              <Text
                style={[detailStyles.shakeCountValue, { color: theme.text }]}
              >
                {shakeCount} / {targetShakes}
              </Text>
              <Text
                style={[
                  detailStyles.shakeForceText,
                  {
                    color:
                      currentGForce >= 1.75
                        ? "#10b981"
                        : theme.secondaryText,
                  },
                ]}
              >
                Gaya Gerak: {currentGForce.toFixed(2)} g
              </Text>
            </View>

            <View
              style={[
                detailStyles.shakeProgressTrack,
                { backgroundColor: theme.inputBackground },
              ]}
            >
              <View
                style={[
                  detailStyles.shakeProgressFill,
                  {
                    width: `${progressPercent}%`,
                    backgroundColor:
                      progressPercent >= 70 ? "#10b981" : theme.primary,
                  },
                ]}
              />
            </View>

            <Text
              style={[detailStyles.challengeSubtitle, { color: theme.mutedText }]}
            >
              {isSensorAvailable === null
                ? "Menginisialisasi sensor akselerometer..."
                : `Progres selesai: ${progressPercent}% (ambang deteksi 1.75 g)`}
            </Text>
          </View>
        </>
      )}
    </View>
  );
}
