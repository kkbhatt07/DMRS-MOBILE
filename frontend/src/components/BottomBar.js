import React from "react";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { BORDER } from "../theme";

export default function BottomBar() {
  const navigation = useNavigation();

  return (
    <View style={styles.bottomNav}>
      {/* <TouchableOpacity onPress={() => navigation.navigate("Home")}>
        <Ionicons name="home-outline" size={28} color="#000" />
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate("ClaimsList")}>
        <Ionicons name="document-text-outline" size={28} color="#000" />
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate("FarmerMapReport")}>
        <Ionicons name="map-outline" size={28} color="#000" />
      </TouchableOpacity>

      <TouchableOpacity onPress={() => alert("Download Report")}>
        <Ionicons name="download-outline" size={28} color="#000000ff" />
      </TouchableOpacity> */}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNav: {
    borderTopWidth: 1,
    borderTopColor: BORDER,
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    backgroundColor: "#fff",
  },
});
