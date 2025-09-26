import React, { useState } from "react";
import { usePhotos } from "../../state/PhotosContext";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  StyleSheet,
  StatusBar,
  Platform,
  Alert,
} from "react-native";
// use the centralized axios client so BASE_URL is configured in one place
import client from "../../api/client";
import AsyncStorage from "@react-native-async-storage/async-storage";

const TOP_PAD = Platform.OS === "android" ? (StatusBar.currentHeight || 0) : 0;
const GREEN = "#25C35A";

export default function LoginScreen({ navigation }) {
  const [farmerId, setFarmerId] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");

  // your FastAPI server
  const onSignIn = async () => {
    try {
      if (!farmerId && !phone) {
        Alert.alert("Missing info", "Enter Farmer ID or Phone Number.");
        return;
      }

      // send request using the configured client; client.baseURL + '/api/v1/auth/login'
      const response = await client.post("/api/v1/auth/login", {
        farmer_id: farmerId,
        password: password,
      });

      const data = response.data;
      console.log("login response:", data);

      // backend returns { message, user } — store the user for later use
      if (data && data.user) {
        await AsyncStorage.setItem("user", JSON.stringify(data.user));
      } else {
        // fallback: store full response
        await AsyncStorage.setItem("user", JSON.stringify(data));
      }

      navigation.navigate("FarmerHomeScreen");
    } catch (error) {
      console.error(error.code);
      console.error(error.response?.data || error);
      Alert.alert(
        "Login Failed",
        error.response?.data?.detail || "An error occurred during login. Please try again."
      );
    }
  };

  return (
    <SafeAreaView style={s.screen}>
      {/* Close (X) */}
      <TouchableOpacity
        style={s.closeBtn}
        onPress={() => navigation.replace("Home")}
        hitSlop={10}
      >
        <Text style={s.closeTxt}>✕</Text>
      </TouchableOpacity>

      <View style={s.content}>
        {/* Heading */}
        <Text style={s.hi}>Hey,</Text>
        <Text style={s.loginLine}>
          <Text style={s.loginGreen}>Login</Text>
          <Text style={s.loginNow}> Now !</Text>
        </Text>

        {/* Farmer ID */}
        <Text style={s.label}>Farmer ID</Text>
        <TextInput
          style={s.input}
          placeholder="Enter  Farmer ID"
          placeholderTextColor="#C7C9D1"
          value={farmerId}
          onChangeText={setFarmerId}
          autoCapitalize="none"
          returnKeyType="next"
        />

        {/* Password + Forgot */}
        <View style={s.rowBetween}>
          <Text style={s.label}>Password</Text>
          <Pressable onPress={() => Alert.alert("Forgot Password", "Link tapped.")}>
            <Text style={s.forgot}>Forgot Password ?</Text>
          </Pressable>
        </View>
        <TextInput
          style={s.input}
          placeholder="Enter password"
          placeholderTextColor="#C7C9D1"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          returnKeyType="done"
        />

        {/* Divider with text */}
        <View style={s.dividerWrap}>
          <View style={s.line} />
          <Text style={s.dividerText}>or with</Text>
          <View style={s.line} />
        </View>

        {/* Phone Number */}
        <Text style={s.label}>Phone Number</Text>
        <TextInput
          style={s.input}
          placeholder="Enter phone number"
          placeholderTextColor="#C7C9D1"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
          maxLength={10}
        />

        {/* Sign In */}
        <TouchableOpacity style={s.btn} activeOpacity={0.9} onPress={onSignIn}>
          <Text style={s.btnText}>Sign In   →</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: TOP_PAD + 8,
  },

  closeBtn: {
    position: "absolute",
    top: TOP_PAD + 8,
    right: 16,
    zIndex: 10,
  },
  closeTxt: { fontSize: 18, color: "#111" },

  hi: { fontSize: 36, lineHeight: 42, fontWeight: "800", color: "#111", marginTop: 12 },
  loginLine: { marginTop: 6, marginBottom: 18 },
  loginGreen: { fontSize: 36, lineHeight: 42, fontWeight: "800", color: GREEN },
  loginNow: { fontSize: 36, lineHeight: 42, fontWeight: "800", color: "#111" },

  label: { marginTop: 10, marginBottom: 6, fontSize: 14, color: "#111", fontWeight: "600" },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    color: "#111",
    backgroundColor: "#fff",
  },

  rowBetween: { marginTop: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  forgot: { fontSize: 12, color: "#6B7280" },

  dividerWrap: { marginVertical: 18, flexDirection: "row", alignItems: "center" },
  line: { flex: 1, height: 1, backgroundColor: "#E5E7EB" },
  dividerText: { marginHorizontal: 10, fontSize: 12, color: "#6B7280" },

  btn: {
    marginTop: 18,
    alignSelf: "center",
    backgroundColor: GREEN,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
  },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
