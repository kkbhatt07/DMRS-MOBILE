// ReportIncidentScreen.jsx
import React, { useState, useCallback, useMemo } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import HeaderBar from "../../components/HeaderBar"; 
import BottomBar from "../../components/BottomBar";

const COLOR = {
  bg: "#FFFFFF",
  text: "#111111",
  muted: "#6B7280",
  pill: "#E5E7EB",
  border: "#E5E7EB",
  badge: "#EF4444",
  pink: "#D84C73",
};

export default function ReportIncidentScreen({ navigation }) {
  const INCIDENTS = [
    {
      id: "floods",
      title: "Floods",
      icon: { lib: MaterialCommunityIcons, name: "waves", size: 32 },
    },
    {
      id: "earthquake",
      title: "Earthquake",
      icon: { lib: MaterialCommunityIcons, name: "glass-fragile", size: 32 },
    },
    {
      id: "drought",
      title: "Drought",
      icon: { lib: MaterialCommunityIcons, name: "water-off", size: 32 },
    },
    {
      id: "hailstorms",
      title: "Hailstorms",
      icon: { lib: MaterialCommunityIcons, name: "weather-hail", size: 32 },
    },
  ];

  const tryNavigateToFarmInfo = (payload) => {
    const candidates = ["FarmInfo", "FarmInfoScreen", "FarmerInfo", "FarmerInfoScreen"];
    for (let name of candidates) {
      try {
        if (navigation && typeof navigation.navigate === "function") {
          navigation.navigate(name, payload);
          return;
        }
      } catch {}
    }
    if (navigation && typeof navigation.navigate === "function") {
      navigation.navigate("FarmInfo", payload);
    }
  };

  return (
    <SafeAreaView style={s.screen}>
      <HeaderBar />

      <ScrollView
        contentContainerStyle={{ paddingBottom: 90 }}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        {/* === New banner replaces carousel === */}
        <View style={s.banner}>
          <MaterialCommunityIcons name="alert-circle-outline" size={64} color={COLOR.text} />
          <Text style={s.bannerTitle}>Report an Incident</Text>
          <Text style={s.bannerSubtitle}>
            Quickly notify about disasters affecting your farm.
          </Text>
        </View>

        {/* Emergency button */}
        <TouchableOpacity
          activeOpacity={0.9}
          style={s.sosBtn}
          onPress={() => navigation?.navigate?.("Emergency")}
        >
          <Text style={s.sosTxt}>Emergency | SOS</Text>
        </TouchableOpacity>

        {/* Incidents section */}
        <View style={s.sectionRow}>
          <Text style={s.sectionPill}>Incidents</Text>
        </View>

        <View style={s.grid}>
          {INCIDENTS.map((it) => {
            const Icon = it.icon.lib;
            return (
              <Incident
                key={it.id}
                id={it.id}
                title={it.title}
                icon={<Icon name={it.icon.name} size={it.icon.size} color={COLOR.text} />}
                onPress={() =>
                  tryNavigateToFarmInfo({ incident: it.id, incidentTitle: it.title })
                }
              />
            );
          })}
        </View>
      </ScrollView>

      <BottomBar />
    </SafeAreaView>
  );
}

function Incident({ id, title, icon, onPress }) {
  return (
    <TouchableOpacity
      style={s.incident}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityLabel={`Incident ${title}`}
      testID={`incident-${id || title}`}
    >
      <View style={s.incIconWrap}>{icon}</View>
      <Text style={s.incTitle}>{title}</Text>
    </TouchableOpacity>
  );
}

/* ---------------- styles ---------------- */

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLOR.bg },

  banner: {
    marginTop: 10,
    marginHorizontal: 20,
    height: 170,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  bannerTitle: { marginTop: 12, fontSize: 18, fontWeight: "800", color: COLOR.text },
  bannerSubtitle: { marginTop: 4, fontSize: 13, color: COLOR.muted, textAlign: "center" },

  sosBtn: {
    marginTop: 16,
    marginHorizontal: 20,
    backgroundColor: COLOR.pink,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  sosTxt: { color: "#fff", fontWeight: "800", fontSize: 16 },

  sectionRow: { marginTop: 18, paddingHorizontal: 20 },
  sectionPill: {
    alignSelf: "flex-start",
    backgroundColor: COLOR.pill,
    color: COLOR.text,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    fontWeight: "800",
  },

  grid: {
    marginTop: 12,
    paddingHorizontal: 20,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  incident: {
    width: "30%",
    alignItems: "center",
    marginVertical: 14,
  },
  incIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 2,
  },
  incTitle: { marginTop: 8, textAlign: "center", color: COLOR.text, fontSize: 13 },
});
