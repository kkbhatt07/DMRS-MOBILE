import React from "react";
import { SafeAreaView, View, TouchableOpacity, Text, StyleSheet } from "react-native";

export default function HeaderBar({ onBack, onReload }) {
  return (
    <SafeAreaView style={{ backgroundColor: "#fff" }}>
      <View style={s.top}>
        <TouchableOpacity style={s.btn} onPress={onBack} hitSlop={12}>
          <Text style={s.icon}>←</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.btn} onPress={onReload} hitSlop={12}>
          <Text style={s.icon}>↻</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  top: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  btn: {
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
  icon: { fontSize: 18, color: "#111" },
});
