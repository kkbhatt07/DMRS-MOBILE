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

const COLORS = {
  primary: "#22C36B",
  text: "#121212",
  subtitle: "#6B7280",
  border: "#E5E7EB",
  white: "#FFFFFF",
};

// 👉 Dummy dataset
const DUMMY_USERS = [
  { id: "STATE001", password: "pass1", name: "Suraj Barjatya" },
  { id: "STATE002", password: "pass2", name: "Tulsi Das" },
  { id: "STATE003", password: "pass3", name: "Mohd. Iqbal" },
];

export default function StateLoginScreen({ navigation }) {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = () => {
    const user = DUMMY_USERS.find(
      (u) => u.id === id.trim() && u.password === password
    );

    if (!user) {
      Alert.alert("Login Failed", "Invalid ID or password");
      return;
    }

    // 👉 Send payload (user object) forward
    navigation.replace("StateHome", { user });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* dismiss / close icon */}
      <View style={styles.closeWrap}>
        <Ionicons name="close" size={20} color={COLORS.text} />
      </View>

      <View style={{ paddingHorizontal: 24 }}>
        <Text style={styles.hi}>Hey State Assessor,</Text>
        <Text style={styles.loginRow}>
          <Text style={styles.loginGreen}>Login</Text> Now !
        </Text>

        <Field label="State Assessor ID">
          <TextInput
            placeholder="Enter State Assessor ID"
            style={styles.input}
            value={id}
            onChangeText={setId}
            placeholderTextColor="#9CA3AF"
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
          />
        </Field>

        <TouchableOpacity style={styles.cta} onPress={handleLogin} activeOpacity={0.9}>
          <Text style={styles.ctaText}>Sign In</Text>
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
