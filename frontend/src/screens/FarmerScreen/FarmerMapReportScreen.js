import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ImageBackground,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import FieldImg from "../../../assets/map-sample.png";  

// ✅ Farmer Data with individual size & position
const farmerData = [
  { 
    id: "45", 
    crop: "Potato", 
    area: "1 Ha", 
    color: "#cc9f2eff", 
    position: { top: 160, left: 70 },
    size: { width: 140, height: 140 }
  },
  { 
    id: "46", 
    crop: "Wheat", 
    area: "1 Ha", 
    color: "#f1c40f", 
    position: { top: 430, left: 80 },
    size: { width: 140, height: 130 }
  },
  { 
    id: "47", 
    crop: "Potato", 
    area: "1 Ha", 
    color: "#2ecc71", 
    position: { top: 300, left: 80 },
    size: { width: 260, height: 130 }
  }
];

export default function FarmerMapReportScreen({ navigation }) {
  const [filterVisible, setFilterVisible] = useState(false);
  const [surveyNumber, setSurveyNumber] = useState("");

  // Apply filter
  const filteredData =
    surveyNumber.trim() === ""
      ? farmerData
      : farmerData.filter((f) => f.id === surveyNumber);

  return (
    <View style={styles.container}>
      {/* Map Background (use image or solid color if no map image) */}
      <ImageBackground
        source={FieldImg} // ⬅️ replace with local map or Google Maps later
        style={styles.map}
      >
        {/* Back + Filter Buttons */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={28} color="#000" />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setFilterVisible(true)}>
            <MaterialCommunityIcons name="filter" size={28} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Render Fields */}
        {filteredData.map((field) => (
          <View
            key={field.id}
            style={[
              styles.plot,
              {
                backgroundColor: field.color,
                top: field.position.top,
                left: field.position.left,
                width: field.size.width,
                height: field.size.height,
              },
            ]}
          >
            <Text style={styles.cropText}>{field.crop}</Text>
            <Text style={styles.areaText}>{field.area}</Text>
          </View>
        ))}
      </ImageBackground>

      {/* -------- Bottom Navigation -------- */}
      <View style={styles.bottomNav}>
        <TouchableOpacity onPress={() => navigation.navigate("Home")}>
          <Ionicons name="home-outline" size={28} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate("ClaimsList")}>
          <Ionicons name="document-text-outline" size={28} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate("FarmerMapReport")}>
          <Ionicons name="map-outline" size={28} color="green" />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => alert("Download Report")}>
          <Ionicons name="download-outline" size={28} color="#000" />
        </TouchableOpacity>
      </View>

      {/* -------- Filter Modal -------- */}
      <Modal visible={filterVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Filters</Text>

            <Text style={styles.label}>Survey Number</Text>
            <TextInput
              value={surveyNumber}
              onChangeText={setSurveyNumber}
              placeholder="Enter Survey No"
              style={styles.input}
            />

            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => setFilterVisible(false)}
            >
              <Text style={styles.applyText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// -------- Styles --------
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  map: { flex: 1, resizeMode: "cover" },

  topBar: {
    position: "absolute",
    top: 40,
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: 10,
  },

  plot: {
    position: "absolute",
    borderRadius: 0,
    justifyContent: "center",
    alignItems: "center",
    opacity: 0.5,
  },
  cropText: { fontWeight: "bold", color: "#000" },
  areaText: { color: "#000", fontSize: 12 },

  bottomNav: {
    height: 60,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderColor: "#ddd",
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBox: {
    width: "80%",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 10 },
  label: { marginTop: 10, fontSize: 14, fontWeight: "500" },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 8,
    marginTop: 5,
  },
  applyBtn: {
    marginTop: 20,
    backgroundColor: "#2ecc71",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  applyText: { color: "#fff", fontWeight: "bold" },
});
