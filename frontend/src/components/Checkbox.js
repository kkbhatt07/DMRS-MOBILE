import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { GREEN, BORDER, TEXT } from "../theme";

export default function Checkbox({ label, checked, onChange }) {
  return (
    <TouchableOpacity onPress={() => onChange(!checked)} style={styles.row}>
      <View style={[styles.box, checked && { borderColor: GREEN, backgroundColor: "transparent" }]}>
        {checked ? <Text style={styles.tick}>✓</Text> : null}
      </View>
      <Text style={styles.label}>{label}</Text>
    </TouchableOpacity>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  box: { width: 18, height: 18, borderRadius: 4, borderWidth: 2, borderColor: BORDER, alignItems: "center", justifyContent: "center" },
  tick: { fontSize: 14, color: GREEN, lineHeight: 14 },
  label: { color: TEXT, fontSize: 14 }
});
