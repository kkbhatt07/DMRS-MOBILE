// src/screens/ForecastingSurveyScreen.js
import React, { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
  Image,
  ActivityIndicator,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";

const API_BASE = "http://10.39.244.253:8000/api/v1"; // change if needed

const C = {
  primary: "#22C36B",
  white: "#FFFFFF",
  text: "#111827",
  muted: "#6B7280",
  border: "#E5E7EB",
};

export default function ForecastingSurveyScreen({ navigation }) {
  const [district, setDistrict] = useState("");
  const [village, setVillage] = useState("");
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState(null); // { uri, name, type }
  const [loading, setLoading] = useState(false);
  const [responses, setResponses] = useState([
    // placeholder sample data
    { id: "1", district: "Amroha", village: "Village A", status: "Submitted" },
    { id: "2", district: "Amroha", village: "Village B", status: "Submitted" },
  ]);

  // pick image from library
  async function pickImage() {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Permission required", "Please allow access to photos.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
        base64: false,
      });
      if (!result.cancelled) {
        const uri = result.uri;
        // create filename & type heuristics
        const name = uri.split("/").pop();
        const match = /\.(\w+)$/.exec(name || "");
        const ext = match ? match[1].toLowerCase() : "jpg";
        const type = `image/${ext === "jpg" ? "jpeg" : ext}`;
        setPhoto({ uri, name, type });
      }
    } catch (err) {
      console.error("pickImage error", err);
      Alert.alert("Error", "Could not pick image. See console.");
    }
  }

  // take photo with camera
  async function takePhoto() {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Permission required", "Please allow camera access.");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        quality: 0.7,
        base64: false,
      });
      if (!result.cancelled) {
        const uri = result.uri;
        const name = uri.split("/").pop();
        const match = /\.(\w+)$/.exec(name || "");
        const ext = match ? match[1].toLowerCase() : "jpg";
        const type = `image/${ext === "jpg" ? "jpeg" : ext}`;
        setPhoto({ uri, name, type });
      }
    } catch (err) {
      console.error("takePhoto error", err);
      Alert.alert("Error", "Could not take photo. See console.");
    }
  }

  // submit survey: upload to backend (multipart/form-data)
  async function submitSurvey() {
    if (!district.trim() || !village.trim()) {
      Alert.alert("Required", "Please enter district and village.");
      return;
    }

    setLoading(true);
    try {
      // Build form data
      const form = new FormData();
      form.append("district", district.trim());
      form.append("village", village.trim());
      form.append("notes", notes.trim());

      if (photo && photo.uri) {
        // iOS/Android file handling
        const uri = photo.uri;
        let name = photo.name || uri.split("/").pop();
        // Ensure name has extension
        if (!/\.\w+$/.test(name)) name = `${name}.jpg`;
        form.append("photo", {
          uri,
          name,
          type: photo.type || "image/jpeg",
        });
      }

      // change endpoint if different; using /forecast_surveys
      const url = `${API_BASE}/forecast_surveys`;
      const resp = await fetch(url, {
        method: "POST",
        body: form,
        // IMPORTANT: do not set Content-Type header! Let fetch set the boundary.
      });

      if (!resp.ok) {
        const text = await resp.text();
        console.error("submitSurvey server error:", resp.status, text);
        Alert.alert("Upload failed", `Server returned ${resp.status}`);
        setLoading(false);
        return;
      }

      const json = await resp.json();
      // Add to local list (server returns saved doc)
      const saved = json.data || json;
      const newItem = {
        id: saved._id || String(Date.now()),
        district: saved.district,
        village: saved.village,
        status: saved.status || "Submitted",
        notes: saved.notes || notes,
        photo_url: saved.photo_url || null,
      };
      setResponses((p) => [newItem, ...p]);
      setDistrict("");
      setVillage("");
      setNotes("");
      setPhoto(null);
      Alert.alert("Saved", "Forecasting survey uploaded.");
    } catch (err) {
      console.error("submitSurvey error", err);
      Alert.alert("Error", "Failed to upload. See console for details.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="chevron-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Forecasting survey</Text>
      </View>

      <View style={s.content}>
        <Text style={s.label}>District</Text>
        <TextInput
          style={s.input}
          placeholder="Enter district"
          value={district}
          onChangeText={setDistrict}
          placeholderTextColor={C.muted}
        />

        <Text style={[s.label, { marginTop: 12 }]}>Village</Text>
        <TextInput
          style={s.input}
          placeholder="Enter village"
          value={village}
          onChangeText={setVillage}
          placeholderTextColor={C.muted}
        />

        <Text style={[s.label, { marginTop: 12 }]}>Notes / Observations</Text>
        <TextInput
          style={[s.input, { height: 90 }]}
          placeholder="e.g. sowing status, expected yield, pest signs..."
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholderTextColor={C.muted}
        />

        <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
          <TouchableOpacity style={s.photoBtn} onPress={pickImage}>
            <Text style={s.photoBtnText}>Pick photo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.photoBtn, { backgroundColor: "#0b74de" }]} onPress={takePhoto}>
            <Text style={[s.photoBtnText, { color: "#fff" }]}>Take photo</Text>
          </TouchableOpacity>
        </View>

        {photo ? (
          <View style={{ marginTop: 12, alignItems: "center" }}>
            <Image source={{ uri: photo.uri }} style={{ width: 180, height: 120, borderRadius: 8 }} resizeMode="cover" />
            <Text style={{ color: C.muted, marginTop: 6 }}>{photo.name || photo.uri.split("/").pop()}</Text>
            <TouchableOpacity style={[s.photoBtn, { marginTop: 8 }]} onPress={() => setPhoto(null)}>
              <Text style={s.photoBtnText}>Remove photo</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <TouchableOpacity style={s.submitBtn} onPress={submitSurvey} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.submitText}>Submit survey</Text>}
        </TouchableOpacity>

        <Text style={[s.sectionTitle, { marginTop: 18 }]}>Recent surveys</Text>

        <FlatList
          style={{ marginTop: 8 }}
          data={responses}
          keyExtractor={(i) => i.id}
          renderItem={({ item }) => (
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.rowTitle}>
                  {item.village} — {item.district}
                </Text>
                <Text style={s.rowMeta}>
                  {item.notes ? item.notes : "No notes"} • {item.status}
                </Text>
                {item.photo_url ? (
                  <Image source={{ uri: item.photo_url }} style={{ width: 120, height: 80, marginTop: 8, borderRadius: 6 }} />
                ) : null}
              </View>
            </View>
          )}
          ItemSeparatorComponent={() => <View style={s.sep} />}
          ListEmptyComponent={() => (
            <Text style={{ color: C.muted, marginTop: 8 }}>
              No surveys yet.
            </Text>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.white },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderColor: C.border,
  },
  headerTitle: { fontSize: 18, fontWeight: "700", marginLeft: 8, color: C.text },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  content: { padding: 16 },
  label: { color: C.muted, fontSize: 13, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: C.text,
    fontSize: 14,
  },
  photoBtn: {
    marginTop: 10,
    backgroundColor: "#f3f4f6",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  photoBtnText: { color: C.text, fontWeight: "700" },
  submitBtn: {
    marginTop: 14,
    backgroundColor: C.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  submitText: { color: C.white, fontWeight: "700" },
  sectionTitle: { fontWeight: "700", color: C.text, fontSize: 16 },
  row: { paddingVertical: 12, flexDirection: "row", alignItems: "center" },
  rowTitle: { fontWeight: "700", color: C.text },
  rowMeta: { color: C.muted, marginTop: 4, fontSize: 12 },
  sep: { height: 1, backgroundColor: C.border, marginVertical: 6 },
});
