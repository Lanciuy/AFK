// Komponen jam digital terisolasi agar pembaruan per detik tidak me-render ulang seluruh layar Beranda

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";
import { useLiveClock } from "@/hooks/useLiveClock";
import { homeStyles } from "@/styles/homeStyles";

function LiveClockBadge() {
  const currentTime = useLiveClock();

  return (
    <View style={homeStyles.clockBadge}>
      <Ionicons name="time-outline" size={14} color="#ffffff" />
      <Text style={homeStyles.clockText}>{currentTime || "--:--:--"}</Text>
    </View>
  );
}

export default React.memo(LiveClockBadge);
