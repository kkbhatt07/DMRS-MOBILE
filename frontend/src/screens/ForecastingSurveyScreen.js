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
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";

const API_BASE = "http://10.128.115.253:8000/api/v1"; // change if needed

const C = {
  primary: "#22C36B",
  primaryDark: "#1aa858",
  white: "#FFFFFF",
  text: "#111827",
  muted: "#6B7280",
  border: "#E5E7EB",
  card: "#F8FAFC",
  danger: "#EF4444",
  shadow: "#000",
};

export default function ForecastingSurveyScreen({ navigation }) {
  const [district, setDistrict] = useState("");
  const [village, setVillage] = useState("");
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState(null); // { uri, name, type }
  const [loading, setLoading] = useState(false);
  const [responses, setResponses] = useState([
    // placeholder sample data
    { id: "1", district: "Amroha", village: "Village A", status: "Submitted", notes: "Sowing done" },
    { id: "2", district: "Amroha", village: "Village B", status: "Submitted", notes: "Pest signs observed" },
  ]);

  // ---- helpers for multiple expo-image-picker result shapes ----
  function extractUri(result) {
    // older SDKs: { cancelled: false, uri: '...' }
    // newer SDKs: { cancelled: false, assets: [{ uri: '...', fileName?, type? }] }
    if (!result) return null;
    if (result.uri) return result.uri;
    if (Array.isArray(result.assets) && result.assets.length > 0) return result.assets[0].uri;
    // some platforms use `result.cancelled === false` and result may contain other fields; fallback null
    return null;
  }

  function extractNameAndType(result, fallbackUri) {
    if (Array.isArray(result.assets) && result.assets.length > 0) {
      const asset = result.assets[0];
      // fileName is provided on some platforms; type sometimes provided as asset.type or asset.mimeType
      const name = asset.fileName || asset.uri?.split?.("/").pop();
      const type = asset.type || asset.mimeType || undefined;
      return { name, type };
    }
    // fallback: derive from uri if possible
    const name = fallbackUri ? fallbackUri.split("/").pop() : undefined;
    return { name, type: undefined };
  }

  // ---- pick image from library (robust to SDK shapes) ----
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

      // handle both 'cancelled' and 'canceled' naming
      if (result.cancelled || result.canceled) return;

      const uri = extractUri(result);
      if (!uri) {
        console.warn("pickImage: no uri in result", result);
        Alert.alert("Error", "Could not read selected image. Try again.");
        return;
      }

      const { name: rawName, type: rawType } = extractNameAndType(result, uri);
      const nameCandidate = rawName || uri.split("/").pop() || `photo_${Date.now()}.jpg`;
      const match = /\.(\w+)$/.exec(nameCandidate || "");
      const ext = match ? match[1].toLowerCase() : "jpg";
      const mimeType = rawType || `image/${ext === "jpg" ? "jpeg" : ext}`;

      setPhoto({ uri, name: nameCandidate, type: mimeType });
    } catch (err) {
      console.error("pickImage error", err);
      Alert.alert("Error", "Could not pick image. See console.");
    }
  }

  // ---- take photo with camera (robust to SDK shapes) ----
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

      if (result.cancelled || result.canceled) return;

      const uri = extractUri(result);
      if (!uri) {
        console.warn("takePhoto: no uri in result", result);
        Alert.alert("Error", "Could not capture image. Try again.");
        return;
      }

      const { name: rawName, type: rawType } = extractNameAndType(result, uri);
      const nameCandidate = rawName || uri.split("/").pop() || `photo_${Date.now()}.jpg`;
      const match = /\.(\w+)$/.exec(nameCandidate || "");
      const ext = match ? match[1].toLowerCase() : "jpg";
      const mimeType = rawType || `image/${ext === "jpg" ? "jpeg" : ext}`;

      setPhoto({ uri, name: nameCandidate, type: mimeType });
    } catch (err) {
      console.error("takePhoto error", err);
      Alert.alert("Error", "Could not take photo. See console.");
    }
  }

  // ---- submit survey: upload to backend (multipart/form-data) ----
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
        district: saved.district || district.trim(),
        village: saved.village || village.trim(),
        status: saved.status || "Submitted",
        notes: saved.notes || notes,
        photo_url: saved.photo_url || (photo ? photo.uri : null),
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

  // ---- render helpers ----
  function renderResponseItem({ item }) {
    return (
      <View style={styles.cardRow}>
        <View style={styles.rowLeft}>
          <Text style={styles.rowTitle}>
            {item.village} <Text style={styles.rowSubtitle}>• {item.district}</Text>
          </Text>
          <Text style={styles.rowMeta} numberOfLines={2}>
            {item.notes ? item.notes : "No notes"}
          </Text>
          <View style={styles.rowBottom}>
            <View style={[styles.statusPill, item.status === "Submitted" ? styles.statusSubmitted : styles.statusOther]}>
              <Text style={styles.statusText}>{item.status}</Text>
            </View>
            <Text style={styles.timestamp}>just now</Text>
          </View>
        </View>

        {item.photo_url ? (
          <Image source={{ uri: item.photo_url }} style={styles.thumb} />
        ) : (
          <View style={styles.thumbPlaceholder}>
            <Ionicons name="image-outline" size={22} color={C.muted} />
          </View>
        )}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={C.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Forecasting survey</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.formCard}>
            <Text style={styles.formLabel}>District</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter district"
              value={district}
              onChangeText={setDistrict}
              placeholderTextColor={C.muted}
              autoCorrect={false}
            />

            <Text style={[styles.formLabel, { marginTop: 12 }]}>Village</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter village"
              value={village}
              onChangeText={setVillage}
              placeholderTextColor={C.muted}
              autoCorrect={false}
            />

            <Text style={[styles.formLabel, { marginTop: 12 }]}>Notes / Observations</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="e.g. sowing status, expected yield, pest signs..."
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholderTextColor={C.muted}
            />

            <View style={styles.photoRow}>
              <TouchableOpacity style={styles.photoAction} onPress={pickImage}>
                <Ionicons name="image" size={18} color={C.primaryDark} />
                <Text style={styles.photoActionText}>Pick photo</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.photoAction, styles.photoActionPrimary]} onPress={takePhoto}>
                <Ionicons name="camera" size={18} color="#fff" />
                <Text style={[styles.photoActionText, { color: "#fff" }]}>Take photo</Text>
              </TouchableOpacity>

              {photo ? (
                <TouchableOpacity style={styles.removePhoto} onPress={() => setPhoto(null)}>
                  <Ionicons name="trash" size={18} color={C.danger} />
                </TouchableOpacity>
              ) : null}
            </View>

            {photo ? (
              <View style={styles.previewWrap}>
                <Image source={{ uri: photo.uri }} style={styles.previewImage} />
                <View style={styles.previewMeta}>
                  <Text style={styles.previewName} numberOfLines={1}>
                    {photo.name || photo.uri.split("/").pop()}
                  </Text>
                </View>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.submitBtn, loading ? styles.submitBtnDisabled : null]}
              onPress={submitSurvey}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Submit survey</Text>}
            </TouchableOpacity>
          </View>

          {/* <Text style={styles.sectionTitle}>Recent surveys</Text>

          <View style={styles.listCard}>
            <FlatList
              data={responses}
              keyExtractor={(i) => i.id}
              renderItem={renderResponseItem}
              ItemSeparatorComponent={() => <View style={styles.sep} />}
              ListEmptyComponent={() => <Text style={styles.emptyText}>No surveys yet.</Text>}
              scrollEnabled={false} // let parent scroll
            />
          </View> */}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.card },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: C.text },

  content: { padding: 16, paddingBottom: 40 },
  formCard: {
    backgroundColor: C.white,
    borderRadius: 12,
    padding: 14,
    ...Platform.select({
      ios: {
        shadowColor: C.shadow,
        shadowOpacity: 0.06,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 6 },
      },
      android: {
        elevation: 3,
      },
    }),
  },

  formLabel: { color: C.muted, fontSize: 13, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: C.text,
    fontSize: 14,
    backgroundColor: "#fff",
  },
  textArea: { height: 96, textAlignVertical: "top" },

  photoRow: { flexDirection: "row", alignItems: "center", marginTop: 12, gap: 8 },
  photoAction: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
  },
  photoActionPrimary: {
    backgroundColor: C.primary,
    marginLeft: 8,
  },
  photoActionText: { marginLeft: 8, fontWeight: "700", color: C.primaryDark },

  removePhoto: {
    marginLeft: 12,
    padding: 8,
    borderRadius: 8,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: C.border,
  },

  previewWrap: {
    marginTop: 12,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#fff",
    alignSelf: "flex-start",
  },
  previewImage: { width: 200, height: 140 },
  previewMeta: { padding: 8, backgroundColor: "#fff" },
  previewName: { color: C.muted, fontSize: 12 },

  submitBtn: {
    marginTop: 14,
    backgroundColor: C.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  submitBtnDisabled: { opacity: 0.85 },
  submitText: { color: C.white, fontWeight: "700" },

  sectionTitle: { marginTop: 18, fontWeight: "700", color: C.text, fontSize: 16 },

  listCard: {
    marginTop: 10,
    backgroundColor: C.white,
    borderRadius: 12,
    padding: 12,
    ...Platform.select({
      ios: {
        shadowColor: C.shadow,
        shadowOpacity: 0.04,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 4 },
      },
      android: { elevation: 2 },
    }),
  },

  cardRow: { flexDirection: "row", alignItems: "center", paddingVertical: 6 },
  rowLeft: { flex: 1, paddingRight: 10 },
  rowTitle: { fontWeight: "700", color: C.text, fontSize: 15 },
  rowSubtitle: { fontWeight: "600", color: C.muted, fontSize: 13 },
  rowMeta: { color: C.muted, marginTop: 4, fontSize: 13 },

  rowBottom: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  statusPill: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  statusSubmitted: { backgroundColor: "#E6F8EE" },
  statusOther: { backgroundColor: "#F3F4F6" },
  statusText: { fontSize: 12, fontWeight: "700", color: C.primaryDark },

  timestamp: { marginLeft: 10, fontSize: 12, color: C.muted },

  thumb: { width: 86, height: 66, borderRadius: 8, backgroundColor: "#eee" },
  thumbPlaceholder: {
    width: 86,
    height: 66,
    borderRadius: 8,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },

  sep: { height: 1, backgroundColor: C.border, marginVertical: 8 },
  emptyText: { color: C.muted, textAlign: "center", paddingVertical: 12 },
});
