import React, { useState } from "react";
import { usePhotos } from "../state/PhotosContext";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  Pressable,
  StyleSheet,
  Image,
  StatusBar,
  Platform,
  Alert,
} from "react-native";


let translateIcon;
try {
  // comment this line if you don't have the file yet
  translateIcon = require("../../assets/translate_logo.png");
} catch (e) {
  translateIcon = null;
}

export default function LanguageScreen({ navigation }) {
  const [lang, setLang] = useState("en"); // "en" | "hi"

  const onSkip = () => {
    if (navigation?.navigate) navigation.navigate("UserType");
    else Alert.alert("Skip", "Pretend we navigated to the next screen 🙂");
  };

  const onSave = () => {
    if (navigation?.navigate) navigation.navigate("UserType");
  };

  return (
    <SafeAreaView style={s.screen}>
      {/* Absolute Skip (always visible on Android/iOS) */}
      <TouchableOpacity
        style={s.skipBtn}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        onPress={onSkip}
      >
        <Text style={s.skipText}>Skip</Text>
      </TouchableOpacity>

      <View style={s.content}>
        {translateIcon ? (
            <Image source={translateIcon} style={s.icon} resizeMode="contain" />
          ) : (
            <View style={[s.icon, s.iconFallback]} />
          )}
        {/* Header row with icon + headings */}
        <View style={s.headRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>Choose Your Preferred Language</Text>
            <Text style={s.subtitle}>Please Select Your Language</Text>
          </View>
        </View>

        {/* Options card */}
        <View style={s.card}>
          <Pressable style={s.optionRow} onPress={() => setLang("en")}>
            <Radio selected={lang === "en"} />
            <Text style={s.optionText}>English</Text>
          </Pressable>

          <View style={s.divider} />

          <Pressable style={s.optionRow} onPress={() => setLang("hi")}>
            <Radio selected={lang === "hi"} />
            <Text style={s.optionText}>हिंदी</Text>
          </Pressable>
        </View>

        {/* Save button (compact) */}
      </View>
      <TouchableOpacity style={s.btn} activeOpacity={0.85} onPress={onSave}>
          <Text style={s.btnText}>Save & Continue  →</Text>
        </TouchableOpacity>
    </SafeAreaView>
  );
}

function Radio({ selected }) {
  return (
    <View style={s.radioOuter}>
      {selected ? <View style={s.radioInner} /> : null}
    </View>
  );
}

const TOP_PAD = Platform.OS === "android" ? (StatusBar.currentHeight || 0) : 0;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },

  // Absolute Skip button
  skipBtn: {
    position: "absolute",
    top: TOP_PAD + 8,
    right: 16,
    zIndex: 10,
    padding: 6,
  },
  skipText: {
    fontSize: 14,
    color: "#111",
    fontWeight: "600",
  },

  content: {
    flex: 1,
    paddingTop: TOP_PAD + 8,
    paddingBottom:100, // clear status bar
    paddingHorizontal: 20,
  },

  headRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 30,
    marginBottom: 16,
    gap: 12,
  },
  icon: {
    width: 70,
    height: 70,
    marginTop:80,
    marginRight: 12,
    opacity: 0.9,
  },
  iconFallback: {
    backgroundColor: "#E5E7EB",
    borderRadius: 12,
  },

  title: {
    paddingVertical:10,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "800",
    color: "#111",
  },
  subtitle: {
    marginTop: 6,
    fontSize: 13,
    color: "#6B7280",
  },

  card: {
    marginTop: 14,
    borderRadius: 12,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 2,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#E5E7EB",
    marginHorizontal: 16,
  },
  optionText: {
    marginLeft: 12,
    fontSize: 16,
    color: "#111",
  },

  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#111",
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#111",
  },

  btn: {
  marginBottom: 50,
  backgroundColor: "#25C35A",
  paddingVertical: 14,
  borderRadius: 5,
  alignItems: "center",
  width: 190,                
  alignSelf: "center",  
  },
  btnText: {
    color: "#fff",
    fontWeight: "300",
    fontSize: 16,
  },
});
