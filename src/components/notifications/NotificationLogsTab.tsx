// Tab 4 Pusat Notifikasi: status 3 listener siklus hidup, uji deep-link, dan riwayat payload

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { notificationStyles } from "@/styles/notificationStyles";
import type {
  NotificationLifecycleState,
  NotificationLogEntry,
} from "@/types/notification";

// Warna dan label Bahasa Indonesia untuk setiap status siklus hidup notifikasi
function getLifecycleBadgeMeta(lifecycle: NotificationLifecycleState): {
  label: string;
  color: string;
  bg: string;
} {
  if (lifecycle === "cold-start") {
    return {
      label: "Cold-Start",
      color: "#ef4444",
      bg: "rgba(239, 68, 68, 0.14)",
    };
  }
  if (lifecycle === "background-tap") {
    return {
      label: "Ketuk / Latar Belakang",
      color: "#10b981",
      bg: "rgba(16, 185, 129, 0.14)",
    };
  }
  return {
    label: "Foreground",
    color: "#3b82f6",
    bg: "rgba(59, 130, 246, 0.14)",
  };
}

interface NotificationLogsTabProps {
  isLocalBusy: boolean;
  notificationLogs: NotificationLogEntry[];
  onScheduleDeepLinkTest: () => void;
  onClearLogs: () => void;
}

export default function NotificationLogsTab({
  isLocalBusy,
  notificationLogs,
  onScheduleDeepLinkTest,
  onClearLogs,
}: NotificationLogsTabProps) {
  const { theme } = useTheme();

  return (
    <>
      <View
        style={[
          notificationStyles.sectionCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={notificationStyles.sectionTitleRow}>
          <Ionicons
            name="git-branch-outline"
            size={20}
            color={theme.primary}
          />
          <Text
            style={[notificationStyles.sectionTitle, { color: theme.text }]}
          >
            Pendengar Siklus Hidup Aktif
          </Text>
        </View>
        <Text
          style={[
            notificationStyles.sectionDescription,
            { color: theme.secondaryText },
          ]}
        >
          Ketiga listener terdaftar secara global di root layout dan dibersihkan
          dengan <Text style={{ fontWeight: "700" }}>.remove()</Text> untuk
          mencegah kebocoran memori.
        </Text>

        <View style={notificationStyles.lifecycleGrid}>
          <View
            style={[
              notificationStyles.lifecyclePill,
              {
                backgroundColor: "rgba(59, 130, 246, 0.12)",
                borderColor: "rgba(59, 130, 246, 0.35)",
              },
            ]}
          >
            <Ionicons name="eye-outline" size={14} color="#3b82f6" />
            <Text
              style={[
                notificationStyles.lifecyclePillText,
                { color: "#3b82f6" },
              ]}
            >
              Foreground
            </Text>
          </View>

          <View
            style={[
              notificationStyles.lifecyclePill,
              {
                backgroundColor: "rgba(16, 185, 129, 0.12)",
                borderColor: "rgba(16, 185, 129, 0.35)",
              },
            ]}
          >
            <Ionicons name="hand-left-outline" size={14} color="#10b981" />
            <Text
              style={[
                notificationStyles.lifecyclePillText,
                { color: "#10b981" },
              ]}
            >
              Background / Tap
            </Text>
          </View>

          <View
            style={[
              notificationStyles.lifecyclePill,
              {
                backgroundColor: "rgba(239, 68, 68, 0.12)",
                borderColor: "rgba(239, 68, 68, 0.35)",
              },
            ]}
          >
            <Ionicons name="power-outline" size={14} color="#ef4444" />
            <Text
              style={[
                notificationStyles.lifecyclePillText,
                { color: "#ef4444" },
              ]}
            >
              Cold-Start
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onScheduleDeepLinkTest}
          disabled={isLocalBusy}
          style={({ pressed }) => [
            notificationStyles.primaryButton,
            {
              backgroundColor: "#10b981",
              opacity: pressed || isLocalBusy ? 0.8 : 1,
            },
          ]}
          accessibilityRole="button"
        >
          <Ionicons name="navigate-outline" size={18} color="#ffffff" />
          <Text style={notificationStyles.primaryButtonText}>
            Jadwalkan Uji Deep-Link (3 Detik → Detail Alarm)
          </Text>
        </Pressable>
        <Text
          style={[
            notificationStyles.sectionDescription,
            { color: theme.mutedText, fontSize: 12 },
          ]}
        >
          Setelah menekan tombol, Anda dapat tetap di layar (Foreground),
          minimize aplikasi (Background Tap), atau tutup aplikasi lalu ketuk
          banner (Cold-Start).
        </Text>
      </View>

      <View
        style={[
          notificationStyles.sectionCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={notificationStyles.sectionHeaderRow}>
          <Text
            style={[notificationStyles.sectionTitle, { color: theme.text }]}
          >
            Riwayat Payload ({notificationLogs.length})
          </Text>
          {notificationLogs.length > 0 ? (
            <Pressable
              onPress={onClearLogs}
              style={({ pressed }) => [
                notificationStyles.dangerOutlineButton,
                {
                  minHeight: 36,
                  paddingVertical: 6,
                  paddingHorizontal: 10,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
              accessibilityRole="button"
            >
              <Text
                style={[
                  notificationStyles.dangerOutlineButtonText,
                  { fontSize: 12 },
                ]}
              >
                Bersihkan Log
              </Text>
            </Pressable>
          ) : null}
        </View>

        {notificationLogs.length === 0 ? (
          <View style={notificationStyles.emptyStateBox}>
            <Ionicons
              name="document-text-outline"
              size={36}
              color={theme.subtleText}
            />
            <Text
              style={[
                notificationStyles.emptyStateTitle,
                { color: theme.text },
              ]}
            >
              Belum ada event notifikasi
            </Text>
            <Text
              style={[
                notificationStyles.emptyStateSubtitle,
                { color: theme.mutedText },
              ]}
            >
              Kirim notifikasi instan, terjadwal, atau push jarak jauh untuk
              melihat payload dan rute tujuan secara real-time.
            </Text>
          </View>
        ) : (
          notificationLogs.map((log) => {
            const badge = getLifecycleBadgeMeta(log.lifecycle);
            return (
              <View
                key={log.id}
                style={[
                  notificationStyles.listItemCard,
                  {
                    backgroundColor: theme.inputBackground,
                    borderColor: theme.border,
                  },
                ]}
              >
                <View style={notificationStyles.listItemMetaRow}>
                  <View
                    style={[
                      notificationStyles.metaPill,
                      { backgroundColor: badge.bg },
                    ]}
                  >
                    <Text
                      style={[
                        notificationStyles.metaPillText,
                        { color: badge.color },
                      ]}
                    >
                      {badge.label}
                    </Text>
                  </View>
                  <Text
                    style={[
                      notificationStyles.codeText,
                      { color: theme.mutedText },
                    ]}
                  >
                    {log.receivedAt} → {log.targetScreen}
                  </Text>
                </View>
                <Text
                  style={[
                    notificationStyles.listItemTitle,
                    { color: theme.text },
                  ]}
                >
                  {log.title}
                </Text>
                {log.body ? (
                  <Text
                    style={[
                      notificationStyles.listItemBody,
                      { color: theme.secondaryText },
                    ]}
                  >
                    {log.body}
                  </Text>
                ) : null}
                <View
                  style={[
                    notificationStyles.codeBox,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                      padding: 8,
                    },
                  ]}
                >
                  <Text
                    selectable
                    style={[
                      notificationStyles.codeText,
                      { color: theme.secondaryText, fontSize: 11 },
                    ]}
                  >
                    {JSON.stringify(log.data, null, 2)}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </View>
    </>
  );
}
