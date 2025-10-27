// FarmerInfoScreen.jsx
import React, { useState } from "react";
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import HeaderBar from "../../components/HeaderBar";
import TabHeader from "../../components/TabHeader";
import Checkbox from "../../components/Checkbox";
import PhotoRow from "../../components/PhotoRow";
import BottomBar from "../../components/BottomBar";
import { BG, BORDER, GREEN, MUTED, TEXT, RADIUS } from "../../theme";
import { usePhotos } from "../../state/PhotosContext";

export default function FarmerInfoScreen({ navigation }) {
  const [tab, setTab] = useState("farmer");
  const [available, setAvailable] = useState(true);
  // const [photos, setPhotos] = useState([]);
  const { farmerAvailable, setFarmerAvailable, farmerPhotos, setFarmerPhotos, resetFarmer } = usePhotos();

  // This CTA finishes the flow — pop to root or go to a designated screen.
  const finishFlow = () => {
    try {
      // If your app has a specific end screen replace this with navigation.navigate("Home" or "Tickets")
      navigation.popToTop();
    } catch (e) {
      navigation.goBack();
    }
  };

  const goToFarm = () => {
    // If you still allow manual jump back to farm screen from here:
    navigation.navigate("FarmInfo");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BG }}>
      <HeaderBar title="Information" onBack={() => navigation.goBack()} onRefresh={() => {}} />

      <TabHeader
        tabs={[{ key: "farm", label: "Farm" },{ key: "farmer", label: "Farmer" }]}
        active={tab}
        onChange={(k) => {
          setTab(k);
          // allow jumping to farm if user taps the Farm tab
          if (k === "farm") goToFarm();
        }}  
      />

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 80 }}>
        <View style={{ height: 18 }} />

        <View style={styles.rowHeader}>
          <Text style={styles.section}>Upload Photo</Text>
          <Text style={styles.plus}>＋</Text>
        </View>
        <View style={styles.divider} />

        <PhotoRow photos={farmerPhotos} setPhotos={setFarmerPhotos} />

        <View style={{ height: 20 }} />

        <TouchableOpacity style={styles.cta} onPress={finishFlow}>
          <Text style={styles.ctaText}>Save & Continue  →</Text>
        </TouchableOpacity>
      </ScrollView>

      <BottomBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  label: { color: TEXT, fontSize: 14, fontWeight: "600" },
  rowHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 18 },
  section: { fontSize: 15, fontWeight: "700", color: TEXT },
  plus: { fontSize: 20, color: GREEN },
  divider: { marginTop: 8, height: 1, backgroundColor: BORDER },
  cta: { backgroundColor: GREEN, height: 46, borderRadius: RADIUS, alignItems: "center", justifyContent: "center", marginTop: 24, alignSelf: "center", paddingHorizontal: 18, minWidth: 220 },
  ctaText: { color: "white", fontWeight: "700" },
});
