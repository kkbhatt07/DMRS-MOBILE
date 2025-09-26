import React from "react";
import { View, TouchableOpacity, Text, StyleSheet } from "react-native";
import { GREEN, MUTED } from "../theme";

export default function TabHeader({ tabs, active, onChange }) {
  return (
    <View style={styles.row}>
      {tabs.map((t) => {
        const is = active === t.key;
        return (
          <TouchableOpacity key={t.key} onPress={() => onChange(t.key)} style={styles.tab}>
            <Text style={[styles.text, is && styles.active]}>{t.label}</Text>
            <View style={[styles.underline, is && { backgroundColor: GREEN }]} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 24, paddingHorizontal: 16, marginTop: 8, marginBottom: 8 },
  tab: { alignItems: "center" },
  text: { fontSize: 14, color: MUTED },
  active: { color: "#0F172A", fontWeight: "600" },
  underline: { marginTop: 6, height: 3, width: 85, borderRadius: 3, backgroundColor: "transparent" }
});
