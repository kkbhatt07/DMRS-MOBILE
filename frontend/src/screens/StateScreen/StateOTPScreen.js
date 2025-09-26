// src/screens/OTPScreen.js
import React, { useEffect, useRef, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const COLORS = {
  primary: "#22C36B",
  text: "#111827",
  subtitle: "#6B7280",
  border: "#E5E7EB",
  white: "#FFFFFF",
};

const OTP_LENGTH = 5;

export default function StateOTPScreen({ navigation, route }) {
  const [timer, setTimer] = useState(30);
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(""));
  const inputs = useRef([]);

  useEffect(() => {
    const id = setInterval(() => setTimer((t) => (t > 0 ? t - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);

  const onChange = (txt, i) => {
    const next = [...otp];
    next[i] = txt.slice(-1);
    setOtp(next);
    if (txt && i < OTP_LENGTH - 1) inputs.current[i + 1]?.focus();
  };

  const onSubmit = () => navigation.replace("StateHome");

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.body}>
        <Text style={styles.helper}>LET US HELP YOU TO</Text>
        <Text style={styles.title}>
          <Text style={{ color: COLORS.primary }}>Monitor your field</Text>.
        </Text>

        <View style={styles.lock}>
          <Ionicons name="lock-closed-outline" size={36} color={COLORS.white} />
        </View>

        <Text style={styles.enterOtp}>Enter OTP</Text>

        <View style={styles.otpRow}>
          {otp.map((v, i) => (
            <TextInput
              key={i}
              ref={(r) => (inputs.current[i] = r)}
              value={v}
              onChangeText={(t) => onChange(t, i)}
              keyboardType="number-pad"
              maxLength={1}
              style={styles.otpBox}
            />
          ))}
        </View>

        <Text style={styles.resend}>
          Resend OTP  {"  "}
          <Text style={{ fontWeight: "700" }}>
            {`00:${String(timer).padStart(2, "0")}`}
          </Text>
        </Text>

        <TouchableOpacity style={styles.cta} onPress={onSubmit} activeOpacity={0.9}>
          <Text style={styles.ctaText}>Done</Text>
          <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  body: { paddingHorizontal: 24, alignItems: "center" },
  helper: {
    marginTop: 24,
    color: COLORS.subtitle,
    letterSpacing: 1.2,
    fontWeight: "700",
  },
  title: { fontSize: 28, fontWeight: "800", marginTop: 6, color: COLORS.text },
  lock: {
    marginTop: 22,
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  enterOtp: { marginTop: 18, color: COLORS.subtitle, fontWeight: "600" },
  otpRow: {
    marginTop: 22,
    flexDirection: "row",
    gap: 16,
    justifyContent: "center",
  },
  otpBox: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    textAlign: "center",
    fontSize: 18,
    backgroundColor: "#F9FAFB",
  },
  resend: { marginTop: 12, color: COLORS.subtitle },
  cta: {
    marginTop: 20,
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    alignSelf: "stretch",
  },
  ctaText: { color: COLORS.white, fontWeight: "700", fontSize: 16 },
});
