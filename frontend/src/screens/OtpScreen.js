import React, { useEffect, useRef, useState } from "react";
import { usePhotos } from "../state/PhotosContext";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar,
  Alert,
} from "react-native";

const TOP_PAD = Platform.OS === "android" ? (StatusBar.currentHeight || 0) : 0;
const GREEN = "#25C35A";
const OTP_LEN = 5;       // 5 boxes like your UI
const RESEND_SECS = 30;

export default function OtpScreen({ navigation }) {
  const [code, setCode] = useState(Array(OTP_LEN).fill(""));
  const [timeLeft, setTimeLeft] = useState(RESEND_SECS);
  const inputs = useRef([]);

  useEffect(() => {
    setTimeLeft(RESEND_SECS);
    const id = setInterval(() => setTimeLeft(t => (t > 0 ? t - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);

  const setDigit = (idx, val) => {
    const v = val.replace(/[^\d]/g, "").slice(-1);
    const next = [...code];
    next[idx] = v;
    setCode(next);
    if (v && idx < OTP_LEN - 1) inputs.current[idx + 1]?.focus();
  };

  const onKeyPress = (idx, e) => {
    if (e.nativeEvent.key === "Backspace" && !code[idx] && idx > 0) {
      inputs.current[idx - 1]?.focus();
    }
  };

  const handleResend = () => {
    if (timeLeft > 0) return;
    setTimeLeft(RESEND_SECS);
    Alert.alert("OTP", "Resent a new OTP (mock).");
  };

  const handleDone = () => {
    const token = code.join("");
    if (token.length !== OTP_LEN) {
      Alert.alert("Invalid OTP", `Please enter ${OTP_LEN} digits.`);
      return;
    }
    navigation.replace("FarmerHomeScreen");
  };

  return (
    <SafeAreaView style={s.screen}>
      {/* Close X */}
      <TouchableOpacity style={s.closeBtn} onPress={() => navigation.goBack()} hitSlop={10}>
        <Text style={s.closeTxt}>✕</Text>
      </TouchableOpacity>

      <View style={s.content}>
        <Text style={s.lead}>LET US HELP YOU TO</Text>
        <Text style={s.title}><Text style={s.titleGreen}>Monitor your field.</Text></Text>

        {/* Lock badge */}
        <View style={s.badge}><Text style={s.lock}>🔒</Text></View>

        <Text style={s.enterOtp}>Enter OTP</Text>

        {/* OTP inputs */}
        <View style={s.otpRow}>
          {Array.from({ length: OTP_LEN }).map((_, i) => (
            <TextInput
              key={i}
              ref={r => (inputs.current[i] = r)}
              value={code[i]}
              onChangeText={t => setDigit(i, t)}
              onKeyPress={e => onKeyPress(i, e)}
              keyboardType="number-pad"
              returnKeyType="done"
              maxLength={1}
              style={[s.otpBox, code[i] ? s.otpFilled : null]}
              autoFocus={i === 0}
            />
          ))}
        </View>

        {/* Resend */}
        <View style={s.resendRow}>
          <TouchableOpacity disabled={timeLeft > 0} onPress={handleResend}>
            <Text style={[s.resend, timeLeft === 0 ? s.resendActive : null]}>
              Resend OTP
            </Text>
          </TouchableOpacity>
          <Text style={s.timer}>
            {`  ${String(Math.floor(timeLeft / 60)).padStart(2, "0")}:${String(timeLeft % 60).padStart(2, "0")}`}
          </Text>
        </View>

        {/* Done */}
        <TouchableOpacity style={s.btn} activeOpacity={0.9} onPress={handleDone}>
          <Text style={s.btnText}>Done   →</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },

  closeBtn: { position: "absolute", top: TOP_PAD + 8, right: 16, zIndex: 10 },
  closeTxt: { fontSize: 18, color: "#111" },

  content: {
    flex: 1,
    paddingTop: TOP_PAD + 8,
    paddingHorizontal: 20,
    alignItems: "center",
  },

  lead: { marginTop: 12, fontSize: 12, letterSpacing: 1.2, color: "#6B7280", fontWeight: "700" },
  title: { marginTop: 6, fontSize: 28, lineHeight: 34, fontWeight: "800", color: "#111", textAlign: "center" },
  titleGreen: { color: GREEN },

  badge: {
    marginTop: 16,
    width: 84, height: 84, borderRadius: 42,
    backgroundColor: "#E5F8EE", alignItems: "center", justifyContent: "center",
  },
  lock: { fontSize: 28 },

  enterOtp: { marginTop: 14, fontSize: 13, color: "#111" },

  otpRow: { marginTop: 14, flexDirection: "row", gap: 12 },
  otpBox: {
    width: 44, height: 44, borderRadius: 10,
    borderWidth: 1, borderColor: "#E5E7EB",
    textAlign: "center", fontSize: 18, color: "#111", backgroundColor: "#fff",
  },
  otpFilled: { borderColor: GREEN },

  resendRow: {
    width: "100%", paddingHorizontal: 12, marginTop: 10,
    flexDirection: "row", justifyContent: "flex-end", alignItems: "center",
  },
  resend: { fontSize: 13, color: "#6B7280" },
  resendActive: { color: GREEN, fontWeight: "700" },
  timer: { fontSize: 13, color: "#6B7280" },

  btn: {
    marginTop: 18,
    backgroundColor: GREEN,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
    alignSelf: "center",
  },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
