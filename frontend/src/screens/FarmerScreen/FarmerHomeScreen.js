// src/screens/FarmerScreen/FarmerHomeScreen.js
import React, { useEffect } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Platform,
  StatusBar,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons"; // ✅ icons
import BottomBar from "../../components/BottomBar";
import HeaderBar from "../../components/HeaderBar";
import { useFocusEffect } from "@react-navigation/native";

const TOP_PAD = Platform.OS === "android" ? (StatusBar.currentHeight || 0) : 0;
const TILE = "#09786C";

/* Optional bitmap assets: still supported, but icons are preferred now */
let icMenu, icBell, icReport, icWeather, icClaim;
try { icMenu = require("../../assets/menu.png"); } catch {}
try { icBell = require("../../assets/bell.png"); } catch {}
try { icReport = require("../../assets/report.png"); } catch {}
try { icWeather = require("../../assets/weather.png"); } catch {}
try { icClaim = require("../../assets/claim.png"); } catch {}

export default function FarmerHomeScreen({ navigation }) {
  const [userName, setUserName] = React.useState("Farmer");

  const loadUserFromStorage = async () => {
    try {
      const raw = await AsyncStorage.getItem("user");
      if (!raw) {
        console.log("No 'user' in AsyncStorage");
        return null;
      }
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    } catch (e) {
      console.log("loadUserFromStorage error:", e);
      return null;
    }
  };

  const fetchUser = async () => {
    try {
      const user = await loadUserFromStorage();
      if (!user) {
        setUserName("Farmer");
        return;
      }

      const nameOrId =
        user?.name ||
        user?.farmer_name ||
        user?.farmerId ||
        user?.farmer_id ||
        user?.userName ||
        user?.username ||
        user?.mobile_no ||
        user?.id ||
        user?._id ||
        "Farmer";

      setUserName(typeof nameOrId === "string" ? nameOrId : String(nameOrId));
    } catch (e) {
      console.log("fetchUser error:", e?.message ?? e);
      setUserName("Farmer");
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      fetchUser();
    }, [])
  );

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.content}>
        {/* ---------- Top bar ---------- */}
        <HeaderBar />

        {/* ---------- Welcome ---------- */}
        <View style={s.welcomeBox}>
          <Text style={s.welcomeMuted}>Welcome,</Text>
          <Text style={s.welcomeName}>{userName}</Text>
        </View>

        {/* ---------- Tiles ---------- */}
        <View style={s.grid}>
          <Tile
            color={TILE}
            title={"Report an\nIncident"}
            img={icReport}
            icon={{ lib: MaterialCommunityIcons, name: "file-document-edit-outline", size: 32 }}
            onPress={() => navigation?.navigate?.("ReportAnIncident")}
          />
          <Tile
            color={TILE}
            title={"Nearby Area\nUpdate"}
            img={icWeather}
            icon={{ lib: MaterialCommunityIcons, name: "weather-partly-cloudy", size: 32 }}
            onPress={() => navigation?.navigate?.("FarmerDashboard")}
          />
          <Tile
            color={TILE}
            title={"Claim Status"}
            img={icClaim}
            icon={{ lib: MaterialCommunityIcons, name: "clipboard-list-outline", size: 32 }}
            onPress={() => navigation?.navigate?.("FarmersClaimsStatus")}
          />
        </View>
      </View>

      {/* ---------- Footer ---------- */}
      <BottomBar />
    </SafeAreaView>
  );
}

/* ---------------- Components ---------------- */

function Tile({ color, title, img, icon, onPress }) {
  const IconLib = icon?.lib || Ionicons;
  const iconName = icon?.name || "alert-circle-outline";
  const iconSize = icon?.size || 28;

  return (
    <TouchableOpacity
      style={[s.tile, { backgroundColor: color }]}
      activeOpacity={0.9}
      onPress={onPress}
    >
      <View style={s.tileIconWrap}>
        {img ? (
          <IconLib name={iconName} size={iconSize} color="#111" />
        ) : (
          <IconLib name={iconName} size={iconSize} color="#111" />
        )}
      </View>
      <Text style={s.tileTitle}>{title}</Text>
    </TouchableOpacity>
  );
}

/* ---------------- Styles ---------------- */

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff", paddingTop: TOP_PAD },

  content: { flex: 1 },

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
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
    elevation: 2,
  },

  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 14,
    height: 14,
    backgroundColor: "#ff0000ff",
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#fff",
  },

  welcomeBox: { marginTop: 18, paddingHorizontal: 20 },
  welcomeMuted: { fontSize: 16, color: "#9CA3AF" },
  welcomeName: { marginTop: 4, fontSize: 20, fontWeight: "800", color: "#111" },

  grid: {
    marginTop: 16,
    paddingHorizontal: 20,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },

  tile: {
    width: "44%",
    aspectRatio: 1,
    borderRadius: 16,
    padding: 14,
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 10,
    elevation: 3,
  },
  tileIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  tileTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 20,
  },
});
