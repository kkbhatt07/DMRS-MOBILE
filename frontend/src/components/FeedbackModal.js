// src/components/FeedbackModal.js
import React, { useState } from "react";
import { View, Text, TouchableOpacity, Modal, TextInput, StyleSheet } from "react-native";
import { GREEN, RADIUS, TEXT, BORDER } from "../theme";

const faces = ["😔", "☹️", "😐", "🙂", "😁"];

export default function FeedbackModal({ visible, onClose }) {
  const [rating, setRating] = useState(null);
  const [text, setText] = useState("");

  const send = () => {
    // send feedback logic here
    onClose();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Feedback</Text>
          <Text style={styles.subtitle}>How was your experience?</Text>

          <View style={styles.facesRow}>
            {faces.map((f, i) => (
              <TouchableOpacity key={i} onPress={() => setRating(i)}>
                <Text style={[styles.face, rating === i && { fontSize: 38 }]}>{f}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={styles.input}
            placeholder="Suggest anything we can improve.."
            value={text}
            onChangeText={setText}
            multiline
          />

          <TouchableOpacity style={styles.cta} onPress={send}>
            <Text style={styles.ctaText}>Send Feedback</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.3)", justifyContent: "center", alignItems: "center" },
  card: { backgroundColor: "white", borderRadius: RADIUS, padding: 20, width: "85%" },
  title: { fontSize: 20, fontWeight: "700", color: TEXT, marginBottom: 8 },
  subtitle: { fontSize: 16, marginBottom: 14 },
  facesRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 16 },
  face: { fontSize: 34 },
  input: { borderWidth: 1, borderColor: BORDER, borderRadius: RADIUS, minHeight: 80, padding: 10, textAlignVertical: "top", marginBottom: 16 },
  cta: { backgroundColor: GREEN, borderRadius: RADIUS, height: 48, justifyContent: "center", alignItems: "center" },
  ctaText: { color: "white", fontWeight: "700", fontSize: 16 },
});
