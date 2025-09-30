// src/screens/EmergencyFlow.js
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  Pressable,
  TouchableOpacity,
  Alert,
  Platform,
  Animated,
  Linking,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import BottomBar from "../../components/BottomBar";
import HeaderBar from "../../components/HeaderBar";

/* Keep icons consistent with ReportIncidentScreen.INCIDENTS */
const TILE_ICONS = {
  floods: { lib: MaterialCommunityIcons, name: "waves", size: 28, color: "#111" },
  earthquake: { lib: MaterialCommunityIcons, name: "glass-fragile", size: 28, color: "#111" },
  drought: { lib: MaterialCommunityIcons, name: "weather-sunny-alert", size: 28, color: "#111" },
  // industrial: { lib: MaterialCommunityIcons, name: "factory", size: 28, color: "#111" },
  hailstorms: { lib: MaterialCommunityIcons, name: "weather-hail", size: 28, color: "#111" },
  pandemic: { lib: MaterialCommunityIcons, name: "biohazard", size: 28, color: "#111" },
  forestfire: { lib: MaterialCommunityIcons, name: "fire", size: 28, color: "#111" },
};

const TILES = [
  { key: "floods", label: "Floods" },
  { key: "earthquake", label: "Earthquake" },
  { key: "drought", label: "drought" },
  // { key: "industrial", label: "Industrial Disaster" },
  { key: "hailstorms", label: "Hailstorms" },
  // { key: "pandemic", label: "Pandemic" },
  // { key: "forestfire", label: "Forest Fire" },
];

// change this number to whatever you want to dial
const SOS_NUMBER = "9953367377";

function DisasterTile({ label, iconCfg, selected, onPress }) {
  const IconLib = iconCfg?.lib || Ionicons;
  const name = iconCfg?.name || "alert-circle-outline";
  const size = iconCfg?.size || 26;
  const color = iconCfg?.color || "#111";

  return (
    <TouchableOpacity onPress={onPress} style={[styles.tile, selected && styles.tileSel]} activeOpacity={0.9}>
      <IconLib name={name} size={size} color={color} style={{ marginBottom: 6 }} />
      <Text style={[styles.tileText, selected && styles.tileTextSel]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export const EmergencyScreen = ({ navigation }) => {
  const [selected, setSelected] = useState(null);
  const [holdMs, setHoldMs] = useState(0);
  const intervalRef = useRef(null);

  const holdSec = Math.max(0, 3 - Math.floor(holdMs / 1000));
  const canHold = !!selected;

  const openDialer = async (number) => {
    const url = `tel:${number}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert("Cannot open dialer", "Your device does not support phone calls from this app.");
        return;
      }
      await Linking.openURL(url);
    } catch (err) {
      console.warn("Failed to open dialer:", err);
      Alert.alert("Error", "Unable to open phone dialer.");
    }
  };

  const startHold = () => {
    if (!canHold) {
      Alert.alert("Select emergency type", "Please pick the type of emergency first.");
      return;
    }
    if (intervalRef.current) return;

    setHoldMs(0);
    const start = Date.now();

    intervalRef.current = setInterval(() => {
      const d = Date.now() - start;
      setHoldMs(d);
      if (d >= 3000) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        // open phone dialer with SOS number
        openDialer(SOS_NUMBER);
        // optionally still show your CallingEmergency screen in-app
        navigation.navigate("CallingEmergency", { type: selected });
      }
    }, 100);
  };

  const endHold = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setHoldMs(0);
  };

  useEffect(() => () => endHold(), []);

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header always visible */}
      <HeaderBar />


      {/* Scrollable content */}
      <Animated.ScrollView contentContainerStyle={{ paddingBottom: 120, paddingTop: Platform.OS === "android" ? 8 : 18 }}>
        <View style={{ paddingHorizontal: 22 }}>
          <Text style={styles.h1}>Are you in{"\n"}an emergency ?</Text>
          <Text style={styles.p}>
            Press the SOS button,{"\n"}your live location will be shared{"\n"}with the nearest help centre.
          </Text>
        </View>

        <View style={{ alignSelf: "center", marginTop: 20 }}>
          <Pressable onPressIn={startHold} onPressOut={endHold}>
            <LinearGradient colors={["#FFD1C4", "#FF7C6E"]} start={{ x: 0.2, y: 0.2 }} end={{ x: 0.9, y: 0.9 }} style={[styles.sosWrap, !canHold && styles.sosDisabled]}>
              <View style={styles.sosInner}>
                <Text style={styles.sosText}>{canHold ? (holdMs > 0 ? `${holdSec} sec` : "Press\n3 second") : "Select type"}</Text>
              </View>
            </LinearGradient>
          </Pressable>
        </View>

        <View style={{ paddingHorizontal: 22, marginTop: 24 }}>
          <Text style={styles.h2}>Whats your emergency?</Text>
          <View style={styles.grid}>
            {TILES.map((t) => (
              <DisasterTile key={t.key} label={t.label} iconCfg={TILE_ICONS[t.key]} selected={selected === t.key} onPress={() => setSelected(t.key)} />
            ))}
          </View>
        </View>

        <View style={{ height: 140 }} />
      </Animated.ScrollView>

      {/* Bottom fixed */}
      <BottomBar />
    </SafeAreaView>
  );
};

export const CallingEmergencyScreen = ({ navigation, route }) => {
  const { type } = route.params || {};
  const [sec, setSec] = useState(3);

  useEffect(() => {
    const id = setInterval(() => setSec((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (sec === 0) {
      // TODO: actual SOS trigger
    }
  }, [sec]);

  return (
    <SafeAreaView style={styles.safe}>
      <HeaderBar />

      <Animated.ScrollView contentContainerStyle={{ paddingBottom: 120, paddingTop: Platform.OS === "android" ? 8 : 18 }}>
        <View style={{ paddingHorizontal: 22 }}>
          <Text style={styles.h1}>Calling emergency ?</Text>
          <Text style={styles.p}>
            Please stand by, we are currently{"\n"}requesting for help and nearby{"\n"}rescue services would see your{"\n"}call for help{type ? ` (${type})` : ""}.
          </Text>
        </View>

        <View style={styles.circleWrap}>
          <View style={styles.circleBig}>
            <View style={styles.circleMid}>
              <View style={styles.circleSmall}>
                <Text style={styles.timer}>{sec.toString().padStart(2, "0")} sec</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={{ height: 140 }} />
      </Animated.ScrollView>

      <BottomBar />
    </SafeAreaView>
  );
};

const circle = (size, bg, border) => ({ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", backgroundColor: bg, borderWidth: 1, borderColor: border });

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F7F7F9" },
  backWrap: { position: "absolute", top: Platform.OS === "android" ? 12 : 8, left: 12, zIndex: 20 },
  backBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#fff", justifyContent: "center", alignItems: "center", shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  h1: { fontSize: 26, fontWeight: "700", color: "#131316", lineHeight: 32 },
  p: { marginTop: 10, color: "#444", fontSize: 15, lineHeight: 22 },
  h2: { fontSize: 18, fontWeight: "700", color: "#131316", marginBottom: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  tile: { width: "30%", aspectRatio: 1, borderRadius: 18, padding: 10, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, marginBottom: 14 },
  tileSel: { borderWidth: 2, borderColor: "#25C35A" },
  tileText: { fontSize: 12, color: "#333", textAlign: "center" },
  tileTextSel: { color: "#111", fontWeight: "600" },
  sosWrap: { width: 190, height: 190, borderRadius: 120, alignItems: "center", justifyContent: "center", shadowColor: "#FF7C6E", shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  sosDisabled: { opacity: 0.5 },
  sosInner: { width: 140, height: 140, borderRadius: 100, backgroundColor: "rgba(255,255,255,0.65)", alignItems: "center", justifyContent: "center" },
  sosText: { textAlign: "center", color: "#fff", fontSize: 18, fontWeight: "700" },
  circleWrap: { alignItems: "center", justifyContent: "center", marginTop: 40 },
  circleBig: circle(260, "#FFF3F1", "#FBE0DB"),
  circleMid: circle(220, "#FFE7E2", "#F8C7BE"),
  circleSmall: circle(150, "#FF7C6E", "#FF7C6E"),
  timer: { color: "#fff", fontWeight: "700", fontSize: 22 },
});

export default EmergencyScreen;
