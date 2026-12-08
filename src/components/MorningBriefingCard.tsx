// Komponen kartu prakiraan cuaca pagi dengan pemilih lokasi daerah dan penanganan error UI

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { homeStyles } from "@/styles/homeStyles";
import type { MorningBriefing, WeatherLocationOption } from "@/types/alarm";

interface MorningBriefingCardProps {
  briefing: MorningBriefing | null;
  isLoading: boolean;
  isLocatingGps: boolean;
  errorMessage: string | null;
  selectedLocation: WeatherLocationOption;
  locations: readonly WeatherLocationOption[];
  onSelectLocation: (location: WeatherLocationOption) => void;
  onSelectGps: () => void;
  onRefresh: () => void;
}

export default function MorningBriefingCard({
  briefing,
  isLoading,
  isLocatingGps,
  errorMessage,
  selectedLocation,
  locations,
  onSelectLocation,
  onSelectGps,
  onRefresh,
}: MorningBriefingCardProps) {
  const { theme } = useTheme();
  const isGpsSelected = Boolean(selectedLocation.isGps);

  return (
    <View
      style={[
        homeStyles.briefingCard,
        {
          backgroundColor: theme.card,
          borderColor: errorMessage ? "rgba(239, 68, 68, 0.45)" : theme.border,
        },
      ]}
    >
      {/* Header kartu cuaca beserta tombol muat ulang manual */}
      <View style={homeStyles.briefingHeader}>
        <View style={homeStyles.briefingTitleRow}>
          <Ionicons
            name="partly-sunny-outline"
            size={16}
            color={theme.primary}
          />
          <Text style={[homeStyles.briefingTitle, { color: theme.primary }]}>
            Prakiraan Cuaca Daerah
          </Text>
        </View>

        <Pressable
          onPress={onRefresh}
          style={[
            homeStyles.briefingRefreshBtn,
            { backgroundColor: theme.inputBackground },
          ]}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Muat ulang data cuaca"
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : (
            <Ionicons name="refresh" size={14} color={theme.secondaryText} />
          )}
        </Pressable>
      </View>

      {/* Baris tombol pemilih lokasi GPS perangkat & daerah/kota untuk melihat prakiraan cuaca */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={homeStyles.locationScrollContent}
      >
        <Pressable
          onPress={onSelectGps}
          disabled={isLocatingGps}
          style={[
            homeStyles.locationChip,
            {
              backgroundColor: isGpsSelected
                ? theme.selectedBackground
                : theme.inputBackground,
              borderColor: isGpsSelected ? theme.selectedBorder : theme.border,
            },
          ]}
          accessibilityRole="radio"
          accessibilityState={{ checked: isGpsSelected }}
          accessibilityLabel="Gunakan lokasi GPS perangkat saat ini"
        >
          {isLocatingGps ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : (
            <Ionicons
              name="navigate"
              size={13}
              color={isGpsSelected ? theme.primary : theme.mutedText}
            />
          )}
          <Text
            style={[
              homeStyles.locationChipText,
              { color: isGpsSelected ? theme.primary : theme.secondaryText },
            ]}
          >
            {isLocatingGps ? "Mencari GPS..." : "Lokasi Saya (GPS)"}
          </Text>
        </Pressable>

        {locations.map((loc) => {
          const isSelected = loc.id === selectedLocation.id;
          return (
            <Pressable
              key={loc.id}
              onPress={() => onSelectLocation(loc)}
              style={[
                homeStyles.locationChip,
                {
                  backgroundColor: isSelected
                    ? theme.selectedBackground
                    : theme.inputBackground,
                  borderColor: isSelected ? theme.selectedBorder : theme.border,
                },
              ]}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
            >
              <Ionicons
                name="location-outline"
                size={12}
                color={isSelected ? theme.primary : theme.mutedText}
              />
              <Text
                style={[
                  homeStyles.locationChipText,
                  { color: isSelected ? theme.primary : theme.secondaryText },
                ]}
              >
                {loc.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Pesan error di dalam aplikasi apabila API cuaca gagal dimuat */}
      {errorMessage ? (
        <View
          style={[
            homeStyles.briefingErrorBox,
            {
              backgroundColor: "rgba(239, 68, 68, 0.12)",
              borderColor: "rgba(239, 68, 68, 0.35)",
            },
          ]}
        >
          <Ionicons name="cloud-offline-outline" size={18} color="#ef4444" />
          <Text style={[homeStyles.briefingErrorText, { color: "#ef4444" }]}>
            {errorMessage}
          </Text>
        </View>
      ) : briefing ? (
        <View>
          <View style={homeStyles.briefingMainRow}>
            <View style={homeStyles.briefingTempGroup}>
              <Text style={[homeStyles.briefingTemp, { color: theme.text }]}>
                {briefing.temperature}°C
              </Text>
            </View>

            <View style={homeStyles.briefingMetaRight}>
              <Text
                numberOfLines={2}
                ellipsizeMode="tail"
                style={[homeStyles.briefingLocation, { color: theme.text }]}
              >
                {briefing.locationName}
              </Text>
              <Text
                style={[
                  homeStyles.briefingUpdated,
                  { color: theme.mutedText },
                ]}
              >
                Update: {briefing.lastUpdated}
              </Text>
            </View>
          </View>

          <Text
            style={[
              homeStyles.briefingCondition,
              { color: theme.secondaryText },
            ]}
          >
            {briefing.weatherLabel} • Angin {briefing.windSpeed} km/j
          </Text>
        </View>
      ) : (
        <ActivityIndicator size="small" color={theme.primary} />
      )}
    </View>
  );
}
