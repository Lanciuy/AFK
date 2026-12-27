// Tab 1 Pusat Notifikasi: pemicu lokal instan, tertunda, harian berulang, dan manajemen antrean terjadwal

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { notificationStyles } from "@/styles/notificationStyles";
import type { ScheduledNotificationSummary } from "@/types/notification";

interface LocalNotificationsTabProps {
  isLocalBusy: boolean;
  dailyHour: string;
  dailyMinute: string;
  setDailyHour: (value: string) => void;
  setDailyMinute: (value: string) => void;
  lastScheduledId: string | null;
  scheduledNotifications: ScheduledNotificationSummary[];
  onTriggerInstant: () => void;
  onScheduleDelayed: (seconds?: number) => void;
  onScheduleDaily: () => void;
  onRefreshScheduled: () => void;
  onCancelById: (notificationId: string) => void;
  onClearAll: () => void;
}

export default function LocalNotificationsTab({
  isLocalBusy,
  dailyHour,
  dailyMinute,
  setDailyHour,
  setDailyMinute,
  lastScheduledId,
  scheduledNotifications,
  onTriggerInstant,
  onScheduleDelayed,
  onScheduleDaily,
  onRefreshScheduled,
  onCancelById,
  onClearAll,
}: LocalNotificationsTabProps) {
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
            name="notifications-outline"
            size={20}
            color={theme.primary}
          />
          <Text
            style={[notificationStyles.sectionTitle, { color: theme.text }]}
          >
            Pemicu Instan &amp; Tertunda
          </Text>
        </View>
        <Text
          style={[
            notificationStyles.sectionDescription,
            { color: theme.secondaryText },
          ]}
        >
          Notifikasi lokal bekerja 100% offline. Banner tetap muncul saat
          aplikasi aktif berkat konfigurasi{" "}
          <Text style={{ fontWeight: "700" }}>setNotificationHandler</Text>.
        </Text>

        <View style={notificationStyles.buttonStack}>
          <Pressable
            onPress={onTriggerInstant}
            disabled={isLocalBusy}
            style={({ pressed }) => [
              notificationStyles.primaryButton,
              {
                backgroundColor: theme.primary,
                opacity: pressed || isLocalBusy ? 0.8 : 1,
              },
            ]}
            accessibilityRole="button"
          >
            {isLocalBusy ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Ionicons name="flash-outline" size={18} color="#ffffff" />
            )}
            <Text style={notificationStyles.primaryButtonText}>
              Kirim Notifikasi Instan
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onScheduleDelayed(5)}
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
            <Ionicons name="timer-outline" size={18} color="#ffffff" />
            <Text style={notificationStyles.primaryButtonText}>
              Jadwalkan Pengingat 5 Detik
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Pengingat Harian Berulang (DAILY trigger) */}
      <View
        style={[
          notificationStyles.sectionCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={notificationStyles.sectionTitleRow}>
          <Ionicons name="repeat-outline" size={20} color={theme.primary} />
          <Text
            style={[notificationStyles.sectionTitle, { color: theme.text }]}
          >
            Pengingat Harian Berulang
          </Text>
        </View>
        <Text
          style={[
            notificationStyles.sectionDescription,
            { color: theme.secondaryText },
          ]}
        >
          Menjadwalkan notifikasi harian pada jam dan menit tertentu menggunakan
          pemicu{" "}
          <Text style={{ fontWeight: "700" }}>
            SchedulableTriggerInputTypes.DAILY
          </Text>
          .
        </Text>

        <View style={notificationStyles.timeInputRow}>
          <View style={notificationStyles.timeInputGroup}>
            <Text
              style={[
                notificationStyles.inputLabel,
                { color: theme.mutedText },
              ]}
            >
              Jam (00–23)
            </Text>
            <TextInput
              value={dailyHour}
              onChangeText={(text) =>
                setDailyHour(text.replace(/[^0-9]/g, "").slice(0, 2))
              }
              keyboardType="number-pad"
              maxLength={2}
              placeholder="07"
              placeholderTextColor={theme.subtleText}
              style={[
                notificationStyles.timeInput,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
              accessibilityLabel="Jam pengingat harian"
            />
          </View>

          <Text
            style={[
              notificationStyles.timeColon,
              { color: theme.secondaryText },
            ]}
          >
            :
          </Text>

          <View style={notificationStyles.timeInputGroup}>
            <Text
              style={[
                notificationStyles.inputLabel,
                { color: theme.mutedText },
              ]}
            >
              Menit (00–59)
            </Text>
            <TextInput
              value={dailyMinute}
              onChangeText={(text) =>
                setDailyMinute(text.replace(/[^0-9]/g, "").slice(0, 2))
              }
              keyboardType="number-pad"
              maxLength={2}
              placeholder="00"
              placeholderTextColor={theme.subtleText}
              style={[
                notificationStyles.timeInput,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
              accessibilityLabel="Menit pengingat harian"
            />
          </View>
        </View>

        <Pressable
          onPress={onScheduleDaily}
          disabled={isLocalBusy}
          style={({ pressed }) => [
            notificationStyles.secondaryButton,
            {
              backgroundColor: theme.selectedBackground,
              borderColor: theme.selectedBorder,
              opacity: pressed || isLocalBusy ? 0.8 : 1,
            },
          ]}
          accessibilityRole="button"
        >
          <Ionicons name="calendar-outline" size={18} color={theme.primary} />
          <Text
            style={[
              notificationStyles.secondaryButtonText,
              { color: theme.primary },
            ]}
          >
            Jadwalkan Alarm Harian
          </Text>
        </Pressable>
      </View>

      {/* Antrean Terjadwal & Pembatalan Spesifik */}
      <View
        style={[
          notificationStyles.sectionCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={notificationStyles.sectionHeaderRow}>
          <View style={notificationStyles.sectionTitleRow}>
            <Ionicons name="list-outline" size={20} color={theme.primary} />
            <Text
              style={[notificationStyles.sectionTitle, { color: theme.text }]}
            >
              Antrean Terjadwal ({scheduledNotifications.length})
            </Text>
          </View>

          <Pressable
            onPress={onRefreshScheduled}
            hitSlop={8}
            style={({ pressed }) => ({
              minWidth: 44,
              minHeight: 44,
              alignItems: "center",
              justifyContent: "center",
              opacity: pressed ? 0.7 : 1,
            })}
            accessibilityRole="button"
            accessibilityLabel="Muat ulang daftar notifikasi terjadwal"
          >
            <Ionicons name="refresh" size={18} color={theme.secondaryText} />
          </Pressable>
        </View>

        {lastScheduledId ? (
          <View
            style={[
              notificationStyles.listItemCard,
              {
                backgroundColor: theme.selectedBackground,
                borderColor: theme.selectedBorder,
              },
            ]}
          >
            <Text
              style={[
                notificationStyles.inputLabel,
                { color: theme.primary },
              ]}
            >
              ID Terjadwal Terakhir
            </Text>
            <Text
              selectable
              style={[notificationStyles.codeText, { color: theme.text }]}
            >
              {lastScheduledId}
            </Text>
            <Pressable
              onPress={() => onCancelById(lastScheduledId)}
              disabled={isLocalBusy}
              style={({ pressed }) => [
                notificationStyles.dangerOutlineButton,
                { opacity: pressed || isLocalBusy ? 0.8 : 1 },
              ]}
              accessibilityRole="button"
            >
              <Ionicons
                name="close-circle-outline"
                size={17}
                color="#ef4444"
              />
              <Text style={notificationStyles.dangerOutlineButtonText}>
                Batalkan ID Terakhir
              </Text>
            </Pressable>
          </View>
        ) : null}

        {scheduledNotifications.length === 0 ? (
          <View style={notificationStyles.emptyStateBox}>
            <Ionicons
              name="checkmark-done-circle-outline"
              size={36}
              color={theme.subtleText}
            />
            <Text
              style={[
                notificationStyles.emptyStateTitle,
                { color: theme.text },
              ]}
            >
              Tidak ada antrean terjadwal
            </Text>
            <Text
              style={[
                notificationStyles.emptyStateSubtitle,
                { color: theme.mutedText },
              ]}
            >
              Jadwalkan pengingat 5 detik, alarm harian, atau aktifkan alarm di
              beranda.
            </Text>
          </View>
        ) : (
          scheduledNotifications.map((item) => (
            <View
              key={item.identifier}
              style={[
                notificationStyles.listItemCard,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={notificationStyles.listItemHeader}>
                <Text
                  style={[
                    notificationStyles.listItemTitle,
                    { color: theme.text },
                  ]}
                >
                  {item.title}
                </Text>
                <View
                  style={[
                    notificationStyles.metaPill,
                    { backgroundColor: theme.selectedBackground },
                  ]}
                >
                  <Text
                    style={[
                      notificationStyles.metaPillText,
                      { color: theme.primary },
                    ]}
                  >
                    {item.triggerSummary}
                  </Text>
                </View>
              </View>
              {item.body ? (
                <Text
                  style={[
                    notificationStyles.listItemBody,
                    { color: theme.secondaryText },
                  ]}
                >
                  {item.body}
                </Text>
              ) : null}
              <View style={notificationStyles.listItemMetaRow}>
                <Text
                  selectable
                  numberOfLines={1}
                  style={[
                    notificationStyles.codeText,
                    { color: theme.mutedText, flex: 1 },
                  ]}
                >
                  ID: {item.identifier}
                </Text>
                <Pressable
                  onPress={() => onCancelById(item.identifier)}
                  disabled={isLocalBusy}
                  style={({ pressed }) => [
                    notificationStyles.dangerOutlineButton,
                    {
                      paddingVertical: 8,
                      opacity: pressed || isLocalBusy ? 0.8 : 1,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Batalkan notifikasi ${item.title}`}
                >
                  <Ionicons name="trash-outline" size={15} color="#ef4444" />
                  <Text
                    style={[
                      notificationStyles.dangerOutlineButtonText,
                      { fontSize: 12 },
                    ]}
                  >
                    Batalkan
                  </Text>
                </Pressable>
              </View>
            </View>
          ))
        )}

        <Pressable
          onPress={onClearAll}
          disabled={isLocalBusy}
          style={({ pressed }) => [
            notificationStyles.dangerOutlineButton,
            { opacity: pressed || isLocalBusy ? 0.8 : 1 },
          ]}
          accessibilityRole="button"
        >
          <Ionicons name="trash-bin-outline" size={17} color="#ef4444" />
          <Text style={notificationStyles.dangerOutlineButtonText}>
            Bersihkan Semua Notifikasi
          </Text>
        </Pressable>
      </View>
    </>
  );
}
