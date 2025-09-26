import React from "react";
import { SafeAreaView, View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import HeaderBar from "../../components/HeaderBar";
import TabHeader from "../../components/TabHeader";
import PhotoRow from "../../components/PhotoRow";
import { usePhotos } from "../../state/PhotosContext";

const GREEN = "#25C35A";

export default function FarmerPhotoScreen({ navigation }) {
  const { farmerAvailable, setFarmerAvailable, farmerPhotos, setFarmerPhotos, resetFarmer } = usePhotos();
    
  return (
    <SafeAreaView style={s.screen}>
      <HeaderBar onBack={() => navigation.goBack()} onReload={resetFarmer} />

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        <TabHeader
          active="farmer"
          onPressFarmer={() => {}}
          onPressFarm={() => navigation.navigate("FarmInfo")}
        />

        <View style={{ marginTop: 20, paddingHorizontal: 20 }}>
          <Text style={s.label}>Is the farmer available at the field</Text>
          <View style={s.row}>
            <TouchableOpacity onPress={() => setFarmerAvailable(true)} style={s.chk}>
              <View style={[s.radio, farmerAvailable && s.radioOn]} />
              <Text style={s.chkTxt}>Yes</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setFarmerAvailable(false)} style={s.chk}>
              <View style={[s.radio, farmerAvailable === false && s.radioOn]} />
              <Text style={s.chkTxt}>No</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ paddingHorizontal: 20 }}>
          <PhotoRow title="Upload Photo" photos={farmerPhotos} setPhotos={setFarmerPhotos} />
        </View>

        <TouchableOpacity onPress={() => navigation.navigate("FarmerInfo")} style={s.btn} activeOpacity={0.9}>
          <Text style={s.btnTxt}>Save & Continue  →</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={s.bottomNav} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  label: { fontSize: 14, fontWeight: "700", color: "#111" },
  row: { flexDirection: "row", alignItems: "center", gap: 18, marginTop: 10 },
  chk: { flexDirection: "row", alignItems: "center", gap: 8 },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: "#9CA3AF" },
  radioOn: { borderColor: GREEN, backgroundColor: GREEN },
  chkTxt: { fontSize: 14, color: "#111" },

  btn: {
    marginTop: 28,
    alignSelf: "center",
    backgroundColor: GREEN,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  btnTxt: { color: "#fff", fontWeight: "700", fontSize: 16 },

  bottomNav: {
    position: "absolute",
    left: 0, right: 0, bottom: 0,
    height: 64, backgroundColor: "#fff",
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#E5E7EB",
  },
});
