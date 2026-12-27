// Tab 2 Pusat Notifikasi: pemeriksaan prasyarat perangkat dan pendaftaran ExponentPushToken

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { notificationStyles } from "@/styles/notificationStyles";
import type { PushRegistrationResult } from "@/types/notification";

interface PushTokenTabProps {
  pushRegistration: PushRegistrationResult | null;
  isRegisteringPush: boolean;
  isPhysicalDeviceNow: boolean;
  projectId: string | null;
  tokenCopied: boolean;
  onRegisterPushToken: () => void;
  onCopyToken: () => void;
  onOpenRemoteTab: () => void;
}

export default function PushTokenTab({
  pushRegistration,
  isRegisteringPush,
  isPhysicalDeviceNow,
  projectId,
  tokenCopied,
  onRegisterPushToken,
  onCopyToken,
  onOpenRemoteTab,
}: PushTokenTabProps) {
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
            name="hardware-chip-outline"
            size={20}
            color={theme.primary}
          />
          <Text
            style={[notificationStyles.sectionTitle, { color: theme.text }]}
          >
            Pemeriksaan Prasyarat Push
          </Text>
        </View>

        <View
          style={[
            notificationStyles.infoRow,
            { borderBottomColor: theme.border },
          ]}
        >
          <Text
            style={[
              notificationStyles.infoLabel,
              { color: theme.secondaryText },
            ]}
          >
            Perangkat Fisik (Device.isDevice)
          </Text>
          <View
            style={[
              notificationStyles.infoValueBadge,
              {
                backgroundColor: isPhysicalDeviceNow
                  ? "rgba(16, 185, 129, 0.14)"
                  : "rgba(239, 68, 68, 0.14)",
              },
            ]}
          >
            <Text
              style={[
                notificationStyles.infoValueText,
                { color: isPhysicalDeviceNow ? "#10b981" : "#ef4444" },
              ]}
            >
              {isPhysicalDeviceNow ? "Perangkat Asli" : "Emulator / Web"}
            </Text>
          </View>
        </View>

        <View
          style={[
            notificationStyles.infoRow,
            { borderBottomColor: theme.border },
          ]}
        >
          <Text
            style={[
              notificationStyles.infoLabel,
              { color: theme.secondaryText },
            ]}
          >
            Saluran Android (MAX)
          </Text>
          <View
            style={[
              notificationStyles.infoValueBadge,
              {
                backgroundColor: pushRegistration?.channelConfigured
                  ? "rgba(16, 185, 129, 0.14)"
                  : theme.inputBackground,
              },
            ]}
          >
            <Text
              style={[
                notificationStyles.infoValueText,
                {
                  color: pushRegistration?.channelConfigured
                    ? "#10b981"
                    : theme.mutedText,
                },
              ]}
            >
              {pushRegistration?.channelConfigured
                ? "Siap"
                : Platform.OS === "ios"
                  ? "Otomatis (iOS)"
                  : "Belum dicek"}
            </Text>
          </View>
        </View>

        <View
          style={[
            notificationStyles.infoRow,
            { borderBottomColor: theme.border },
          ]}
        >
          <Text
            style={[
              notificationStyles.infoLabel,
              { color: theme.secondaryText },
            ]}
          >
            Status Izin OS
          </Text>
          <View
            style={[
              notificationStyles.infoValueBadge,
              {
                backgroundColor:
                  pushRegistration?.permissionStatus === "granted"
                    ? "rgba(16, 185, 129, 0.14)"
                    : theme.inputBackground,
              },
            ]}
          >
            <Text
              style={[
                notificationStyles.infoValueText,
                {
                  color:
                    pushRegistration?.permissionStatus === "granted"
                      ? "#10b981"
                      : theme.secondaryText,
                },
              ]}
            >
              {pushRegistration?.permissionStatus ?? "Belum diminta"}
            </Text>
          </View>
        </View>

        <View style={[notificationStyles.infoRow, { borderBottomWidth: 0 }]}>
          <Text
            style={[
              notificationStyles.infoLabel,
              { color: theme.secondaryText },
            ]}
          >
            EAS Project ID
          </Text>
          <Text
            numberOfLines={1}
            style={[
              notificationStyles.codeText,
              { color: theme.text, flexShrink: 1, maxWidth: 180 },
            ]}
          >
            {projectId ?? "Tidak ditemukan"}
          </Text>
        </View>

        <Pressable
          onPress={onRegisterPushToken}
          disabled={isRegisteringPush}
          style={({ pressed }) => [
            notificationStyles.primaryButton,
            {
              backgroundColor: theme.primary,
              opacity: pressed || isRegisteringPush ? 0.8 : 1,
            },
          ]}
          accessibilityRole="button"
        >
          {isRegisteringPush ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Ionicons name="key-outline" size={18} color="#ffffff" />
          )}
          <Text style={notificationStyles.primaryButtonText}>
            {isRegisteringPush
              ? "Mendaftarkan Token..."
              : "Daftarkan & Ambil ExponentPushToken"}
          </Text>
        </Pressable>
      </View>

      <View
        style={[
          notificationStyles.sectionCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={notificationStyles.sectionTitleRow}>
          <Ionicons
            name="shield-checkmark-outline"
            size={20}
            color={pushRegistration?.token ? "#10b981" : theme.primary}
          />
          <Text
            style={[notificationStyles.sectionTitle, { color: theme.text }]}
          >
            ExponentPushToken Perangkat
          </Text>
        </View>

        {pushRegistration?.token ? (
          <>
            <View
              style={[
                notificationStyles.codeBox,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: "rgba(16, 185, 129, 0.45)",
                },
              ]}
            >
              <Text
                selectable
                style={[notificationStyles.codeText, { color: theme.text }]}
              >
                {pushRegistration.token}
              </Text>
            </View>

            <View style={notificationStyles.buttonRow}>
              <Pressable
                onPress={onCopyToken}
                style={({ pressed }) => [
                  notificationStyles.primaryButton,
                  {
                    flex: 1,
                    backgroundColor: "#10b981",
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
                accessibilityRole="button"
              >
                <Ionicons
                  name={tokenCopied ? "checkmark" : "copy-outline"}
                  size={18}
                  color="#ffffff"
                />
                <Text style={notificationStyles.primaryButtonText}>
                  {tokenCopied ? "Tersalin!" : "Salin Token"}
                </Text>
              </Pressable>

              <Pressable
                onPress={onOpenRemoteTab}
                style={({ pressed }) => [
                  notificationStyles.secondaryButton,
                  {
                    flex: 1,
                    backgroundColor: theme.selectedBackground,
                    borderColor: theme.selectedBorder,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
                accessibilityRole="button"
              >
                <Ionicons
                  name="paper-plane-outline"
                  size={16}
                  color={theme.primary}
                />
                <Text
                  style={[
                    notificationStyles.secondaryButtonText,
                    { color: theme.primary },
                  ]}
                >
                  Uji Kirim
                </Text>
              </Pressable>
            </View>
          </>
        ) : (
          <Text
            style={[
              notificationStyles.sectionDescription,
              { color: theme.mutedText },
            ]}
          >
            Tekan tombol pendaftaran di atas pada perangkat fisik untuk
            memperoleh alamat unik{" "}
            <Text style={{ fontWeight: "700" }}>ExponentPushToken[...]</Text>.
          </Text>
        )}

        {pushRegistration?.errorMessage ? (
          <View
            style={[
              notificationStyles.statusBanner,
              {
                backgroundColor: "rgba(239, 68, 68, 0.1)",
                borderColor: "rgba(239, 68, 68, 0.35)",
              },
            ]}
          >
            <Ionicons
              name="information-circle-outline"
              size={18}
              color="#ef4444"
            />
            <Text
              style={[
                notificationStyles.statusBannerText,
                { color: "#ef4444" },
              ]}
            >
              {pushRegistration.errorMessage}
            </Text>
          </View>
        ) : null}
      </View>
    </>
  );
}
