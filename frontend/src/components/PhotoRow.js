import React from "react";
import { View, Image, TouchableOpacity, StyleSheet } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Feather, AntDesign } from "@expo/vector-icons"; // ✅ Expo icons
import { BORDER, GREEN } from "../theme";

export default function PhotoRow({ photos, setPhotos, onPressPhoto }) {
  const pickImage = async () => {
    const res = await ImagePicker.requestMediaLibraryPermissionsAsync();
    console.log("pickImage", res);

    if (!res.granted) return;

    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!r.canceled) setPhotos((p) => [...p, ...r.assets.map((a) => a.uri)]);
  };

  const takePhoto = async () => {
    const res = await ImagePicker.requestCameraPermissionsAsync();
    console.log("takePhoto", res);

    if (!res.granted) return;
    const r = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!r.canceled) setPhotos((p) => [...p, ...r.assets.map((a) => a.uri)]);
  };

  const removeAt = (idx) => setPhotos((p) => p.filter((_, i) => i !== idx));

  return (
    <View style={styles.wrap}>
      {/* ✅ Camera Button */}
      <TouchableOpacity onPress={takePhoto} style={styles.addCircle}>
        <Feather name="camera" size={26} color={GREEN} />
      </TouchableOpacity>

      {photos.map((uri, i) => (
        <TouchableOpacity
          key={uri + i}
          style={styles.thumbWrap}
          onPress={() => onPressPhoto?.(uri, i)}
          activeOpacity={0.8}
        >
          <Image source={{ uri }} style={styles.thumb} />
          {/* ✅ Delete Button */}
          <TouchableOpacity style={styles.delete} onPress={() => removeAt(i)}>
            <Feather name="trash-2" size={12} color="#111" />
          </TouchableOpacity>
        </TouchableOpacity>
      ))}

      {/* ✅ Plus Button */}
      <TouchableOpacity onPress={pickImage} style={[styles.plus, styles.addCircleSmall]}>
        <AntDesign name="plus" size={16} color={GREEN} />
      </TouchableOpacity>
    </View>
  );
}

const CIRCLE = 72;
const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 10,
    flexWrap: "wrap",
  },
  addCircle: {
    width: CIRCLE + 6,
    height: CIRCLE + 6,
    borderRadius: (CIRCLE + 6) / 2,
    borderWidth: 2,
    borderColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
  },
  addCircleSmall: {
    width: CIRCLE / 2,
    height: CIRCLE / 2,
    borderRadius: CIRCLE / 4,
    borderWidth: 2,
    borderColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
  },
  plus: {},
  thumbWrap: { position: "relative" },
  thumb: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    borderWidth: 2,
    borderColor: GREEN,
  },
  delete: {
    position: "absolute",
    right: -6,
    bottom: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
});
