// Komponen kartu alarm 2 baris yang bersih, responsif, dan dilengkapi sakelar Switch native

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Alert,
  GestureResponderEvent,
  Platform,
  Pressable,
  Switch,
  Text,
  View,
} from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { homeStyles } from "@/styles/homeStyles";
import type { AlarmItem } from "@/types/alarm";
import { calculateRemainingTime } from "@/utils/timeUtils";

interface AlarmCardProps {
  item: AlarmItem;
  minuteTick?: number;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (item: AlarmItem) => void;
  onInspect?: (item: AlarmItem) => void;
}

function AlarmCard({
  item,
  minuteTick,
  onToggle,
  onDelete,
  onEdit,
  onInspect,
}: AlarmCardProps) {
  const { theme, isDarkMode } = useTheme();
  const remainingLabel =
    minuteTick !== undefined
      ? calculateRemainingTime(item.time, item.schedule)
      : calculateRemainingTime(item.time, item.schedule);

  const handleCardPress = () => {
    if (onInspect) {
      onInspect(item);
    } else {
      onEdit(item);
    }
  };

  const handleEditPress = (event: GestureResponderEvent) => {
    event.stopPropagation();
    onEdit(item);
  };

  const handleDeletePress = (event: GestureResponderEvent) => {
    event.stopPropagation();

    const confirmMessage = `Hapus alarm "${item.label}" (${item.time})?`;
    if (Platform.OS === "web") {
      const confirmed =
        typeof globalThis.confirm === "function"
          ? globalThis.confirm(confirmMessage)
          : true;
      if (confirmed) {
        onDelete(item.id);
      }
      return;
    }

    Alert.alert("Hapus Alarm", confirmMessage, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => onDelete(item.id),
      },
    ]);
  };

  const thumbColor = item.isActive
    ? theme.primary
    : isDarkMode
      ? "#64748b"
      : "#f1f5f9";
  const webSwitchProps =
    Platform.OS === "web" ? { activeThumbColor: thumbColor } : {};

  return (
    <Pressable
      onPress={handleCardPress}
      accessibilityRole="button"
      accessibilityLabel={`Lihat detail alarm ${item.time}, ${item.label}`}
      style={({ pressed }) => [
        homeStyles.alarmCard,
        {
          backgroundColor: theme.card,
          borderColor: item.isActive ? theme.primary : theme.border,
          opacity: pressed ? 0.88 : item.isActive ? 1 : 0.72,
        },
      ]}
    >
      {/* Baris atas: label + jam besar di kiri, Switch aktif/nonaktif di kanan */}
      <View style={homeStyles.alarmCardTopRow}>
        <View style={{ flex: 1 }}>
          <Text
            numberOfLines={1}
            selectable={false}
            style={[homeStyles.labelText, { color: theme.mutedText }]}
          >
            {item.label}
          </Text>
          <Text
            selectable={false}
            style={[homeStyles.timeText, { color: theme.text }]}
          >
            {item.time}
          </Text>
        </View>

        <Pressable
          onPress={(event) => event.stopPropagation()}
          hitSlop={4}
        >
          <Switch
            value={item.isActive}
            onValueChange={() => onToggle(item.id)}
            trackColor={{
              false: isDarkMode ? "#334155" : "#cbd5e1",
              true: isDarkMode ? "#7f1d1d" : "#fecaca",
            }}
            thumbColor={thumbColor}
            {...webSwitchProps}
            accessibilityLabel={`Aktifkan atau nonaktifkan alarm ${item.time}`}
          />
        </Pressable>
      </View>

      {/* Baris bawah: metadata jadwal/nada dering + sisa waktu di kiri, tombol Edit & Hapus di kanan */}
      <View
        style={[
          homeStyles.alarmCardBottomRow,
          { borderTopColor: theme.border },
        ]}
      >
        <View style={homeStyles.alarmMetaGroup}>
          <View style={homeStyles.scheduleMetaRow}>
            <Ionicons
              name="musical-notes-outline"
              size={13}
              color={theme.subtleText}
            />
            <Text
              numberOfLines={1}
              selectable={false}
              style={[homeStyles.scheduleText, { color: theme.secondaryText }]}
            >
              {item.schedule} • {item.ringtone}
            </Text>
          </View>

          <View style={homeStyles.badgeMetaRow}>
            {item.isActive ? (
              <Text
                selectable={false}
                style={[homeStyles.remainingTimeText, { color: theme.primary }]}
              >
                Aktif • {remainingLabel}
              </Text>
            ) : (
              <Text
                selectable={false}
                style={[homeStyles.snoozeSummary, { color: theme.subtleText }]}
              >
                Nonaktif
              </Text>
            )}

            {item.snoozeEnabled ? (
              <Text
                selectable={false}
                style={[homeStyles.snoozeSummary, { color: theme.mutedText }]}
              >
                • Snooze {item.snoozeInterval}m × {item.snoozeTimes}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={homeStyles.cardActionsRow}>
          <Pressable
            onPress={handleEditPress}
            style={({ pressed }) => [
              homeStyles.cardActionPill,
              {
                backgroundColor: theme.inputBackground,
                borderColor: theme.border,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Edit alarm ${item.time}`}
          >
            <Ionicons
              name="create-outline"
              size={17}
              color={theme.secondaryText}
            />
          </Pressable>

          <Pressable
            onPress={handleDeletePress}
            style={({ pressed }) => [
              homeStyles.cardActionPill,
              {
                backgroundColor: "rgba(239, 68, 68, 0.08)",
                borderColor: "rgba(239, 68, 68, 0.25)",
                opacity: pressed ? 0.72 : 1,
              },
            ]}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Hapus alarm ${item.time}`}
          >
            <Ionicons name="trash-outline" size={17} color="#ef4444" />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

export default React.memo(AlarmCard);
