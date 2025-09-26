import React, { useState } from "react";
import { Modal, View, Text, TouchableOpacity, FlatList, StyleSheet } from "react-native";
import { BORDER, GREEN, MUTED, TEXT, RADIUS } from "../theme";

export default function SelectModal({ value, placeholder, options, onChange, label }) {
  const [open, setOpen] = useState(false);
  const display = options.find(o => o.value === value)?.label || placeholder;

  return (
    <>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity style={styles.input} onPress={() => setOpen(true)}>
        <Text style={[styles.value, !value && { color: MUTED }]}>{display}</Text>
        <Text style={styles.chev}>▾</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{placeholder}</Text>
            <FlatList
              data={options}
              keyExtractor={(i) => String(i.value)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.option}
                  onPress={() => { onChange(item.value); setOpen(false); }}
                >
                  <Text style={styles.optText}>{item.label}</Text>
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={styles.sep} />}
            />
            <TouchableOpacity onPress={() => setOpen(false)} style={styles.closeBtn}>
              <Text style={styles.closeTxt}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  label: { marginTop: 14, marginBottom: 6, color: TEXT, fontWeight: "600" },
  input: { borderWidth: 1, borderColor: BORDER, borderRadius: RADIUS, paddingHorizontal: 14, height: 44, justifyContent: "center", flexDirection: "row", alignItems: "center" },
  value: { flex: 1, fontSize: 14, color: TEXT },
  chev: { fontSize: 16 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.3)", justifyContent: "center", padding: 20 },
  sheet: { backgroundColor: "white", borderRadius: RADIUS, padding: 16, maxHeight: "70%" },
  sheetTitle: { fontWeight: "700", fontSize: 16, marginBottom: 8, color: TEXT },
  option: { paddingVertical: 12, paddingHorizontal: 8 },
  optText: { fontSize: 15, color: TEXT },
  sep: { height: 1, backgroundColor: BORDER },
  closeBtn: { marginTop: 12, alignSelf: "flex-end", paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: GREEN },
  closeTxt: { color: "white", fontWeight: "600" }
});
