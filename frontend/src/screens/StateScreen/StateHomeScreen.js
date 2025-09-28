// src/screens/HomeScreen.js
import React from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

const C = {
  primary: "#22C36B",
  tileBg: "#0B7A72",
  white: "#FFFFFF",
  text: "#111827",
  border: "#E5E7EB",
  badge: "#EF4444",
};

export default function StateHomeScreen({ navigation, route }) {
  // take user payload from login, fallback if none
  const user = route?.params?.user ?? { id: "STATE000", name: "State Assessor #0001" };

  return (
    <SafeAreaView style={s.container}>
      {/* Top bar */}
      {/* <View style={s.topBar}>
        <TouchableOpacity style={s.iconBtn}>
          <Ionicons name="menu" size={22} color={C.text} />
        </TouchableOpacity>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <TouchableOpacity style={s.iconBtn}>
            <Ionicons name="sync" size={20} color={C.text} />
          </TouchableOpacity>

          <View>
            <TouchableOpacity style={s.iconBtn}>
              <Ionicons name="notifications-outline" size={20} color={C.text} />
            </TouchableOpacity>
            <View style={s.badge} />
          </View>
        </View>
      </View> */}

      <View style={{ paddingHorizontal: 20 }}>
        <Text style={s.welcome}>Welcome State Assessor ,</Text>
        <Text style={s.name}>{user?.name}</Text> {/* 🔹 dynamic from payload */}

        <View style={s.cardRow}>
          {/* 👉 Navigate to AllClaims on press */}
          <Tile
            title="All Reported Incidents"
            onPress={() => navigation.navigate("TicketList", { user })}
            icon={
              <MaterialCommunityIcons
                name="file-document-multiple"
                size={36}
                color={C.white}
              />
            }
          />
          <Tile
            title="Assess Claims"
            onPress={() => navigation.navigate("ClaimList", { user })}
            icon={
              <MaterialCommunityIcons
                name="file-document-check-outline"
                size={36}
                color={C.white}
              />
            }
          />

          {/* New tile: Forecasting survey */}
          <Tile
            title="Forecasting survey"
            onPress={() => navigation.navigate("ForecastingSurvey", { user })}
            icon={
              <MaterialCommunityIcons
                name="weather-partly-cloudy"
                size={36}
                color={C.white}
              />
            }
          />
        </View>
      </View>

      {/* Bottom nav
      <View style={s.tabBar}>
        <Tab icon="home-outline" label="" />
        <Tab icon="document-text-outline" label="" />
        <Tab icon="map-outline" label="" />
        <Tab icon="download-outline" label="" />
      </View> */}
    </SafeAreaView>
  );
}

function Tile({ title, icon, onPress }) {
  return (
    <TouchableOpacity style={s.tile} onPress={onPress} activeOpacity={0.9}>
      <View style={s.tileIcon}>{icon}</View>
      <Text style={s.tileText}>{title}</Text>
    </TouchableOpacity>
  );
}

function Tab({ icon, label }) {
  return (
    <TouchableOpacity style={s.tabItem}>
      <Ionicons name={icon} size={22} color={C.text} />
      {!!label && <Text style={s.tabLabel}>{label}</Text>}
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { marginTop: 40, flex: 1, backgroundColor: C.white },
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.white,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 3,
    elevation: 2,
  },
  badge: {
    position: "absolute",
    right: 8,
    top: -2,
    width: 14,
    height: 14,
    backgroundColor: C.badge,
    borderRadius: 7,
    borderColor: C.white,
    borderWidth: 2,
  },
  welcome: { marginTop: 20, color: "#6B7280", fontSize: 16 },
  name: { marginTop: 2, color: C.text, fontSize: 30, fontWeight: "800" },
  cardRow: {
    marginTop: 22,
    flexDirection: "row",
    gap: 16,
    flexWrap: "wrap",
  },
  tile: {
    width: "46%",
    backgroundColor: C.tileBg,
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 14,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 5,
    marginBottom: 12,
  },
  tileIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  tileText: { color: C.white, fontWeight: "700" },
  tabBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 8,
    marginHorizontal: 12,
    backgroundColor: C.white,
    borderRadius: 16,
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 8,
  },
  tabItem: { alignItems: "center", justifyContent: "center", flex: 1 },
  tabLabel: { fontSize: 10, color: "#6B7280", marginTop: 2 },
});
