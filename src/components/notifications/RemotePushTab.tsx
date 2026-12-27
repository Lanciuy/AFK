// Tab 3 Pusat Notifikasi: formulir uji kirim push jarak jauh ke Expo Push API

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
import type {
  NotificationTargetScreen,
  RemotePushSendResult,
} from "@/types/notification";

export interface RouteTargetOption {
  screen: NotificationTargetScreen;
  label: string;
  description: string;
}

interface RemotePushTabProps {
  pushToken: string | null;
  remoteToken: string;
  setRemoteToken: (value: string) => void;
  remoteTitle: string;
  setRemoteTitle: (value: string) => void;
  remoteBody: string;
  setRemoteBody: (value: string) => void;
  remoteTargetScreen: NotificationTargetScreen;
  setRemoteTargetScreen: (value: NotificationTargetScreen) => void;
  routeTargets: RouteTargetOption[];
  isSendingRemote: boolean;
  remoteResult: RemotePushSendResult | null;
  remotePreviewJson: string;
  payloadCopied: boolean;
  onSendRemotePush: () => void;
  onCopyPayload: () => void;
  onOpenExpoPushTool: () => void;
}

export default function RemotePushTab({
  pushToken,
  remoteToken,
  setRemoteToken,
  remoteTitle,
  setRemoteTitle,
  remoteBody,
  setRemoteBody,
  remoteTargetScreen,
  setRemoteTargetScreen,
  routeTargets,
  isSendingRemote,
  remoteResult,
  remotePreviewJson,
  payloadCopied,
  onSendRemotePush,
  onCopyPayload,
  onOpenExpoPushTool,
}: RemotePushTabProps) {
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
            name="cloud-upload-outline"
            size={20}
            color={theme.primary}
          />
          <Text
            style={[notificationStyles.sectionTitle, { color: theme.text }]}
          >
            Formulir Uji Push Jarak Jauh
          </Text>
        </View>
        <Text
          style={[
            notificationStyles.sectionDescription,
            { color: theme.secondaryText },
          ]}
        >
          Mengirim permintaan HTTP POST langsung ke{" "}
          <Text style={{ fontWeight: "700" }}>
            exp.host/--/api/v2/push/send
          </Text>{" "}
          dengan muatan JSON untuk menguji deep linking.
        </Text>

        <View style={{ gap: 6 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <Text
              style={[
                notificationStyles.inputLabel,
                { color: theme.mutedText },
              ]}
            >
              Token Tujuan (ExponentPushToken)
            </Text>
            {pushToken && remoteToken.trim() !== pushToken ? (
              <Pressable
                onPress={() => setRemoteToken(pushToken)}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Text
                  style={{
                    color: theme.primary,
                    fontSize: 11,
                    fontWeight: "700",
                  }}
                >
                  Isi dari Token Perangkat
                </Text>
              </Pressable>
            ) : null}
          </View>
          <TextInput
            value={remoteToken}
            onChangeText={setRemoteToken}
            placeholder="ExponentPushToken[xxxxxxxxxxxxxxxx]"
            placeholderTextColor={theme.subtleText}
            autoCapitalize="none"
            autoCorrect={false}
            style={[
              notificationStyles.textInput,
              {
                backgroundColor: theme.inputBackground,
                borderColor: theme.border,
                color: theme.text,
                fontFamily: "monospace",
                fontSize: 12,
              },
            ]}
          />
        </View>

        <View style={{ gap: 6 }}>
          <Text
            style={[
              notificationStyles.inputLabel,
              { color: theme.mutedText },
            ]}
          >
            Judul Notifikasi
          </Text>
          <TextInput
            value={remoteTitle}
            onChangeText={setRemoteTitle}
            placeholder="Judul pesan push"
            placeholderTextColor={theme.subtleText}
            style={[
              notificationStyles.textInput,
              {
                backgroundColor: theme.inputBackground,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
          />
        </View>

        <View style={{ gap: 6 }}>
          <Text
            style={[
              notificationStyles.inputLabel,
              { color: theme.mutedText },
            ]}
          >
            Isi Pesan
          </Text>
          <TextInput
            value={remoteBody}
            onChangeText={setRemoteBody}
            placeholder="Tulis isi pesan push..."
            placeholderTextColor={theme.subtleText}
            multiline
            style={[
              notificationStyles.textInput,
              notificationStyles.textArea,
              {
                backgroundColor: theme.inputBackground,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
          />
        </View>

        <View style={{ gap: 6 }}>
          <Text
            style={[
              notificationStyles.inputLabel,
              { color: theme.mutedText },
            ]}
          >
            Target Perutean (data.screen)
          </Text>
          <View style={notificationStyles.routeChipGroup}>
            {routeTargets.map((target) => {
              const isSelected = remoteTargetScreen === target.screen;
              return (
                <Pressable
                  key={target.screen}
                  onPress={() => setRemoteTargetScreen(target.screen)}
                  style={({ pressed }) => [
                    notificationStyles.routeChip,
                    {
                      backgroundColor: isSelected
                        ? theme.selectedBackground
                        : theme.inputBackground,
                      borderColor: isSelected
                        ? theme.selectedBorder
                        : theme.border,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                >
                  <Ionicons
                    name={isSelected ? "radio-button-on" : "radio-button-off"}
                    size={18}
                    color={isSelected ? theme.primary : theme.mutedText}
                  />
                  <View style={notificationStyles.routeChipTextGroup}>
                    <Text
                      style={[
                        notificationStyles.routeChipTitle,
                        { color: isSelected ? theme.primary : theme.text },
                      ]}
                    >
                      {target.label} ({target.screen})
                    </Text>
                    <Text
                      style={[
                        notificationStyles.routeChipSubtitle,
                        { color: theme.mutedText },
                      ]}
                    >
                      {target.description}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Pressable
          onPress={onSendRemotePush}
          disabled={isSendingRemote}
          style={({ pressed }) => [
            notificationStyles.primaryButton,
            {
              backgroundColor: theme.primary,
              opacity: pressed || isSendingRemote ? 0.8 : 1,
            },
          ]}
          accessibilityRole="button"
        >
          {isSendingRemote ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Ionicons name="send-outline" size={18} color="#ffffff" />
          )}
          <Text style={notificationStyles.primaryButtonText}>
            {isSendingRemote
              ? "Mengirim ke Expo Push API..."
              : "Kirim Push via Expo Push API"}
          </Text>
        </Pressable>

        <View style={notificationStyles.buttonRow}>
          <Pressable
            onPress={onCopyPayload}
            style={({ pressed }) => [
              notificationStyles.secondaryButton,
              {
                flex: 1,
                backgroundColor: theme.inputBackground,
                borderColor: theme.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
            accessibilityRole="button"
          >
            <Ionicons
              name={payloadCopied ? "checkmark" : "copy-outline"}
              size={16}
              color={theme.text}
            />
            <Text
              style={[
                notificationStyles.secondaryButtonText,
                { color: theme.text },
              ]}
            >
              {payloadCopied ? "Tersalin!" : "Salin JSON"}
            </Text>
          </Pressable>

          <Pressable
            onPress={onOpenExpoPushTool}
            style={({ pressed }) => [
              notificationStyles.secondaryButton,
              {
                flex: 1,
                backgroundColor: theme.inputBackground,
                borderColor: theme.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
            accessibilityRole="button"
          >
            <Ionicons name="open-outline" size={16} color={theme.text} />
            <Text
              style={[
                notificationStyles.secondaryButtonText,
                { color: theme.text },
              ]}
            >
              Expo Push Tool
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Hasil Respons API */}
      {remoteResult ? (
        <View
          style={[
            notificationStyles.sectionCard,
            {
              backgroundColor: theme.card,
              borderColor: remoteResult.ok
                ? "rgba(16, 185, 129, 0.5)"
                : "rgba(239, 68, 68, 0.5)",
            },
          ]}
        >
          <View style={notificationStyles.sectionHeaderRow}>
            <View style={notificationStyles.sectionTitleRow}>
              <Ionicons
                name={remoteResult.ok ? "checkmark-circle" : "alert-circle"}
                size={20}
                color={remoteResult.ok ? "#10b981" : "#ef4444"}
              />
              <Text
                style={[
                  notificationStyles.sectionTitle,
                  { color: remoteResult.ok ? "#10b981" : "#ef4444" },
                ]}
              >
                Respons Server (HTTP {remoteResult.httpStatus || "-"})
              </Text>
            </View>
          </View>
          <Text
            style={[
              notificationStyles.sectionDescription,
              { color: theme.text, fontWeight: "600" },
            ]}
          >
            {remoteResult.summary}
          </Text>
          <View
            style={[
              notificationStyles.codeBox,
              {
                backgroundColor: theme.inputBackground,
                borderColor: theme.border,
              },
            ]}
          >
            <Text
              selectable
              style={[
                notificationStyles.codeText,
                { color: theme.secondaryText },
              ]}
            >
              {remoteResult.rawResponse}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Pratinjau Payload HTTP POST */}
      <View
        style={[
          notificationStyles.sectionCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <Text
          style={[notificationStyles.sectionTitle, { color: theme.text }]}
        >
          Pratinjau Muatan HTTP POST
        </Text>
        <View
          style={[
            notificationStyles.codeBox,
            {
              backgroundColor: theme.inputBackground,
              borderColor: theme.border,
            },
          ]}
        >
          <Text
            selectable
            style={[
              notificationStyles.codeText,
              { color: theme.secondaryText },
            ]}
          >
            {remotePreviewJson}
          </Text>
        </View>
      </View>
    </>
  );
}
