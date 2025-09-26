// src/screens/Assessment/StateAssessmentScreen.js
import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  Button,
  Alert,
  Image,
  StyleSheet,
  Platform,
  TouchableOpacity,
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
    routeTicketId || (routeTicket && (routeTicket._id || routeTicket.ticket_id || routeTicket.id)) || null
  );
  const [farmerId, setFarmerId] = useState(
    routeFarmerId || (routeTicket && (routeTicket.farmer?.farmer_id || routeTicket.farmer?._id)) || null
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
  async function pickImage() {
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

      // Newer Expo returns { cancelled, assets: [{uri,...}] }
      let uri = null;
      if (!result) return;
      if (result.cancelled === false && result.uri) uri = result.uri;
      if (Array.isArray(result.assets) && result.assets.length > 0) {
        uri = result.assets[0].uri;
      }
      if (!uri) return;

      // create normalized object
      const parts = uri.split("/");
      const fileName = parts[parts.length - 1] || `photo_${Date.now()}.jpg`;
      // try to determine mime type from extension
      const ext = fileName.split(".").pop().toLowerCase();
      let mime = "image/jpeg";
      if (ext === "png") mime = "image/png";
      else if (ext === "jpg" || ext === "jpeg") mime = "image/jpeg";

      const normalized = { uri, name: fileName, type: mime };
      setPhotos((p) => [...p, normalized]);
    } catch (err) {
      console.warn("pickImage error", err);
      Alert.alert("Error", "Could not pick image.");
    }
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
          // ensure fileObj has uri/name/type
          const uri = fileObj.uri;
          const name = fileObj.name || `photo_${idx}.jpg`;
          const type = fileObj.type || "image/jpeg";
          // On Android ensure uri has 'file://' prefix, but RN usually handles it.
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
      Alert.alert("Error", err?.response?.data?.detail || err?.message || "Failed to submit");
    } finally {
      setLoading(false);
    }
  }

  const { percentDamage, estimatedLoss, claimAmount } = computeValues();

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.header}>State Assessment</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Farmer</Text>
          {loading ? (
            <Text>Loading...</Text>
          ) : farmer ? (
            <>
              <Text style={styles.label}>{farmer.name || farmer.full_name || "—"}</Text>
              <Text style={styles.subLabel}>
                {farmer.village || ""} {farmer.district ? `, ${farmer.district}` : ""}
              </Text>
              <Text style={styles.small}>{farmer.mobile_no || farmer.mobile || "—"}</Text>
            </>
          ) : (
            <Text>No farmer data</Text>
          )}
        </View>

        <View style={styles.formRow}>
          <Text style={styles.inputLabel}>Disaster Type</Text>
          <TextInput style={styles.input} value={disasterType} onChangeText={setDisasterType} placeholder="Hailstorm / Flood / Drought" />
        </View>

        <View style={styles.formRow}>
          <Text style={styles.inputLabel}>Crop</Text>
          <TextInput style={styles.input} value={crop} onChangeText={setCrop} placeholder="Wheat, Maize..." />
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.inputLabel}>Estimated area (ha)</Text>
            <TextInput keyboardType="numeric" style={styles.input} value={estimatedArea} onChangeText={setEstimatedArea} placeholder="e.g. 2.5" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.inputLabel}>Damaged area (ha)</Text>
            <TextInput keyboardType="numeric" style={styles.input} value={damagedArea} onChangeText={setDamagedArea} placeholder="e.g. 1.0" />
          </View>
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.inputLabel}>Yield per ha (units)</Text>
            <TextInput keyboardType="numeric" style={styles.input} value={yieldPerHa} onChangeText={setYieldPerHa} placeholder="e.g. 2000" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.inputLabel}>Price per unit</Text>
            <TextInput keyboardType="numeric" style={styles.input} value={pricePerUnit} onChangeText={setPricePerUnit} placeholder="e.g. 15" />
          </View>
        </View>

        <View style={styles.formRow}>
          <Text style={styles.inputLabel}>Compensation rate (0-1)</Text>
          <TextInput keyboardType="numeric" style={styles.input} value={compensationRate} onChangeText={setCompensationRate} placeholder="0.8" />
        </View>

        <View style={styles.formRow}>
          <Text style={styles.inputLabel}>Notes</Text>
          <TextInput style={[styles.input, { height: 80 }]} multiline value={notes} onChangeText={setNotes} placeholder="Observations / justification" />
        </View>

        <View style={{ marginVertical: 8 }}>
          <Button title="Attach photo" onPress={pickImage} />
          <ScrollView horizontal style={{ marginTop: 8 }}>
            {photos.map((p, i) => (
              <View key={i} style={{ marginRight: 8 }}>
                {p && p.uri ? <Image source={{ uri: p.uri }} style={{ width: 90, height: 90, borderRadius: 6 }} /> : null}
              </View>
            ))}
          </ScrollView>
        </View>

        <View style={styles.preview}>
          <Text>Percent damage: {percentDamage}%</Text>
          <Text>Estimated loss: {estimatedLoss}</Text>
          <Text>Suggested claim amount: {claimAmount}</Text>
        </View>

        <View style={{ marginVertical: 12 }}>
          <Button title={loading ? "Saving..." : "Submit Assessment"} onPress={submitAssessment} disabled={loading} />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  header: { fontSize: 20, fontWeight: "700", marginBottom: 12 },
  card: { padding: 12, borderRadius: 8, borderWidth: 1, borderColor: "#e6e6e6", marginBottom: 12, backgroundColor: "#fff" },
  cardTitle: { fontWeight: "700", marginBottom: 6 },
  label: { fontSize: 16 },
  subLabel: { color: "#666", marginTop: 4 },
  small: { color: "#999", marginTop: 2 },
  formRow: { marginBottom: 10 },
  inputLabel: { marginBottom: 6, color: "#444" },
  input: { borderWidth: 1, borderColor: "#ddd", padding: 8, borderRadius: 6, backgroundColor: "#fff" },
  row: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  preview: { padding: 10, borderWidth: 1, borderColor: "#eee", borderRadius: 8, backgroundColor: "#fafafa" },
});
