// Komponen pengingat notifikasi lokal cepat 5 detik di halaman detail alarm

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { detailStyles } from "@/styles/detailStyles";

interface AlarmQuickReminderSectionProps {
  quickNotifId: string | null;
  quickNotifBusy: boolean;
  quickNotifMessage: { tone: "success" | "error"; text: string } | null;
  onSchedule: () => void;
  onCancel: () => void;
}

export default function AlarmQuickReminderSection({
  quickNotifId,
  quickNotifBusy,
  quickNotifMessage,
  onSchedule,
  onCancel,
}: AlarmQuickReminderSectionProps) {
  const { theme } = useTheme();

  return (
    <View
      style={[
        detailStyles.sectionCard,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
        },
      ]}
    >
      <View style={detailStyles.sectionHeader}>
        <Ionicons
          name="notifications-outline"
          size={20}
          color={theme.primary}
        />
        <Text style={[detailStyles.sectionTitle, { color: theme.text }]}>
          Uji Notifikasi Lokal Alarm
        </Text>
      </View>
      <Text
        style={[
          detailStyles.sectionDescription,
          { color: theme.secondaryText },
        ]}
      >
        Jadwalkan pengingat 5 detik untuk alarm ini. Ketuk banner saat muncul
        untuk menguji perutean kembali ke layar detail.
      </Text>
      <Pressable
        onPress={onSchedule}
        disabled={quickNotifBusy}
        style={({ pressed }) => [
          detailStyles.simulateButton,
          {
            backgroundColor: theme.primary,
            minHeight: 44,
            opacity: pressed || quickNotifBusy ? 0.8 : 1,
          },
        ]}
        accessibilityRole="button"
      >
        {quickNotifBusy ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <Ionicons name="timer-outline" size={18} color="#ffffff" />
        )}
        <Text style={detailStyles.simulateButtonText}>
          Jadwalkan Pengingat Notifikasi (5 Detik)
        </Text>
      </Pressable>

      {quickNotifId ? (
        <Pressable
          onPress={onCancel}
          disabled={quickNotifBusy}
          style={({ pressed }) => [
            detailStyles.navActionButton,
            {
              borderColor: "rgba(239, 68, 68, 0.45)",
              backgroundColor: "rgba(239, 68, 68, 0.08)",
              minHeight: 44,
              opacity: pressed || quickNotifBusy ? 0.8 : 1,
            },
          ]}
          accessibilityRole="button"
        >
          <Ionicons name="close-circle-outline" size={18} color="#ef4444" />
          <Text style={[detailStyles.navButtonText, { color: "#ef4444" }]}>
            Batalkan Pengingat (ID: {quickNotifId.slice(0, 10)}...)
          </Text>
        </Pressable>
      ) : null}

      {quickNotifMessage ? (
        <Text
          style={[
            detailStyles.sectionDescription,
            {
              color:
                quickNotifMessage.tone === "success" ? "#10b981" : "#ef4444",
              fontWeight: "600",
            },
          ]}
        >
          {quickNotifMessage.text}
        </Text>
      ) : null}
    </View>
  );
}
