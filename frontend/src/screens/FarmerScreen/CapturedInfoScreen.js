import React from "react";
import { SafeAreaView, View, Text, Image, StyleSheet, ScrollView } from "react-native";
import HeaderBar from "../../components/HeaderBar";
import { usePhotos } from "../../state/PhotosContext";

const Row = ({ label, value }) => (
  <View style={s.row}>
    <Text style={s.label}>{label}</Text>
    <Text style={s.value}>{value ?? "-"}</Text>
  </View>
);

export default function CapturedInfoScreen({ navigation }) {
  const { farmerAvailable, farmerPhotos, farmPhotos, farmForm, resetAll } = usePhotos();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <HeaderBar onBack={() => navigation.goBack()} onReload={resetAll} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <Text style={s.h1}>Captured Information</Text>

        <Text style={s.h2}>Farmer</Text>
        <Row label="Available at field" value={farmerAvailable === null ? "-" : farmerAvailable ? "Yes" : "No"} />
        <View style={s.thumbRow}>
          {farmerPhotos.map((p) => <Image key={p.id} source={{ uri: p.uri }} style={s.thumb} />)}
          {farmerPhotos.length === 0 && <Text style={s.empty}>No photos</Text>}
        </View>

        <Text style={s.h2}>Farm</Text>
        <Row label="Crops damaged" value={farmForm.crop || "-"} />
        <Row label="Extremity" value={farmForm.extremity || "-"} />
        <Row label="Support required" value={farmForm.support || "-"} />
        <Row label="Survey number" value={farmForm.survey || "-"} />
        <View style={s.thumbRow}>
          {farmPhotos.map((p) => <Image key={p.id} source={{ uri: p.uri }} style={s.thumb} />)}
          {farmPhotos.length === 0 && <Text style={s.empty}>No photos</Text>}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  h1: { fontSize: 20, fontWeight: "800", color: "#111" },
  h2: { marginTop: 18, marginBottom: 8, fontSize: 16, fontWeight: "800", color: "#111" },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  label: { color: "#6B7280" },
  value: { color: "#111", fontWeight: "700" },
  thumbRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 8 },
  thumb: { width: 72, height: 72, borderRadius: 10 },
  empty: { color: "#6B7280" },
});
