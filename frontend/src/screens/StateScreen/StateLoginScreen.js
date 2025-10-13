// src/screens/StateLoginScreen.js
import React, { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
// import client from "../../api/client"; // Uncomment & configure when using real API

const COLORS = {
  primary: "#22C36B",
  text: "#121212",
  subtitle: "#6B7280",
  border: "#E5E7EB",
  white: "#FFFFFF",
};

// 👉 Dummy dataset (used by mock API)
const DUMMY_USERS = [
  { id: "STATE001", password: "pass1", name: "Suraj Barjatya", role: "state_assessor" },
  { id: "STATE002", password: "pass2", name: "Tulsi Das", role: "state_assessor" },
  { id: "STATE003", password: "pass3", name: "Mohd. Iqbal", role: "state_assessor" },
];

// Toggle: when true, screen uses the internal mock API. When false, it will try to call your real client.post.
// (To use a real backend, uncomment client import above and swap apiClient to `client`.)
const USE_MOCK_API = true;

// --- Mock API (mirrors axios-like behaviour) ---
const mockApi = {
  post: (path, payload) =>
    new Promise((resolve, reject) => {
      setTimeout(() => {
        if (path !== "/api/v1/state/login") {
          return reject({
            response: { data: { detail: "Not Found" } },
            message: "Not Found",
          });
        }

        const { id, password } = payload || {};
        const user = DUMMY_USERS.find((u) => u.id === id?.trim() && u.password === password);

        if (user) {
          // Simulate server response shape
          const data = {
            message: "Login successful (mock)",
            user: {
              id: user.id,
              name: user.name,
              role: user.role,
              token: "mock-state-token-xyz",
            },
          };
          return resolve({ data });
        }

        return reject({
          response: { data: { detail: "Invalid ID or password" } },
          message: "Unauthorized",
        });
      }, 650); // simulate ~650ms latency
    }),
};

export default function StateLoginScreen({ navigation }) {
  // Pre-fill with empty strings (change to demo creds if you want them prefilled)
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!id.trim()) {
      Alert.alert("Missing info", "Please enter State Assessor (Talathi/Patwari) ID");
      return;
    }
    if (!password) {
      Alert.alert("Missing info", "Please enter password");
      return;
    }

    setLoading(true);
    try {
      const apiClient = USE_MOCK_API ? mockApi : /* client */ mockApi;
      // when hooking real client, replace the fallback `mockApi` above with `client`

      const resp = await apiClient.post("/api/v1/state/login", {
        id: id.trim(),
        password,
      });

      const data = resp.data;
      const user = data?.user ?? null;

      // Persist user for later if needed
      if (user) {
        await AsyncStorage.setItem("stateUser", JSON.stringify(user));
      } else {
        await AsyncStorage.setItem("stateUser", JSON.stringify(data));
      }

      setLoading(false);
      // Pass user forward to StateHome
      navigation.replace("StateHome", { user });
    } catch (err) {
      setLoading(false);
      console.error("Login error (mock/api):", err);
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message ||
        "An error occurred during login. Try again.";
      Alert.alert("Login Failed", msg);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* dismiss / close icon */}
      <View style={styles.closeWrap}>
        <Ionicons name="close" size={20} color={COLORS.text} />
      </View>

      <View style={{ paddingHorizontal: 24 }}>
        <Text style={styles.hi}>Hey State Assessor (Talathi/Patwari),</Text>
        <Text style={styles.loginRow}>
          <Text style={styles.loginGreen}>Login</Text> Now !
        </Text>

        <Field label="State Assessor ID">
          <TextInput
            placeholder="Enter State Assessor (Talathi/Patwari) ID"
            style={styles.input}
            value={id}
            onChangeText={setId}
            placeholderTextColor="#9CA3AF"
            autoCapitalize="characters"
            editable={!loading}
          />
        </Field>

        <Field label="Password">
          <TextInput
            placeholder="Enter password"
            style={styles.input}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholderTextColor="#9CA3AF"
            editable={!loading}
          />
        </Field>

        <TouchableOpacity
          style={[styles.cta, loading ? { opacity: 0.7 } : null]}
          onPress={handleLogin}
          activeOpacity={0.9}
          disabled={loading}
        >
          <Text style={styles.ctaText}>{loading ? "Signing in..." : "Sign In"}</Text>
          <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function Field({ label, rightHint, children }) {
  return (
    <View style={{ marginTop: 18 }}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {!!rightHint && <Text style={styles.hint}>{rightHint}</Text>}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  closeWrap: { alignItems: "flex-end", padding: 16 },
  hi: { fontSize: 28, fontWeight: "700", color: COLORS.text, marginTop: 4 },
  loginRow: { fontSize: 28, fontWeight: "700", color: COLORS.text, marginBottom: 8 },
  loginGreen: { color: COLORS.primary },
  labelRow: { flexDirection: "row", justifyContent: "space-between" },
  label: { fontSize: 13, color: COLORS.subtitle, fontWeight: "600" },
  hint: { fontSize: 12, color: COLORS.subtitle },
  input: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: "#F9FAFB",
  },
  cta: {
    marginTop: 24,
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  ctaText: { color: COLORS.white, fontWeight: "700", fontSize: 16 },
});
