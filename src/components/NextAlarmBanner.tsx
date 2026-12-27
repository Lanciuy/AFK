// Komponen banner ringkasan alarm aktif terdekat di bagian atas layar beranda

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { homeStyles } from "@/styles/homeStyles";
import type { AlarmItem } from "@/types/alarm";
import {
  calculateRemainingTime,
  computeNextAlarmDate,
} from "@/utils/timeUtils";

interface NextAlarmBannerProps {
  alarms: AlarmItem[];
  minuteTick: number;
  onInspectAlarm: (item: AlarmItem) => void;
}

function NextAlarmBanner({
  alarms,
  minuteTick,
  onInspectAlarm,
}: NextAlarmBannerProps) {
  const { theme } = useTheme();

  // Hitung ulang alarm aktif terdekat hanya setiap menit berganti (bukan tiap detik)
  const referenceNow = minuteTick >= 0 ? new Date() : new Date();
  const activeAlarms = alarms.filter((item) => item.isActive);

  let nextAlarm: AlarmItem | null = null;
  let soonestTimestamp = Number.POSITIVE_INFINITY;

  for (const alarm of activeAlarms) {
    const candidateMs = computeNextAlarmDate(
      alarm.time,
      alarm.schedule,
      referenceNow
    ).getTime();
    if (candidateMs < soonestTimestamp) {
      soonestTimestamp = candidateMs;
      nextAlarm = alarm;
    }
  }

  if (!nextAlarm) {
    return (
      <View
        style={[
          homeStyles.nextAlarmEmptyCard,
          {
            backgroundColor: theme.card,
            borderColor: theme.border,
          },
        ]}
      >
        <Ionicons
          name="moon-outline"
          size={20}
          color={theme.mutedText}
        />
        <View style={{ flex: 1 }}>
          <Text
            style={[homeStyles.nextAlarmEmptyTitle, { color: theme.text }]}
          >
            Semua alarm sedang nonaktif
          </Text>
          <Text
            style={[
              homeStyles.nextAlarmEmptySubtitle,
              { color: theme.mutedText },
            ]}
          >
            Aktifkan alarm atau tekan + untuk membuat jadwal baru
          </Text>
        </View>
      </View>
    );
  }

  const remainingLabel =
    minuteTick >= 0
      ? calculateRemainingTime(nextAlarm.time, nextAlarm.schedule)
      : calculateRemainingTime(nextAlarm.time, nextAlarm.schedule);

  return (
    <Pressable
      onPress={() => onInspectAlarm(nextAlarm)}
      style={({ pressed }) => [
        homeStyles.nextAlarmCard,
        {
          backgroundColor: theme.selectedBackground,
          borderColor: theme.selectedBorder,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Alarm berikutnya ${nextAlarm.time}, ${nextAlarm.label}`}
    >
      <View style={homeStyles.nextAlarmTopRow}>
        <View style={homeStyles.nextAlarmKickerRow}>
          <Ionicons name="alarm" size={14} color={theme.primary} />
          <Text
            style={[homeStyles.nextAlarmKicker, { color: theme.primary }]}
          >
            Alarm Berikutnya
          </Text>
        </View>
        <View
          style={[
            homeStyles.nextAlarmCountdownPill,
            { backgroundColor: theme.primary },
          ]}
        >
          <Text style={homeStyles.nextAlarmCountdownText}>
            {remainingLabel}
          </Text>
        </View>
      </View>

      <View style={homeStyles.nextAlarmMainRow}>
        <View style={homeStyles.nextAlarmTextGroup}>
          <Text style={[homeStyles.nextAlarmTime, { color: theme.text }]}>
            {nextAlarm.time}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              homeStyles.nextAlarmMeta,
              { color: theme.secondaryText },
            ]}
          >
            {nextAlarm.label} • {nextAlarm.schedule}
          </Text>
        </View>
        <Ionicons
          name="chevron-forward-circle"
          size={24}
          color={theme.primary}
        />
      </View>
    </Pressable>
  );
}

export default React.memo(NextAlarmBanner);
