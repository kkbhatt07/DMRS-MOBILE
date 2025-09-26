// src/screens/LoginScreen.js
import React, { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const COLORS = {
  primary: "#22C36B",
  text: "#121212",
  subtitle: "#6B7280",
  border: "#E5E7EB",
  tile: "#07736D",
  white: "#FFFFFF",
};

export default function StateLoginScreen({ navigation }) {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");

  const goNext = () => navigation.navigate("StateOTP", { phone: phone || "9999999999" });

  return (
    <SafeAreaView style={styles.container}>
      {/* dismiss / close icon */}
      <View style={styles.closeWrap}>
        <Ionicons name="close" size={20} color={COLORS.text} />
      </View>

      <View style={{ paddingHorizontal: 24 }}>
        <Text style={styles.hi}>Hey State Government,</Text>
        <Text style={styles.loginRow}>
          <Text style={styles.loginGreen}>Login</Text> Now !
        </Text>

        <Field label="State Government ID">
          <TextInput
            placeholder="Enter  State Government ID"
            style={styles.input}
            value={id}
            onChangeText={setId}
            placeholderTextColor="#9CA3AF"
          />
        </Field>

        <Field label="Password" rightHint="Forgot Password ?">
          <TextInput
            placeholder="Enter password"
            style={styles.input}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholderTextColor="#9CA3AF"
          />
        </Field>

        <View style={styles.dividerRow}>
          <View style={styles.hr} />
          <Text style={styles.or}>or with</Text>
          <View style={styles.hr} />
        </View>

        <Field label="Phone Number">
          <TextInput
            placeholder="Enter phone number"
            keyboardType="phone-pad"
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholderTextColor="#9CA3AF"
          />
        </Field>

        <TouchableOpacity style={styles.cta} onPress={goNext} activeOpacity={0.9}>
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
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 18,
  },
  hr: { flex: 1, height: 1, backgroundColor: COLORS.border },
  or: { marginHorizontal: 8, color: COLORS.subtitle, fontSize: 12 },
  cta: {
    marginTop: 18,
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
