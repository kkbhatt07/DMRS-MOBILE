// src/screens/Assessment/StateAssessmentScreen.js
import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  Alert,
  Image,
  StyleSheet,
  Platform,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import axios from "axios";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "../../utils/constant";

export default function StateAssessmentScreen({ navigation, route }) {
  const routeTicket = route?.params?.ticket ?? null;
  const routeTicketId = route?.params?.ticketId ?? null;
  const routeFarmerId = route?.params?.farmerId ?? null;

  const [ticketId, setTicketId] = useState(
    routeTicketId ||
      (routeTicket && (routeTicket._id || routeTicket.ticket_id || routeTicket.id)) ||
      null
  );
  const [farmerId, setFarmerId] = useState(
    routeFarmerId ||
      (routeTicket && (routeTicket.farmer?.farmer_id || routeTicket.farmer?._id)) ||
      null
  );

  const [farmer, setFarmer] = useState(null);
  const [loading, setLoading] = useState(false);

  // form fields
  const [disasterType, setDisasterType] = useState("");
  const [crop, setCrop] = useState(routeTicket?.crop || "");
  const [estimatedArea, setEstimatedArea] = useState("");
  const [damagedArea, setDamagedArea] = useState("");
  const [yieldPerHa, setYieldPerHa] = useState("");
  const [pricePerUnit, setPricePerUnit] = useState("");
  const [compensationRate, setCompensationRate] = useState("0.8");
  const [notes, setNotes] = useState("");
  // photos: normalize to objects { uri, name, type }
  const [photos, setPhotos] = useState([]);

  // Dropdown state for damage percentage category (<33% or >33%)
  const [damageCategory, setDamageCategory] = useState(null); // "<33%" or ">33%"
  const [showDamageOptions, setShowDamageOptions] = useState(false);

  useEffect(() => {
    if (routeTicket) {
      const t = routeTicket;
      const f = t.farmer ?? null;
      if (f) {
        setFarmer(f);
        setFarmerId(f._id ?? f.farmer_id ?? farmerId);
      }
      setTicketId((t._id || t.ticket_id || t.id) ?? ticketId);
      if (!crop && t.crop) setCrop(t.crop);
      return;
    }
    if (ticketId) fetchTicketAndFarmer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getTokenFromStorage = async () => {
    try {
      const tokenKeys = ["token", "accessToken", "userToken"];
      for (const k of tokenKeys) {
        const t = await AsyncStorage.getItem(k);
        if (t) return t;
      }
      const userJson = await AsyncStorage.getItem("user");
      if (userJson) {
        try {
          const u = JSON.parse(userJson);
          return u?.token || u?.accessToken || null;
        } catch {}
      }
    } catch (e) {}
    return null;
  };

  async function fetchTicketAndFarmer() {
    try {
      setLoading(true);
      const token = await getTokenFromStorage();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.get(`${BASE_URL}/api/v1/tickets/${ticketId}`, { headers });
      const ticketData = res?.data?.data ?? res?.data ?? null;
      if (!ticketData) {
        Alert.alert("Error", "Ticket data not found.");
        return;
      }
      const f = ticketData.farmer ?? null;
      if (f) {
        setFarmer(f);
        setFarmerId(f._id ?? f.farmer_id ?? farmerId);
      } else if (ticketData.farmer_id) {
        setFarmerId(ticketData.farmer_id);
      }
      if (!crop && ticketData.crop) setCrop(ticketData.crop);
    } catch (err) {
      console.warn("Failed to fetch farmer from ticket", err?.message ?? err);
      Alert.alert("Error", "Unable to load farmer details.");
    } finally {
      setLoading(false);
    }
  }

  // Pick image and normalize entry to { uri, name, type }
  async function pickImageFromLibrary() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert("Permission denied", "Photo permission required.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        quality: 0.6,
      });

      if (!result) return;
      // Support new and old return shapes
      let uri = null;
      if (Array.isArray(result.assets) && result.assets.length > 0) {
        uri = result.assets[0].uri;
      } else if (result.uri) {
        uri = result.uri;
      } else if (result.cancelled === false && result.uri) {
        uri = result.uri;
      }

      if (!uri) return;

      const normalized = normalizeImageUri(uri);
      setPhotos((p) => [...p, normalized]);
    } catch (err) {
      console.warn("pickImage error", err);
      Alert.alert("Error", "Could not pick image.");
    }
  }

  // Take photo with camera
  async function takePhoto() {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert("Permission denied", "Camera permission required.");
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.6,
      });

      if (!result) return;
      let uri = null;
      if (Array.isArray(result.assets) && result.assets.length > 0) {
        uri = result.assets[0].uri;
      } else if (result.uri) {
        uri = result.uri;
      } else if (result.cancelled === false && result.uri) {
        uri = result.uri;
      }
      if (!uri) return;

      const normalized = normalizeImageUri(uri);
      setPhotos((p) => [...p, normalized]);
    } catch (err) {
      console.warn("takePhoto error", err);
      Alert.alert("Error", "Could not take photo.");
    }
  }

  function normalizeImageUri(uri) {
    // Make a reasonable filename and type
    const parts = uri.split("/");
    const fileName = parts[parts.length - 1] || `photo_${Date.now()}.jpg`;
    const ext = (fileName.split(".").pop() || "").toLowerCase();
    let mime = "image/jpeg";
    if (ext === "png") mime = "image/png";
    else if (ext === "jpg" || ext === "jpeg") mime = "image/jpeg";

    return { uri, name: fileName, type: mime };
  }

  function removePhotoAt(index) {
    Alert.alert("Remove photo", "Remove this photo?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          setPhotos((p) => p.filter((_, i) => i !== index));
        },
      },
    ]);
  }

  function computeValues() {
    const ea = parseFloat(estimatedArea) || 0;
    const da = parseFloat(damagedArea) || 0;
    const y = parseFloat(yieldPerHa) || 0;
    const p = parseFloat(pricePerUnit) || 0;
    const cr = parseFloat(compensationRate) || 0;
    const percentDamage = ea ? (da / ea) * 100 : 0;
    const estimatedLoss = da * y * p;
    const claimAmount = estimatedLoss * cr;
    return {
      percentDamage: Number(percentDamage.toFixed(2)),
      estimatedLoss: Number(estimatedLoss.toFixed(2)),
      claimAmount: Number(claimAmount.toFixed(2)),
    };
  }

  // compute values for preview and for default damage category
  const { percentDamage, estimatedLoss, claimAmount } = computeValues();

  // set default damage category based on computed percentDamage only if user hasn't selected one yet
  useEffect(() => {
    if (damageCategory === null) {
      setDamageCategory(percentDamage > 33 ? ">33%" : "<33%");
    }
    // only run when percentDamage changes or damageCategory is null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [percentDamage]);

  // Dropdown helper
  function toggleDamageOptions() {
    setShowDamageOptions((s) => !s);
  }
  function chooseDamageCategory(value) {
    setDamageCategory(value);
    setShowDamageOptions(false);
  }

  async function submitAssessment() {
    const ea = parseFloat(estimatedArea) || 0;
    const da = parseFloat(damagedArea) || 0;
    if (!disasterType || !crop) {
      Alert.alert("Validation", "Please enter disaster type and crop.");
      return;
    }
    if (!ea || !da) {
      Alert.alert("Validation", "Please enter estimated and damaged area.");
      return;
    }
    if (da > ea) {
      Alert.alert("Validation", "Damaged area cannot exceed estimated area.");
      return;
    }

    const calc = computeValues();
    const payload = {
      ticket_id: ticketId,
      farmer_id: farmerId,
      assessor_id: null,
      disaster_type: disasterType,
      crop,
      estimated_area_ha: ea,
      damaged_area_ha: da,
      yield_per_ha: parseFloat(yieldPerHa) || 0,
      price_per_unit: parseFloat(pricePerUnit) || 0,
      compensation_rate: parseFloat(compensationRate) || 0,
      percent_damage: calc.percentDamage,
      estimated_loss_amount: calc.estimatedLoss,
      claim_amount: calc.claimAmount,
      notes,
      // include the selected damage category in the payload
      damaged_percentage_category: damageCategory, // "<33%" or ">33%"
      status: "submitted",
    };

    try {
      setLoading(true);
      const token = await getTokenFromStorage();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const res = await axios.post(`${BASE_URL}/api/v1/claims`, payload, { headers });
      const claimId = res?.data?._id || res?.data?.id;

      // Upload photos if any, filter invalid entries
      const validPhotos = (photos || []).filter((p) => p && p.uri);
      if (validPhotos.length && claimId) {
        const form = new FormData();
        validPhotos.forEach((fileObj, idx) => {
          const uri = fileObj.uri;
          const name = fileObj.name || `photo_${idx}.jpg`;
          const type = fileObj.type || "image/jpeg";
          // On Android sometimes needs file:// prefix - leave to RN to handle.
          form.append("files", {
            uri,
            name,
            type,
          });
        });

        await axios.post(`${BASE_URL}/api/v1/claims/${claimId}/photos`, form, {
          headers: {
            "Content-Type": "multipart/form-data",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
      }

      Alert.alert("Success", "Assessment saved.");
      navigation.goBack();
    } catch (err) {
      console.error("submitAssessment", err);
      const msg = err?.response?.data?.detail || err?.response?.data?.message || err?.message || "Failed to submit";
      Alert.alert("Error", msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.header}>State Assessment</Text>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Farmer</Text>
            {loading && <ActivityIndicator size="small" />}
          </View>

          {farmer ? (
            <View style={styles.farmerRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {farmer.name ? farmer.name.charAt(0).toUpperCase() : "—"}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>{farmer.name || farmer.full_name || "—"}</Text>
                <Text style={styles.subLabel}>
                  {farmer.village || ""} {farmer.district ? `, ${farmer.district}` : ""}
                </Text>
                <Text style={styles.small}>{farmer.mobile_no || farmer.mobile || "—"}</Text>
                <Text style={styles.small}>ID: {farmerId ?? "—"}</Text>
              </View>
            </View>
          ) : (
            <Text style={styles.empty}>No farmer data</Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Disaster Type</Text>
          <TextInput
            style={styles.input}
            value={disasterType}
            onChangeText={setDisasterType}
            placeholder="Hailstorm / Flood / Drought"
            placeholderTextColor="#777"
          />

          <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Crop</Text>
          <TextInput
            style={styles.input}
            value={crop}
            onChangeText={setCrop}
            placeholder="Wheat, Maize..."
            placeholderTextColor="#777"
          />

          {/* Damage percentage DROPDOWN */}
          <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Damage Percentage</Text>
          <View style={styles.dropdownWrap}>
            <TouchableOpacity style={styles.dropdownButton} onPress={toggleDamageOptions}>
              <Text style={styles.dropdownButtonText}>{damageCategory ?? "<33%"}</Text>
            </TouchableOpacity>

            {showDamageOptions && (
              <View style={styles.dropdownList}>
                <TouchableOpacity
                  style={styles.dropdownOption}
                  onPress={() => chooseDamageCategory("<33%")}
                >
                  <Text style={styles.dropdownOptionText}>&lt;33%</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.dropdownOption}
                  onPress={() => chooseDamageCategory(">33%")}
                >
                  <Text style={styles.dropdownOptionText}>&gt;33%</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Land Area (ha)</Text>
              <TextInput
                keyboardType="numeric"
                style={styles.input}
                value={estimatedArea}
                onChangeText={setEstimatedArea}
                placeholder="e.g. 2.5"
                placeholderTextColor="#777"
              />
            </View>

            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Damaged area (ha)</Text>
              <TextInput
                keyboardType="numeric"
                style={styles.input}
                value={damagedArea}
                onChangeText={setDamagedArea}
                placeholder="e.g. 1.0"
                placeholderTextColor="#777"
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Yield per ha (units)</Text>
              <TextInput
                keyboardType="numeric"
                style={styles.input}
                value={yieldPerHa}
                onChangeText={setYieldPerHa}
                placeholder="e.g. 2000"
                placeholderTextColor="#777"
              />
            </View>

            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Price per unit</Text>
              <TextInput
                keyboardType="numeric"
                style={styles.input}
                value={pricePerUnit}
                onChangeText={setPricePerUnit}
                placeholder="e.g. 15"
                placeholderTextColor="#777"
              />
            </View>
          </View>

          <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            multiline
            value={notes}
            onChangeText={setNotes}
            placeholder="Observations / justification"
            placeholderTextColor="#777"
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Photos</Text>

          <View style={styles.photoButtonRow}>
            <TouchableOpacity style={styles.photoButton} onPress={pickImageFromLibrary}>
              <Text style={styles.photoButtonText}>Choose from library</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.photoButton, { marginLeft: 10 }]} onPress={takePhoto}>
              <Text style={styles.photoButtonText}>Take photo</Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal style={{ marginTop: 12 }} showsHorizontalScrollIndicator={false}>
            {photos.length === 0 ? (
              <View style={styles.photoEmpty}>
                <Text style={styles.small}>No photos attached</Text>
              </View>
            ) : (
              photos.map((p, i) => (
                <TouchableOpacity key={i} onPress={() => removePhotoAt(i)} style={styles.thumbWrap}>
                  <Image source={{ uri: p.uri }} style={styles.thumb} />
                  <View style={styles.removeOverlay}>
                    <Text style={styles.removeText}>Remove</Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>

          <Text style={styles.hint}>
            Tap a thumbnail to remove. Attach clear images of damaged crop/field for verification.
          </Text>
        </View>

        {/* preview (small)
        <View style={styles.card}>
          <Text style={styles.previewTitle}>Preview</Text>
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Percent damage</Text>
            <Text style={styles.previewValue}>{percentDamage}%</Text>
          </View>
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Damage category</Text>
            <Text style={styles.previewValue}>{damageCategory}</Text>
          </View>
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Estimated loss</Text>
            <Text style={styles.previewValue}>{estimatedLoss}</Text>
          </View>
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Suggested claim</Text>
            <Text style={styles.previewValue}>{claimAmount}</Text>
          </View>
        </View> */}

        <View style={{ marginTop: 12, marginBottom: 36, paddingHorizontal: 4 }}>
          <TouchableOpacity
            style={[styles.submitButton, loading ? styles.buttonDisabled : null]}
            onPress={submitAssessment}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Submit Assessment</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f2f2f2" },
  container: { padding: 14, paddingBottom: 40 },
  header: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 10,
    color: "#222",
    textAlign: "center",
    paddingVertical: 6,
  },

  // Card - simpler, bordered
  card: {
    padding: 12,
    borderRadius: 6,
    marginBottom: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d0d0d0",
  },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardTitle: { fontWeight: "700", fontSize: 16, color: "#111" },

  // Farmer row
  farmerRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#e8e0d8",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#ccc",
  },
  avatarText: { fontSize: 18, fontWeight: "700", color: "#3a3a3a" },
  label: { fontSize: 15, fontWeight: "600", color: "#111" },
  subLabel: { color: "#666", marginTop: 3 },
  small: { color: "#777", marginTop: 4, fontSize: 13 },
  empty: { color: "#888", marginTop: 8 },

  // Inputs & labels
  fieldLabel: { marginBottom: 6, color: "#333", fontWeight: "600", fontSize: 13 },
  input: {
    borderWidth: 1,
    borderColor: "#bfbfbf",
    paddingVertical: Platform.OS === "ios" ? 10 : 8,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: "#fff",
    fontSize: 14,
    color: "#111",
  },
  textArea: { height: 90, textAlignVertical: "top" },

  row: { flexDirection: "row", marginTop: 10 },

  // simple dropdown styles
  dropdownWrap: { position: "relative", zIndex: 10 },
  dropdownButton: {
    borderWidth: 1,
    borderColor: "#bfbfbf",
    paddingVertical: Platform.OS === "ios" ? 10 : 8,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: "#fff",
  },
  dropdownButtonText: { fontSize: 14, color: "#111" },
  dropdownList: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#cfcfcf",
    borderRadius: 6,
    overflow: "hidden",
    backgroundColor: "#fff",
    // shadow for elevation (android)
    elevation: 2,
  },
  dropdownOption: { paddingVertical: 10, paddingHorizontal: 12 },
  dropdownOptionText: { fontSize: 14, color: "#111" },

  // Photos
  photoButtonRow: { flexDirection: "row", marginTop: 6 },
  photoButton: {
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#bfbfbf",
    backgroundColor: "#fafafa",
    alignItems: "center",
    justifyContent: "center",
  },
  photoButtonText: { fontSize: 14, color: "#1b5e20", fontWeight: "600" },

  thumbWrap: { marginRight: 10, position: "relative" },
  thumb: { width: 96, height: 96, borderRadius: 4, borderWidth: 1, borderColor: "#ddd" },
  removeOverlay: {
    position: "absolute",
    bottom: 6,
    left: 6,
    right: 6,
    backgroundColor: "rgba(0,0,0,0.45)",
    borderRadius: 6,
    paddingVertical: 4,
    alignItems: "center",
  },
  removeText: { color: "#fff", fontSize: 12 },
  photoEmpty: {
    width: 120,
    height: 96,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
    justifyContent: "center",
  },

  hint: { color: "#666", fontSize: 13, marginTop: 8 },

  // Preview
  previewTitle: { fontWeight: "700", marginBottom: 8, fontSize: 15 },
  previewRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  previewLabel: { color: "#333" },
  previewValue: { fontWeight: "700", color: "#111" },

  // Submit
  submitButton: {
    backgroundColor: "#2e7d32", // classic green
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  submitText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  buttonDisabled: { opacity: 0.8 },
  hintSmall: { fontSize: 12, color: "#666", marginTop: 6 },
});
