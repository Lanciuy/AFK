// Komponen tombol lonceng notifikasi terisolasi agar pembaruan antrean tidak me-render ulang seluruh Beranda

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Pressable, Text } from "react-native";
import { useNotifications } from "@/context/NotificationContext";
import { homeStyles } from "@/styles/homeStyles";

function NotificationBellButton() {
  const { scheduledNotifications } = useNotifications();
  const count = scheduledNotifications.length;

  return (
    <Pressable
      onPress={() => router.push("/notifications")}
      style={({ pressed }) => [
        homeStyles.notificationHeaderButton,
        { opacity: pressed ? 0.78 : 1 },
      ]}
      accessibilityRole="button"
      accessibilityLabel="Buka Pusat Notifikasi"
      hitSlop={4}
    >
      <Ionicons name="notifications-outline" size={18} color="#ffffff" />
      {count > 0 ? (
        <Text style={homeStyles.notificationBadgeText}>{count}</Text>
      ) : null}
    </Pressable>
  );
}

export default React.memo(NotificationBellButton);
