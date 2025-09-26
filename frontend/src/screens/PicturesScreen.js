import React, { useState, useEffect } from "react";
import { SafeAreaView, View, Text, Image, TouchableOpacity, StyleSheet, Dimensions } from "react-native";
import HeaderBar from "../components/HeaderBar";
import TabHeader from "../components/TabHeader";
import BottomBar from "../components/BottomBar";
import * as ImagePicker from "expo-image-picker";
import { BG, GREEN, RADIUS } from "../theme";

const { width, height } = Dimensions.get("window");

export default function PicturesScreen({ navigation, route }) {
  const { images: initialImages = [], startIndex = 0 } = route.params || {};
  const [images, setImages] = useState(initialImages);
  const [idx, setIdx] = useState(startIndex);

  useEffect(() => {
    // keep index valid if images list changes
    if (idx > images.length - 1) setIdx(0);
  }, [images, idx]);

  const add = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!r.canceled) setImages((p) => [...p, ...r.assets.map((a) => a.uri)]);
  };

  const next = () => {
    if (images.length === 0) return add();
    setIdx((i) => (i + 1) % images.length);
  };

  const backToFarmInfo = () => navigation.goBack();

  const img = images[idx];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BG }}>
      <HeaderBar title="Information" onBack={backToFarmInfo} onRefresh={() => {}} />
      <TabHeader
        tabs={[
          { key: "farmer", label: "Farmer" },
          { key: "farm", label: "Farm" },
          { key: "pictures", label: "Pictures" },
        ]}
        active="pictures"
        onChange={(k) => {
          // Any tab change leaves preview and returns to FarmInfo/Farmer
          if (k === "farm") backToFarmInfo();
          if (k === "farmer") navigation.navigate("FarmerInfo");
        }}
      />

      {img ? (
        <Image source={{ uri: img }} resizeMode="cover" style={{ width, height: height - 220 }} />
      ) : (
        <View style={styles.placeholder}>
          <Text>No farm photos yet</Text>
          <TouchableOpacity onPress={add} style={styles.pickBtn}>
            <Text style={{ color: "white", fontWeight: "700" }}>Add Photo</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={{ padding: 16, gap: 12 }}>
        <TouchableOpacity onPress={next} style={styles.cta}>
          <Text style={styles.ctaText}>{images.length ? "Next" : "Add a photo"}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={backToFarmInfo} style={[styles.cta, styles.secondary]}>
          <Text style={[styles.ctaText, { color: GREEN }]}>Continue to information</Text>
        </TouchableOpacity>
      </View>

      <BottomBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  placeholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  pickBtn: { marginTop: 12, backgroundColor: GREEN, paddingHorizontal: 16, height: 44, borderRadius: RADIUS, justifyContent: "center", alignItems: "center" },
  cta: { backgroundColor: GREEN, height: 46, borderRadius: RADIUS, alignItems: "center", justifyContent: "center" },
  secondary: { backgroundColor: "white", borderWidth: 2, borderColor: GREEN },
  ctaText: { color: "white", fontWeight: "700" },
});
