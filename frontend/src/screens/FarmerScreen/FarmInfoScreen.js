// FarmFarmerScreen.jsx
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
  Animated,
} from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import MaterialIcons from "react-native-vector-icons/MaterialCommunityIcons";

import HeaderBar from "../../components/HeaderBar";
import TabHeader from "../../components/TabHeader";
import SelectModal from "../../components/SelectModal";
import PhotoRow from "../../components/PhotoRow";
import BottomBar from "../../components/BottomBar";
import SuccessPopup from "../../components/SuccessPopup";
import { BG, GREEN, TEXT, RADIUS, BORDER, MUTED } from "../../theme";
import { usePhotos } from "../../state/PhotosContext";
import axios from "axios";
import { BASE_URL } from "../../utils/constant";

/**
 * Merged Farm + Farmer flow (modified)
 * - Farmer card removed
 * - After successful submit navigate back (previous screen)
 * - Crops damaged dropdown splits comma-separated fetched values
 * - Photo submission is mandatory
 * - Feedback modal removed
 */

const DEFAULT_CROPS = [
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
const DEFAULT_SURVEYS = [
  { label: "Survey 01", value: "1" },
  { label: "Survey 02", value: "2" },
  { label: "Survey 03", value: "3" },
];

export default function FarmFarmerScreen({ navigation, route }) {
  const params = route?.params || {};

  // incident params (support older keys)
  const [incidentState, setIncidentState] = useState(
    params.incident ?? params.incidentId ?? params.incident_id ?? null
  );
  const [incidentTitleState, setIncidentTitleState] = useState(
    params.incidentTitle ?? params.title ?? params.incident_title ?? null
  );

  useEffect(() => {
    const p = route?.params ?? {};
    setIncidentState(p.incident ?? p.incidentId ?? p.incident_id ?? null);
    setIncidentTitleState(p.incidentTitle ?? p.title ?? p.incident_title ?? null);
  }, [route?.params]);

  const incident = incidentState;
  const incidentTitle = incidentTitleState;

  // stepper state: kept but unused (always farm-only)
  const [step, setStep] = useState(0);

  // farm form
  const [crop, setCrop] = useState(null);
  const [ext, setExt] = useState(null);
  const [sup, setSup] = useState(null);
  const [srv, setSrv] = useState(null);

  // photos come from context (shared)
  const { farmerPhotos, farmPhotos, setFarmPhotos, setFarmerPhotos } = usePhotos();

  // submission state
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // farmer data (fetched or local)
  const [fetchedFarmer, setFetchedFarmer] = useState(null);
  const [localUser, setLocalUser] = useState(null);

  const ticketId = useMemo(() => Math.floor(300000 + Math.random() * 600000).toString(), []);

  const TOKEN_KEYS = ["token", "accessToken", "userToken"];

  // animated progress
  const progress = useMemo(() => new Animated.Value(0), []);

  useEffect(() => {
    Animated.timing(progress, { toValue: step / 1, duration: 300, useNativeDriver: false }).start();
  }, [step, progress]);

  // ---------- helpers (unchanged behavior) ----------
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

  const populateFromLocalUser = useCallback(async () => {
    const local = await loadUserFromStorage();
    if (!local) {
      setLocalUser(null);
      return false;
    }
    setLocalUser(local);
    if (local?.crop && !crop) setCrop(local.crop);
    if (local?.survey_no && !srv) setSrv(String(local.survey_no));
    if (local?.survey && !srv) setSrv(String(local.survey));
    setFetchedFarmer(local);
    return true;
  }, [crop, srv]);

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

  const onPressFarmPhoto = (_uri, idx) => {
    navigation.navigate("Pictures", { images: farmPhotos, startIndex: idx });
  };
  const onPressFarmerPhoto = (_uri, idx) => {
    navigation.navigate("Pictures", { images: farmerPhotos, startIndex: idx });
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

  // ---------- validation for submission ----------
  const canSubmit = () => {
    // photo submission mandatory: require at least one farm photo
    if (!Array.isArray(farmPhotos) || farmPhotos.length === 0) return false;
    return true;
  };

  // ---------- prepare dropdown options using fetchedFarmer if present ----------
  const cropOptions = useMemo(() => {
    const f = fetchedFarmer;
    if (!f) return DEFAULT_CROPS;
    // if farmer has array of crops
    if (Array.isArray(f.crop) && f.crop.length > 0) {
      return f.crop.map((c) => ({ label: String(c), value: String(c) }));
    }
    // if single crop string, possibly comma-separated -> split
    if (typeof f.crop === "string" && f.crop.trim().length > 0) {
      const parts = f.crop
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
      const unique = Array.from(new Set(parts));
      if (unique.length > 0) return unique.map((c) => ({ label: String(c), value: String(c) }));
      return [{ label: f.crop, value: f.crop }];
    }
    return DEFAULT_CROPS;
  }, [fetchedFarmer]);

  const surveyOptions = useMemo(() => {
    const f = fetchedFarmer;
    const s = f?.survey_no ?? f?.survey;
    if (!s) return DEFAULT_SURVEYS;
    // if it's an array
    if (Array.isArray(s) && s.length > 0) {
      return s.map((v) => ({ label: String(v), value: String(v) }));
    }
    // single value (string or number) -> if comma-separated, split as well
    if (typeof s === "string" && s.includes(",")) {
      const parts = s
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
      const unique = Array.from(new Set(parts));
      if (unique.length > 0) return unique.map((v) => ({ label: String(v), value: String(v) }));
    }
    return [{ label: String(s), value: String(s) }];
  }, [fetchedFarmer]);

  // ---------- final submit (single unified submit) ----------
  const onFinalSubmit = async () => {
    if (submitting) return;

    if (!canSubmit()) {
      Alert.alert("Complete farm details", "Please add at least one farm photo before submitting.");
      return;
    }

    setSubmitting(true);

    try {
      const src = fetchedFarmer || localUser || {};
      const farmer_snapshot = sanitizeFarmerSnapshot(src);

      // Build FormData (same as before)
      const form = new FormData();

      form.append(
        "ticket_meta",
        JSON.stringify({
          ticket_id: ticketId,
          created_at: new Date().toISOString(),
          incident: incident || null,
          incident_title: incidentTitle || null,
        })
      );

      form.append("farmer", JSON.stringify(farmer_snapshot));
      form.append("farmer_details", JSON.stringify(farmer_snapshot));

      form.append("farmer_id", farmer_snapshot.farmer_id ?? "");
      form.append("crop", crop ?? farmer_snapshot.crop ?? "");
      form.append("extremity", ext ?? "");
      form.append("support", sup ?? "");
      form.append("survey", srv ?? farmer_snapshot.survey_no ?? "");

      (farmerPhotos || []).forEach((uri, i) => {
        if (!uri) return;
        if (typeof uri === "string" && (uri.startsWith("http://") || uri.startsWith("https://"))) {
          form.append("farmers_photo_urls[]", uri);
        } else {
          const file = createFormFile(uri, i, "farmer");
          if (file) form.append("farmers_photos", file);
        }
      });

      (farmPhotos || []).forEach((uri, i) => {
        if (!uri) return;
        if (typeof uri === "string" && (uri.startsWith("http://") || uri.startsWith("https://"))) {
          form.append("farm_photo_urls[]", uri);
        } else {
          const file = createFormFile(uri, i, "farm");
          if (file) form.append("farm_photos", file);
        }
      });

      console.log("RAISE_TICKET_REQUEST - meta:", {
        ticket_id: ticketId,
        incident,
        incidentTitle,
        farmer_id: farmer_snapshot.farmer_id,
      });

      const token = await getStoredToken();
      const headers = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      // send multipart
      const response = await axios.post(`${BASE_URL}/api/v1/tickets/raise-ticket`, form, { headers });

      console.log("RAISE_TICKET_RESPONSE:", response?.data ?? response);
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        setSubmitting(false);
        // NAVIGATE BACK after successful creation
        navigation.goBack();
      }, 900);
    } catch (err) {
      console.error("multipart submission failed:", err?.message || err);
      // fallback to base64 JSON
      try {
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

        console.log(
          "RAISE_TICKET_FALLBACK_PAYLOAD:",
          JSON.stringify({
            ticket_id: payload.ticket_meta.ticket_id,
            farmer_id: payload.farmer_id,
            crop: payload.crop,
            extremity: payload.extremity,
            farmers_photos_count: payload.farmers_photos.length,
            farm_photos_count: payload.farm_photos.length,
          })
        );

        const token = await getStoredToken();
        const config = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;

        const resp = await axios.post(`${BASE_URL}/api/v1/tickets/raise-ticket`, payload, config);
        console.log("RAISE_TICKET_FALLBACK_RESPONSE:", resp?.data ?? resp);

        setShowSuccess(true);
        setTimeout(() => {
          setShowSuccess(false);
          setSubmitting(false);
          // NAVIGATE BACK after successful creation (fallback)
          navigation.goBack();
        }, 900);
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

  // UI actions
  const goNext = () => {
    if (step === 0) {
      if (!canSubmit()) {
        Alert.alert("Complete farm details", "Please add at least one farm photo before continuing.");
        return;
      }
      setStep(1);
    }
  };
  const goBackStep = () => {
    if (step === 1) setStep(0);
    else navigation.goBack();
  };

  // UI snippets
  const StepPill = ({ index, label, active }) => (
    <View style={[styles.stepPill, active && styles.stepPillActive]}>
      <Text style={[styles.stepPillText, active && styles.stepPillTextActive]}>{label}</Text>
    </View>
  );

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["8%", "100%"],
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BG }}>
      <HeaderBar
        title={incidentTitle ? `Report — ${incidentTitle}` : "Report Incident"}
        onBack={goBackStep}
        onRefresh={() => {}}
      />

      <View style={styles.container}>
        {/* top stepper (kept visually but only farm is used) */}
        <View style={styles.stepHeader}>
          <View style={styles.stepsRow}>
            <StepPill index={0} label="Farm" active={true} />
          </View>

          <View style={styles.progressBarBg}>
            <Animated.View style={[styles.progressBarFill, { width: progressWidth }]} />
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
          {/* Farm Card */}
          <View style={[styles.card]}>
            <View style={styles.cardHeader}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <MaterialIcons name="tractor" size={20} />
                <Text style={styles.cardTitle}> Disaster information</Text>
              </View>
              {/* <Text style={styles.cardSubtitle}>Photos, crop & severity</Text> */}
            </View>

            <View style={{ height: 12 }} />

            <PhotoRow photos={farmPhotos} setPhotos={setFarmPhotos} onPressPhoto={onPressFarmPhoto} />

            <View style={{ height: 12 }} />

            {/* Use fetchedFarmer crop(s) as options if available (splits comma-separated values) */}
            <SelectModal label="Crops damaged" placeholder="Select Crop" options={cropOptions} value={crop} onChange={setCrop} />

            <View style={{ height: 10 }} />
            <SelectModal label="Extremity" placeholder="Select extremity" options={EXTREMITIES} value={ext} onChange={setExt} />
            <View style={{ height: 10 }} />
            <SelectModal label="Support Required" placeholder="Choose Support Type" options={SUPPORTS} value={sup} onChange={setSup} />
            <View style={{ height: 10 }} />

            {/* Use fetchedFarmer survey number(s) as options if available */}
            <SelectModal label="Survey Number" placeholder="Choose Survey Number" options={surveyOptions} value={srv} onChange={setSrv} />

            <View style={{ height: 18 }} />
            <TouchableOpacity
              style={[
                styles.ctaPrimary,
                submitting && { opacity: 0.6 },
                (!Array.isArray(farmPhotos) || farmPhotos.length === 0) && { opacity: 0.5 },
              ]}
              onPress={onFinalSubmit}
              disabled={submitting || !Array.isArray(farmPhotos) || farmPhotos.length === 0}
            >
              <Text style={styles.ctaPrimaryText}>{submitting ? "Submitting..." : "Submit report"}</Text>
            </TouchableOpacity>
          </View>

          <View style={{ height: 36 }} />
        </ScrollView>
      </View>

      <BottomBar />
      <SuccessPopup visible={showSuccess} ticket={ticketId} />
    </SafeAreaView>
  );
}

/* ---------- styles ---------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  stepHeader: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  stepsRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  stepPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#F3F4F6",
  },
  stepPillActive: {
    backgroundColor: GREEN,
  },
  stepPillText: { fontWeight: "700", color: MUTED },
  stepPillTextActive: { color: "white" },
  stepSeparator: { width: 8 },

  progressBarBg: {
    height: 6,
    backgroundColor: "#E6E6E6",
    borderRadius: 6,
    overflow: "hidden",
  },
  progressBarFill: {
    height: 6,
    backgroundColor: GREEN,
    borderRadius: 6,
    width: "8%",
  },

  card: {
    marginVertical: 10,
    backgroundColor: "white",
    borderRadius: 14,
    padding: 14,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  cardDim: { opacity: 0.65 },
  cardHeader: { marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: "800", marginLeft: 8 },
  cardSubtitle: { color: MUTED, marginTop: 4 },

  fixedField: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#F8FAFC",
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

  metaRow: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 6 },
  metaLabel: { fontSize: 12, color: MUTED },
  metaValue: { fontSize: 15, fontWeight: "700", color: TEXT },

  ctaPrimary: {
    backgroundColor: GREEN,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    flexDirection: "row",
    gap: 8,
  },
  ctaPrimaryText: { color: "white", fontWeight: "800", fontSize: 15 },

  ctaSecondary: {
    backgroundColor: "#F3F4F6",
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    flexDirection: "row",
    gap: 8,
    marginRight: 10,
  },
  ctaSecondaryText: { color: TEXT, fontWeight: "700" },
});

const localStyles = StyleSheet.create({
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
