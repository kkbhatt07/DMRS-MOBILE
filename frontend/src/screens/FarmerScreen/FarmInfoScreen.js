// FarmInfoScreen.jsx
import React, { useMemo, useState, useEffect, useCallback } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
} from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import HeaderBar from "../../components/HeaderBar";
import TabHeader from "../../components/TabHeader";
import SelectModal from "../../components/SelectModal";
import PhotoRow from "../../components/PhotoRow";
import BottomBar from "../../components/BottomBar";
import SuccessPopup from "../../components/SuccessPopup";
import FeedbackModal from "../../components/FeedbackModal";
import { BG, GREEN, TEXT, RADIUS } from "../../theme";
import { usePhotos } from "../../state/PhotosContext";
import axios from "axios";
import { BASE_URL } from "../../utils/constant";

/**
 * FarmInfoScreen
 * - ensures farmer snapshot + manual inputs + photos are sent
 * - uses multipart/form-data and falls back to JSON+base64 if needed
 */

const CROPS = [
  { label: "Wheat", value: "Wheat" },
  { label: "Rice", value: "Rice" },
  { label: "Maize", value: "Maize" },
  { label: "Sugarcane", value: "Sugarcane" },
  { label: "Cotton", value: "Cotton" },
  { label: "Barley", value: "Barley" },
  { label: "Soybean", value: "Soybean" },
];
const EXTREMITIES = [
  { label: "Low", value: "low" },
  { label: "Moderate", value: "moderate" },
  { label: "Severe", value: "Severe" },
];
const SUPPORTS = [
  { label: "Visit", value: "visit" },
  { label: "Phone Call", value: "phone_call" },
];
const SURVEYS = [
  { label: "Survey 01", value: "1" },
  { label: "Survey 02", value: "2" },
  { label: "Survey 03", value: "3" },
];

export default function FarmInfoScreen({ navigation, route }) {
  const params = route?.params || {};

  // Support different possible param keys (incident, incidentId, incident_id, etc.)
  const [incidentState, setIncidentState] = useState(
    params.incident ?? params.incidentId ?? params.incident_id ?? null
  );
  const [incidentTitleState, setIncidentTitleState] = useState(
    params.incidentTitle ?? params.title ?? params.incident_title ?? null
  );

  // keep local state in sync if route.params changes (e.g., navigation.setParams or re-navigation)
  useEffect(() => {
    const p = route?.params ?? {};
    setIncidentState(p.incident ?? p.incidentId ?? p.incident_id ?? null);
    setIncidentTitleState(p.incidentTitle ?? p.title ?? p.incident_title ?? null);
  }, [route?.params]);

  // keep old names for backward compatibility in the rest of the file
  const incident = incidentState;
  const incidentTitle = incidentTitleState;

  const [tab, setTab] = useState("farm");
  const [crop, setCrop] = useState(null);
  const [ext, setExt] = useState(null);
  const [sup, setSup] = useState(null);
  const [srv, setSrv] = useState(null);

  const { farmerPhotos, farmPhotos, setFarmPhotos } = usePhotos();

  const [showSuccess, setShowSuccess] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [fetchedFarmer, setFetchedFarmer] = useState(null);
  const [localUser, setLocalUser] = useState(null);

  const ticketId = useMemo(() => Math.floor(300000 + Math.random() * 600000).toString(), []);

  const TOKEN_KEYS = ["token", "accessToken", "userToken"];

  // ---------- helpers ----------
  const loadUserFromStorage = async () => {
    try {
      const raw = await AsyncStorage.getItem("user");
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    } catch (e) {
      console.warn("loadUserFromStorage error:", e);
      return null;
    }
  };

  const getStoredToken = async () => {
    try {
      for (let k of TOKEN_KEYS) {
        const t = await AsyncStorage.getItem(k);
        if (t) return t;
      }
      const userJson = await AsyncStorage.getItem("user");
      if (userJson) {
        try {
          const userObj = JSON.parse(userJson);
          return userObj?.token || userObj?.accessToken || userObj?.auth?.token || null;
        } catch {}
      }
      return null;
    } catch (err) {
      console.warn("Error reading token from storage", err);
      return null;
    }
  };

  const handle401 = () => {
    Alert.alert("Authentication required", "Session expired or unauthorized. Please log in.", [
      { text: "OK", onPress: () => navigation.navigate("Login") },
    ]);
  };

  // populate farmer defaults from AsyncStorage (user) as earlier screens do
  const populateFromLocalUser = useCallback(async () => {
    const local = await loadUserFromStorage();
    if (!local) {
      setLocalUser(null);
      return false;
    }
    setLocalUser(local);
    // prefill crop & survey if present and not already set
    if (local?.crop && !crop) setCrop(local.crop);
    if (local?.survey_no && !srv) setSrv(String(local.survey_no));
    if (local?.survey && !srv) setSrv(String(local.survey));
    setFetchedFarmer(local);
    return true;
  }, [crop, srv]);

  // fetch farmer from API if farmerId present in params or fallback to auth/me
  const fetchFarmerFromApi = async (farmerId) => {
    try {
      const token = await getStoredToken();
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;
      const resp = await axios.get(`${BASE_URL}/api/v1/farmers/${farmerId}`, config);
      const data = resp?.data?.data || resp?.data || resp;
      if (data) {
        setFetchedFarmer(data);
        if (data?.crop) setCrop(data.crop);
        if (data?.survey_no) setSrv(String(data.survey_no));
        if (data?.survey) setSrv(String(data.survey));
        return true;
      }
      return false;
    } catch (err) {
      console.warn("fetchFarmerFromApi error:", err?.message || err);
      if (err?.response?.status === 401) handle401();
      return false;
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      const localFound = await populateFromLocalUser();
      const farmerIdFromParams = params.farmerId || params.farmer_id || null;
      if (farmerIdFromParams) {
        await fetchFarmerFromApi(farmerIdFromParams);
      } else if (!localFound) {
        // fallback to auth/me
        try {
          const token = await getStoredToken();
          if (token) {
            axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
            const meResp = await axios.get(`${BASE_URL}/api/v1/auth/me`);
            const user = meResp?.data?.data || meResp?.data;
            if (user && mounted) {
              setFetchedFarmer(user);
              if (user?.crop) setCrop(user.crop);
              if (user?.survey_no) setSrv(String(user.survey_no));
              if (user?.survey) setSrv(String(user.survey));
            }
          }
        } catch (err) {
          console.warn("auth/me fallback failed:", err?.message || err);
          if (err?.response?.status === 401) handle401();
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [params, populateFromLocalUser]);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      (async () => {
        if (!mounted) return;
        await populateFromLocalUser();
      })();
      return () => {
        mounted = false;
      };
    }, [populateFromLocalUser])
  );

  const onPressPhoto = (_uri, idx) => {
    navigation.navigate("Pictures", { images: farmPhotos, startIndex: idx });
  };

  // expo file -> base64 fallback
  const uriToBase64 = async (uri) => {
    try {
      return await FileSystem.readAsStringAsync(uri, { encoding: "base64" });
    } catch (err) {
      console.error("uriToBase64 error:", err);
      return null;
    }
  };

  // create a FormData file object for local uri (Expo compatible)
  const createFormFile = (uri, idx = 0, prefix = "photo") => {
    if (!uri) return null;
    const nameGuess = uri.split("/").pop() || `${prefix}-${idx}.jpg`;
    const ext = nameGuess.split(".").pop().toLowerCase();
    const mime = ext === "png" ? "image/png" : "image/jpeg";
    return {
      uri,
      name: nameGuess,
      type: mime,
    };
  };

  const sanitizeFarmerSnapshot = (src = {}) => {
    // white-list commonly useful, non-sensitive fields
    return {
      name: src.name ?? src.farmer_name ?? src.fullName ?? null,
      farmer_id: src.farmer_id ?? src.farmerId ?? src.farmerID ?? null,
      mobile_no: src.mobile_no ?? src.mobile ?? src.phone ?? null,
      state: src.state ?? null,
      district: src.district ?? null,
      sub_district: src.sub_district ?? src.subDistrict ?? null,
      village: src.village ?? null,
      survey_no: src.survey_no ?? src.survey ?? null,
      crop: src.crop ?? null,
    };
  };

  // ----------------- THE MAIN submit / onSaveContinue -----------------
  const onSaveContinue = async () => {
    if (submitting) return;
    setSubmitting(true);

    try {
      // Prepare farmer snapshot (explicit fields)
      const src = fetchedFarmer || localUser || {};
      const farmer_snapshot = sanitizeFarmerSnapshot(src);

      // strictly ensure required things (if you want to enforce)
      // if you want to require photos or ext/support, add validations here.

      // Build FormData
      const form = new FormData();

      form.append("ticket_meta", JSON.stringify({
        ticket_id: ticketId,
        created_at: new Date().toISOString(),
        incident: incident || null,
        incident_title: incidentTitle || null,
      }));

      // Attach sanitized farmer snapshot as JSON string (server should parse)
      form.append("farmer", JSON.stringify(farmer_snapshot));
      form.append("farmer_details", JSON.stringify(farmer_snapshot));

      // Append manual fields (scalars)
      form.append("farmer_id", farmer_snapshot.farmer_id ?? "");
      form.append("crop", crop ?? farmer_snapshot.crop ?? "");
      form.append("extremity", ext ?? "");
      form.append("support", sup ?? "");
      form.append("survey", srv ?? farmer_snapshot.survey_no ?? "");

      // Append farmer photos (local file objects or remote urls)
      (farmerPhotos || []).forEach((uri, i) => {
        if (!uri) return;
        if (typeof uri === "string" && (uri.startsWith("http://") || uri.startsWith("https://"))) {
          // if remote URL, send as URL list
          form.append("farmers_photo_urls[]", uri);
        } else {
          const file = createFormFile(uri, i, "farmer");
          if (file) form.append("farmers_photos", file);
        }
      });

      // Append farm photos
      (farmPhotos || []).forEach((uri, i) => {
        if (!uri) return;
        if (typeof uri === "string" && (uri.startsWith("http://") || uri.startsWith("https://"))) {
          form.append("farm_photo_urls[]", uri);
        } else {
          const file = createFormFile(uri, i, "farm");
          if (file) form.append("farm_photos", file);
        }
      });

      // DEBUG LOG: list FormData keys (can't print body easily, print the important fields)
      console.log("RAISE_TICKET_REQUEST - meta:", {
        ticket_id: ticketId, incident, incidentTitle, farmer_id: farmer_snapshot.farmer_id,
      });
      console.log("RAISE_TICKET_REQUEST - farmer_snapshot:", JSON.stringify(farmer_snapshot));
      console.log("RAISE_TICKET_REQUEST - farmerPhotos count:", (farmerPhotos || []).length, "farmPhotos count:", (farmPhotos || []).length);

      const token = await getStoredToken();
      const headers = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;
      // do NOT set Content-Type: axios/Fetch will set with boundary

      // Make request
      const response = await axios.post(`${BASE_URL}/api/v1/tickets/raise-ticket`, form, { headers });

      // Success
      console.log("RAISE_TICKET_RESPONSE:", response?.data ?? response);
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        setShowFeedback(true);
        setSubmitting(false);
      }, 1200);
    } catch (err) {
      // If multipart fails (some backends don't accept) fall back to base64 JSON
      console.error("multipart submission failed:", err?.message || err);
      // attempt fallback path
      try {
        console.log("Attempting fallback: JSON + base64 images");

        // convert images to base64
        const farmerBase64 = await Promise.all((farmerPhotos || []).map((u) => uriToBase64(u)));
        const farmBase64 = await Promise.all((farmPhotos || []).map((u) => uriToBase64(u)));

        const src = fetchedFarmer || localUser || {};
        const farmer_snapshot = sanitizeFarmerSnapshot(src);

        const payload = {
          ticket_meta: {
            ticket_id: ticketId,
            created_at: new Date().toISOString(),
            incident: incident || null,
            incident_title: incidentTitle || null,
          },
          farmer: farmer_snapshot,
          farmer_details: farmer_snapshot,
          farmer_id: farmer_snapshot.farmer_id || null,
          crop: crop || farmer_snapshot.crop || null,
          extremity: ext || null,
          support: sup || null,
          survey: srv || farmer_snapshot.survey_no || null,
          farmers_photos: farmerBase64.filter(Boolean),
          farm_photos: farmBase64.filter(Boolean),
        };

        console.log("RAISE_TICKET_FALLBACK_PAYLOAD:", JSON.stringify({
          ticket_id: payload.ticket_meta.ticket_id,
          farmer_id: payload.farmer_id,
          crop: payload.crop,
          extremity: payload.extremity,
          farmers_photos_count: payload.farmers_photos.length,
          farm_photos_count: payload.farm_photos.length,
        }));

        const token = await getStoredToken();
        const config = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;

        const resp = await axios.post(`${BASE_URL}/api/v1/tickets/raise-ticket`, payload, config);
        console.log("RAISE_TICKET_FALLBACK_RESPONSE:", resp?.data ?? resp);

        setShowSuccess(true);
        setTimeout(() => {
          setShowSuccess(false);
          setShowFeedback(true);
          setSubmitting(false);
        }, 1200);
      } catch (err2) {
        console.error("Fallback submission also failed:", err2?.response ?? err2);
        setSubmitting(false);
        if (err2?.response?.status === 401) {
          handle401();
          return;
        }
        Alert.alert("Submission failed", "Could not send ticket. Check console logs for details.");
      }
    }
  };

  const extractCandidateNameOrId = (user) => {
    if (!user) return null;
    return (
      user?.name ||
      user?.farmer_name ||
      user?.farmerId ||
      user?.farmer_id ||
      user?.userName ||
      user?.username ||
      user?.mobile_no ||
      user?.id ||
      user?._id ||
      null
    );
  };

  const displayedName = extractCandidateNameOrId(fetchedFarmer) || extractCandidateNameOrId(localUser) || "Farmer";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BG }}>
      <HeaderBar
        title={incidentTitle ? `Report — ${incidentTitle}` : "Information"}
        onBack={() => navigation.goBack()}
        onRefresh={() => {}}
      />

      

      <TabHeader
        tabs={[
          { key: "farmer", label: "Farmer" },
          { key: "farm", label: "Farm" },
        ]}
        active={tab}
        onChange={(k) => {
          if (k === "farmer") navigation.goBack();
        }}
      />
      <View style={localStyles.welcomeBox}>
        <Text style={localStyles.welcomeName}>{displayedName}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}>
        <View style={{ height: 12 }} />
        <PhotoRow photos={farmPhotos} setPhotos={setFarmPhotos} onPressPhoto={onPressPhoto} />

        {/* Crop: fixed if fetched */}
        {fetchedFarmer?.crop ? (
          <View style={localStyles.fixedField}>
            <Text style={localStyles.fixedLabel}>Crop damaged</Text>
            <Text style={localStyles.fixedValue}>{fetchedFarmer.crop}</Text>
          </View>
        ) : (
          <SelectModal label="Crops damaged" placeholder="Select Crop" options={CROPS} value={crop} onChange={setCrop} />
        )}

        {/* Extremity */}
        <SelectModal label="Extremity" placeholder="Select extremity" options={EXTREMITIES} value={ext} onChange={setExt} />

        {/* Support */}
        <SelectModal label="Support Required" placeholder="Choose Support Type" options={SUPPORTS} value={sup} onChange={setSup} />

        {/* Survey: fixed if fetched */}
        {fetchedFarmer?.survey_no || fetchedFarmer?.survey ? (
          <View style={localStyles.fixedField}>
            <Text style={localStyles.fixedLabel}>Survey Number</Text>
            <Text style={localStyles.fixedValue}>{fetchedFarmer.survey_no ?? fetchedFarmer.survey}</Text>
          </View>
        ) : (
          <SelectModal label="Survey Number" placeholder="Choose Survey Number" options={SURVEYS} value={srv} onChange={setSrv} />
        )}

        <TouchableOpacity style={[styles.cta, submitting && { opacity: 0.7 }]} onPress={onSaveContinue} disabled={submitting}>
          <Text style={styles.ctaText}>{submitting ? "Saving..." : "Save & Continue"}</Text>
        </TouchableOpacity>

        {/* Debug preview (optional)
        {fetchedFarmer ? (
          <View style={{ marginTop: 18 }}>
            <Text style={{ fontWeight: "700" }}>Fetched farmer data (preview)</Text>
            <Text style={{ color: "#6B7280", marginTop: 6 }}>{fetchedFarmer.name ? `Name: ${fetchedFarmer.name}` : null}</Text>
            <Text style={{ color: "#6B7280" }}>{fetchedFarmer.farmer_id ? `Farmer ID: ${fetchedFarmer.farmer_id}` : null}</Text>
            <Text style={{ color: "#6B7280" }}>{fetchedFarmer.crop ? `Crop (from farmer): ${fetchedFarmer.crop}` : null}</Text>
            <Text style={{ color: "#6B7280" }}>{fetchedFarmer.survey_no ? `Survey No (from farmer): ${fetchedFarmer.survey_no}` : null}</Text>
          </View>
        ) : null} */}
      </ScrollView>

      <BottomBar />
      <SuccessPopup visible={showSuccess} ticket={ticketId} />
      <FeedbackModal visible={showFeedback} onClose={() => setShowFeedback(false)} />
    </SafeAreaView>
  );
}

/* ---------- styles ---------- */

const localStyles = StyleSheet.create({
  welcomeBox: { marginTop: 8, paddingHorizontal: 20, paddingVertical: 10 },
  welcomeMuted: { fontSize: 14, color: "#9CA3AF" },
  welcomeName: { marginTop: 4, fontSize: 20, fontWeight: "800", color: "#111" },

  fixedField: {
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
  },
  fixedLabel: {
    color: "#6B7280",
    fontSize: 12,
    marginBottom: 6,
    fontWeight: "600",
  },
  fixedValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111",
  },
});

const styles = StyleSheet.create({
  cta: {
    backgroundColor: GREEN,
    height: 46,
    borderRadius: RADIUS,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 28,
  },
  ctaText: { color: "white", fontWeight: "700" },
});
