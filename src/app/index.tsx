// Halaman utama daftar alarm, jam digital terisolasi, cuaca daerah, dan kontrol akun pengguna

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AlarmCard from "@/components/AlarmCard";
import AlarmForm from "@/components/AlarmForm";
import LiveClockBadge from "@/components/LiveClockBadge";
import MorningBriefingCard from "@/components/MorningBriefingCard";
import NextAlarmBanner from "@/components/NextAlarmBanner";
import NotificationBellButton from "@/components/NotificationBellButton";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useAlarmManager } from "@/hooks/useAlarmManager";
import { useMinuteTick } from "@/hooks/useLiveClock";
import { useMorningBriefing } from "@/hooks/useMorningBriefing";
import { homeStyles } from "@/styles/homeStyles";
import type { AlarmItem } from "@/types/alarm";
import { getTimeGreeting } from "@/utils/timeUtils";

type AlarmFilterMode = "all" | "active" | "inactive";
type AlarmSortMode = "time" | "recent";

export default function AlarmScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [filterMode, setFilterMode] = useState<AlarmFilterMode>("all");
  const [sortMode, setSortMode] = useState<AlarmSortMode>("time");

  // Pembaruan ringan hanya saat menit berganti; jam detik terisolasi di LiveClockBadge
  const minuteTick = useMinuteTick();
  const {
    briefing,
    isLoading,
    isLocatingGps,
    errorMessage,
    selectedLocation,
    locations,
    selectLocation,
    selectCurrentGpsLocation,
    refreshBriefing,
  } = useMorningBriefing();
  const {
    alarms,
    editingAlarm,
    activeAlarmCount,
    isSyncingAlarms,
    isRefreshingAlarms,
    syncError,
    isSavingAlarm,
    isAddModalVisible,
    actions,
  } = useAlarmManager();

  const {
    toggleAlarm,
    deleteAlarm,
    refreshAlarms,
    openAddModal,
    openEditModal,
    closeAlarmModal,
    handleInspectAlarm,
    saveAlarm,
  } = actions;

  const userDisplayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email ||
    "Pengguna";

  const greetingText = minuteTick >= 0 ? getTimeGreeting() : getTimeGreeting();
  const inactiveAlarmCount = alarms.length - activeAlarmCount;

  // Terapkan filter status dan pengurutan daftar alarm
  const displayedAlarms = useMemo(() => {
    const filtered = alarms.filter((item) => {
      if (filterMode === "active") return item.isActive;
      if (filterMode === "inactive") return !item.isActive;
      return true;
    });

    if (sortMode === "recent") {
      return filtered;
    }

    return [...filtered].sort((a, b) => {
      if (a.isActive !== b.isActive) {
        return a.isActive ? -1 : 1;
      }
      return a.time.localeCompare(b.time);
    });
  }, [alarms, filterMode, sortMode]);

  // Render komponen kartu ter-memoisasi untuk setiap item alarm di dalam FlatList
  const renderAlarmCard = useCallback(
    ({ item }: { item: AlarmItem }) => (
      <AlarmCard
        item={item}
        minuteTick={minuteTick}
        onToggle={toggleAlarm}
        onDelete={deleteAlarm}
        onEdit={openEditModal}
        onInspect={handleInspectAlarm}
      />
    ),
    [minuteTick, toggleAlarm, deleteAlarm, openEditModal, handleInspectAlarm]
  );

  // Memoisasi header FlatList agar tidak direkonsiliasi ulang tanpa perubahan data terkait
  const listHeaderElement = useMemo(
    () => (
      <>
        <NextAlarmBanner
          alarms={alarms}
          minuteTick={minuteTick}
          onInspectAlarm={handleInspectAlarm}
        />

        <MorningBriefingCard
          briefing={briefing}
          isLoading={isLoading}
          isLocatingGps={isLocatingGps}
          errorMessage={errorMessage}
          selectedLocation={selectedLocation}
          locations={locations}
          onSelectLocation={selectLocation}
          onSelectGps={selectCurrentGpsLocation}
          onRefresh={refreshBriefing}
        />

        {/* Bar filter status dan urutan daftar alarm (responsif di layar sempit) */}
        {alarms.length > 0 ? (
          <View style={homeStyles.filterBarRow}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={homeStyles.filterScrollContent}
              style={{ flex: 1 }}
            >
              {(
                [
                  { id: "all", label: `Semua (${alarms.length})` },
                  { id: "active", label: `Aktif (${activeAlarmCount})` },
                  {
                    id: "inactive",
                    label: `Nonaktif (${inactiveAlarmCount})`,
                  },
                ] as const
              ).map((option) => {
                const isSelected = filterMode === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => setFilterMode(option.id)}
                    style={({ pressed }) => [
                      homeStyles.filterChip,
                      {
                        backgroundColor: isSelected
                          ? theme.selectedBackground
                          : theme.card,
                        borderColor: isSelected
                          ? theme.selectedBorder
                          : theme.border,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text
                      style={[
                        homeStyles.filterChipText,
                        {
                          color: isSelected
                            ? theme.primary
                            : theme.secondaryText,
                        },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              onPress={() =>
                setSortMode((prev) => (prev === "time" ? "recent" : "time"))
              }
              style={({ pressed }) => [
                homeStyles.sortToggleButton,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Ubah urutan daftar alarm"
            >
              <Ionicons
                name="swap-vertical-outline"
                size={14}
                color={theme.primary}
              />
              <Text style={[homeStyles.sortToggleText, { color: theme.text }]}>
                {sortMode === "time" ? "Waktu" : "Terbaru"}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Pesan error sinkronisasi database Supabase bila gagal */}
        {syncError ? (
          <View
            style={[
              homeStyles.syncErrorBox,
              {
                backgroundColor: "rgba(239, 68, 68, 0.12)",
                borderColor: "rgba(239, 68, 68, 0.35)",
              },
            ]}
          >
            <Ionicons name="alert-circle" size={16} color="#ef4444" />
            <Text style={[homeStyles.syncErrorText, { color: "#ef4444" }]}>
              {syncError}
            </Text>
            <Pressable
              onPress={() => void refreshAlarms()}
              disabled={isRefreshingAlarms}
              hitSlop={8}
              style={({ pressed }) => [
                homeStyles.syncRetryButton,
                { opacity: pressed || isRefreshingAlarms ? 0.7 : 1 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Coba muat ulang daftar alarm"
            >
              <Text style={homeStyles.syncRetryButtonText}>Coba Lagi</Text>
            </Pressable>
          </View>
        ) : null}
      </>
    ),
    [
      alarms,
      minuteTick,
      handleInspectAlarm,
      refreshAlarms,
      briefing,
      isLoading,
      isLocatingGps,
      errorMessage,
      selectedLocation,
      locations,
      selectLocation,
      selectCurrentGpsLocation,
      refreshBriefing,
      activeAlarmCount,
      inactiveAlarmCount,
      filterMode,
      sortMode,
      theme.selectedBackground,
      theme.selectedBorder,
      theme.card,
      theme.border,
      theme.primary,
      theme.secondaryText,
      theme.text,
      syncError,
      isRefreshingAlarms,
    ]
  );

  return (
    <SafeAreaView
      style={[
        homeStyles.safeArea,
        { backgroundColor: theme.headerBackground },
      ]}
    >
      {/* Bagian header: Judul, lonceng terisolasi, tombol tema, profil akun, jam live, dan alarm aktif */}
      <View
        style={[
          homeStyles.headerContainer,
          { backgroundColor: theme.headerBackground },
        ]}
      >
        <View style={homeStyles.headerTopRow}>
          <View style={homeStyles.headerTitleGroup}>
            <Ionicons name="alarm" size={26} color="#ffffff" />
            <Text style={homeStyles.headerTitle}>Alarm</Text>
          </View>

          <View style={homeStyles.headerActions}>
            <NotificationBellButton />

            <ThemeToggle />

            {/* Tombol Pengaturan & Profil */}
            <Pressable
              onPress={() => router.push("/settings")}
              style={({ pressed }) => [
                homeStyles.settingsHeaderButton,
                { opacity: pressed ? 0.78 : 1 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Buka Pengaturan dan Profil"
              hitSlop={4}
            >
              <Ionicons name="settings-outline" size={18} color="#ffffff" />
            </Pressable>
          </View>
        </View>

        {/* Identitas pengguna yang sedang aktif di sesi Supabase (ketuk untuk buka Profil) */}
        <Pressable
          onPress={() => router.push("/settings")}
          style={({ pressed }) => [
            homeStyles.userBadgeRow,
            { opacity: pressed ? 0.75 : 1 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Buka profil akun"
        >
          <Ionicons name="person-circle-outline" size={15} color="#ffffff" />
          <Text numberOfLines={1} style={homeStyles.userBadgeText}>
            {greetingText}, {userDisplayName}
          </Text>
          <Ionicons name="chevron-forward" size={12} color="#ffffff" />
        </Pressable>

        <View style={homeStyles.headerSubRow}>
          <LiveClockBadge />

          <View style={homeStyles.activeBadge}>
            <Text style={homeStyles.activeBadgeText}>
              {isSyncingAlarms
                ? "Menyinkronkan..."
                : `${activeAlarmCount} Aktif`}
            </Text>
          </View>
        </View>
      </View>

      {/* Bagian utama: Daftar alarm, pull-to-refresh, dan tombol tambah (+) */}
      <View
        style={[
          homeStyles.contentContainer,
          { backgroundColor: theme.background },
        ]}
      >
        <FlatList
          data={displayedAlarms}
          extraData={minuteTick}
          keyExtractor={(item) => item.id}
          renderItem={renderAlarmCard}
          contentContainerStyle={homeStyles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshingAlarms}
              onRefresh={() => void refreshAlarms()}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          ListHeaderComponent={listHeaderElement}
          ListEmptyComponent={
            <View style={homeStyles.emptyContainer}>
              <Ionicons
                name={alarms.length > 0 ? "filter-outline" : "alarm-outline"}
                size={64}
                color={theme.subtleText}
              />
              <Text style={[homeStyles.emptyText, { color: theme.text }]}>
                {alarms.length === 0
                  ? "Belum ada alarm"
                  : filterMode === "active"
                    ? "Tidak ada alarm aktif"
                    : "Tidak ada alarm nonaktif"}
              </Text>
              <Text
                style={[homeStyles.emptySubtext, { color: theme.mutedText }]}
              >
                {alarms.length === 0
                  ? "Tekan tombol + di bawah untuk mengatur alarm bertahap"
                  : "Ubah filter di atas untuk melihat daftar alarm lainnya"}
              </Text>
            </View>
          }
        />

        {/* Tombol mengambang (FAB) untuk membuka modal tambah alarm baru */}
        <Pressable
          onPress={openAddModal}
          style={({ pressed }) => [
            homeStyles.fabButton,
            { backgroundColor: theme.primary, opacity: pressed ? 0.85 : 1 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Atur alarm baru"
        >
          <Ionicons name="add" size={32} color="#ffffff" />
        </Pressable>
      </View>

      {/* Modal wizard 3 tahap (hanya di-mount saat dibuka & state input terisolasi di dalam komponen) */}
      {isAddModalVisible ? (
        <AlarmForm
          visible={isAddModalVisible}
          editingAlarm={editingAlarm}
          isSaving={isSavingAlarm}
          onClose={closeAlarmModal}
          onSubmit={saveAlarm}
        />
      ) : null}
    </SafeAreaView>
  );
}
