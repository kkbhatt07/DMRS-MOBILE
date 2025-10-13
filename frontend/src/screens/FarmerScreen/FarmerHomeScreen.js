import React, { useEffect } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import BottomBar from "../../components/BottomBar";
import HeaderBar from "../../components/HeaderBar";
import { useFocusEffect } from "@react-navigation/native";

const TILE = "#09786C";

export default function FarmerHomeScreen({ navigation }) {
  const [userName, setUserName] = React.useState("Farmer");
  const [farmerId, setFarmerId] = React.useState(null);

  const loadUserFromStorage = async () => {
    try {
      const raw = await AsyncStorage.getItem("user");
      console.log("🔎 Raw user from AsyncStorage:", raw);
      if (!raw) return null;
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
      console.log("✅ Parsed user object:", user);

      if (!user) {
        setUserName("Farmer");
        setFarmerId(null);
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

      // ✅ Save farmerId (important for navigation)
      setFarmerId(user?.farmer_id || user?.farmerId || null);
      console.log("👉 Farmer ID set in state:", user?.farmer_id || user?.farmerId || null);
    } catch (e) {
      console.log("fetchUser error:", e?.message ?? e);
      setUserName("Farmer");
      setFarmerId(null);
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
        <HeaderBar />

        <View style={s.welcomeBox}>
          <Text style={s.welcomeMuted}>Welcome,</Text>
          <Text style={s.welcomeName}>{userName}</Text>
        </View>

        <View style={s.grid}>
          <Tile
            color={TILE}
            title={"Report an\nIncident"}
            icon={{
              lib: MaterialCommunityIcons,
              name: "file-document-edit-outline",
              size: 32,
            }}
            onPress={() => navigation?.navigate?.("ReportAnIncident")}
          />
          <Tile
            color={TILE}
            title={"Government\nAdvisories"}
            icon={{
              lib: MaterialCommunityIcons,
              name: "bullhorn",
              size: 32,
            }}
            onPress={() => navigation?.navigate?.("FarmerAdvisoryScreen")}
          />
          <Tile
            color={TILE}
            title={"Claim Status"}
            icon={{
              lib: MaterialCommunityIcons,
              name: "clipboard-list-outline",
              size: 32,
            }}
            // ✅ Pass farmerId to next screen
            onPress={() => {
              console.log("🚀 Navigating with farmerId:", farmerId);
              navigation?.navigate?.("FarmersClaimsStatus", { farmerId });
            }}
          />
          <Tile
            color={"#0B7A72"}
            title={"Chatbot"}
            icon={{
              lib: Ionicons,
              name: "chatbubble-ellipses-outline",
              size: 32,
            }}
            onPress={() =>
              navigation?.navigate?.("ChatbotScreen", {
                // optional: pass custom chatbotId/domain if you want
                chatbotId: "yFkH07s99kLf-SR11JLLc",
                domain: "www.chatbase.co",
                farmerId,
              })
            }
          />
        </View>
        
      </View>

      <BottomBar />
    </SafeAreaView>
  );
}

function Tile({ color, title, icon, onPress }) {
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
        <IconLib name={iconName} size={iconSize} color="#111" />
      </View>
      <Text style={s.tileTitle}>{title}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  content: { flex: 1 },
  welcomeBox: { marginTop: 18, paddingHorizontal: 20 },
  welcomeMuted: { fontSize: 20, color: "#9CA3AF" },
  welcomeName: { marginTop: 4, fontSize: 30, fontWeight: "800", color: "#111" },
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
