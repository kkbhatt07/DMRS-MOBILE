// src/components/SuccessPopup.js
import React from "react";
import { Modal, View, Text, StyleSheet } from "react-native";
import { GREEN, RADIUS, TEXT } from "../theme";

export default function SuccessPopup({ visible, ticket }) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.check}>✅</Text>
          <Text style={styles.ticket}>#{ticket}</Text>
          <Text style={styles.msg}>Ticket Sent Successfully</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.3)" },
  card: { backgroundColor: "white", borderRadius: RADIUS, padding: 24, alignItems: "center" },
  check: { fontSize: 48, marginBottom: 8 },
  ticket: { fontSize: 18, fontWeight: "700", color: TEXT },
  msg: { fontSize: 16, marginTop: 4 },
});
