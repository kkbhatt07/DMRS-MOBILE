  // src/screens/ForecastingSurveyScreen.js
  import React, { useState } from "react";
  import {
    SafeAreaView,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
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

  // SURVEY API (unchanged)
  const API_BASE = "http://10.123.20.253:8000/api/v1/survey"; // change if needed
  // USER lookup API (user requested: user_v2)
  const USER_API = "http://10.123.20.253:8000/api/v1/farmers/"; // expects ?mobile_no=XXXXXXXX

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

  const EXTREMITY_LEVELS = ["Low", "Medium", "High", "Extreme"];

  export default function ForecastingSurveyScreen({ navigation }) {
    const [mobileNo, setMobileNo] = useState("");
    const [district, setDistrict] = useState("");
    const [village, setVillage] = useState("");
    const [notes, setNotes] = useState("");
    const [photo, setPhoto] = useState(null); // { uri, name, type }
    const [loading, setLoading] = useState(false);
    const [lookupLoading, setLookupLoading] = useState(false);
    const [extremity, setExtremity] = useState("Low");
    const [responses, setResponses] = useState([
      // placeholder sample data
      {
        id: "1",
        district: "Amroha",
        village: "Village A",
        status: "Submitted",
        notes: "Sowing done",
        extremity: "Low",
        photo_url: null,
      },
      {
        id: "2",
        district: "Amroha",
        village: "Village B",
        status: "Submitted",
        notes: "Pest signs observed",
        extremity: "Medium",
        photo_url: null,
      },
    ]);

    // ---- helpers for multiple expo-image-picker result shapes ----
    function extractUri(result) {
      if (!result) return null;
      if (result.uri) return result.uri;
      if (Array.isArray(result.assets) && result.assets.length > 0)
        return result.assets[0].uri;
      return null;
    }

    function extractNameAndType(result, fallbackUri) {
      if (Array.isArray(result.assets) && result.assets.length > 0) {
        const asset = result.assets[0];
        const name = asset.fileName || asset.uri?.split?.("/").pop();
        const type = asset.type || asset.mimeType || undefined;
        return { name, type };
      }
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

        if (result.cancelled || result.canceled) return;

        const uri = extractUri(result);
        if (!uri) {
          console.warn("pickImage: no uri in result", result);
          Alert.alert("Error", "Could not read selected image. Try again.");
          return;
        }

        const { name: rawName, type: rawType } = extractNameAndType(result, uri);
        const nameCandidate =
          rawName || uri.split("/").pop() || `photo_${Date.now()}.jpg`;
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
        const nameCandidate =
          rawName || uri.split("/").pop() || `photo_${Date.now()}.jpg`;
        const match = /\.(\w+)$/.exec(nameCandidate || "");
        const ext = match ? match[1].toLowerCase() : "jpg";
        const mimeType = rawType || `image/${ext === "jpg" ? "jpeg" : ext}`;

        setPhoto({ uri, name: nameCandidate, type: mimeType });
      } catch (err) {
        console.error("takePhoto error", err);
        Alert.alert("Error", "Could not take photo. See console.");
      }
    }

    // ---- lookup farmer by mobile_no using user_v2 API ----
    async function lookupFarmer() {
      if (!mobileNo.trim()) {
        Alert.alert("Enter mobile number", "Please provide a mobile number to lookup.");
        return;
      }
      setLookupLoading(true);
      try {
        const url = `${USER_API.replace(/\/+$/, "")}?mobile_no=${encodeURIComponent(
          mobileNo.trim()
        )}`;
        console.log("Looking up farmer at:", url);

        const resp = await fetch(url, { method: "GET" });
        if (!resp.ok) {
          const body = await resp.text().catch(() => "<no body>");
          console.error("User API returned non-OK", resp.status, body);
          Alert.alert("Lookup failed", `Server returned ${resp.status}: ${body}`);
          setLookupLoading(false);
          return;
        }

        const json = await resp.json().catch(() => null);
        if (!json) {
          Alert.alert("Lookup failed", "Invalid JSON returned from server.");
          setLookupLoading(false);
          return;
        }

        // Many APIs return the object under `.data` or as root. Be defensive.
        const payload = json.data || json.user || json || null;
        if (!payload) {
          Alert.alert("Not found", "No farmer found for that mobile number.");
          setLookupLoading(false);
          return;
        }

        // Map fields - these names are defensive and can be adapted to your backend.
        // If your user_v2 has different fields, change these mappings.
        const farmerDistrict =
          payload.district || payload.address?.district || payload.location?.district || "";
        const farmerVillage =
          payload.village || payload.address?.village || payload.location?.village || "";

        // Disaster detail / remarks - may be stored under 'disaster_detail', 'remarks', or 'notes'
        const disasterDetail =
          payload.disaster_detail || payload.remarks || payload.notes || payload.remark || "";

        // Extremity - be defensive; if backend stores as number/map, try to normalize
        let farmerExt = payload.extremity || payload.severity || payload.disaster_severity || "";
        if (typeof farmerExt === "number") {
          // map numeric severity to our labels if needed
          if (farmerExt <= 1) farmerExt = "Low";
          else if (farmerExt === 2) farmerExt = "Medium";
          else if (farmerExt === 3) farmerExt = "High";
          else farmerExt = "Extreme";
        }
        if (!EXTREMITY_LEVELS.includes(farmerExt)) farmerExt = "Low"; // fallback

        // Photo url if present
        const farmerPhoto = payload.photo_url || payload.photo || payload.avatar || null;

        // Populate form fields with fetched data
        if (farmerDistrict) setDistrict(farmerDistrict);
        if (farmerVillage) setVillage(farmerVillage);
        if (disasterDetail) setNotes(String(disasterDetail));
        setExtremity(farmerExt || "Low");
        if (farmerPhoto) setPhoto({ uri: farmerPhoto, name: farmerPhoto.split("/").pop(), type: "image/jpeg" });

        Alert.alert("Lookup success", "Farmer data loaded into the form.");
      } catch (err) {
        console.error("lookupFarmer error", err);
        Alert.alert("Error", `Lookup failed: ${err.message || err}`);
      } finally {
        setLookupLoading(false);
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
        form.append("extremity", extremity);
        if (mobileNo.trim()) form.append("mobile_no", mobileNo.trim());

        if (photo && photo.uri) {
          const uri = photo.uri;
          let name = photo.name || uri.split("/").pop();
          if (!/\.?\w+$/.test(name)) name = `${name}.jpg`;
          form.append("photo", {
            uri,
            name,
            type: photo.type || "image/jpeg",
          });
        }

        // Ensure exact endpoint for your backend
        const url = `${API_BASE.replace(/\/+$/, "")}/submit`;
        console.log("Submitting survey to:", url);

        let resp;
        try {
          resp = await fetch(url, {
            method: "POST",
            body: form,
          });
        } catch (networkErr) {
          console.error("Network error while POSTing:", networkErr);
          Alert.alert(
            "Network error",
            `Could not reach server at ${url}.\n\n${networkErr.message || networkErr}`
          );
          setLoading(false);
          return;
        }

        if (!resp.ok) {
          const body = await resp.text().catch(() => "<no body>");
          console.error("Server returned non-OK:", resp.status, body);
          Alert.alert("Upload failed", `Server returned ${resp.status}: ${body}`);
          setLoading(false);
          return;
        }

        const json = await resp.json().catch(() => ({}));
        console.log("Submit success response:", json);
        const saved = json.data || json;
        const newItem = {
          id: saved._id || String(Date.now()),
          district: saved.district || district.trim(),
          village: saved.village || village.trim(),
          status: saved.status || "Submitted",
          notes: saved.notes || notes,
          extremity: saved.extremity || extremity,
          photo_url: saved.photo_url || (photo ? photo.uri : null),
        };
        setResponses((p) => [newItem, ...p]);
        setDistrict("");
        setVillage("");
        setNotes("");
        setPhoto(null);
        setExtremity("Low");
        setMobileNo("");
        Alert.alert("Saved", "Forecasting survey uploaded.");
      } catch (err) {
        console.error("submitSurvey unexpected error:", err);
        Alert.alert("Error", `Failed to upload. ${err.message || err}`);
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
              {item.village} {" "}
              <Text style={styles.rowSubtitle}>• {item.district}</Text>
            </Text>
            <Text style={styles.rowMeta} numberOfLines={2}>
              {item.notes ? item.notes : "No notes"}
            </Text>
            <View style={styles.rowBottom}>
              <View
                style={[
                  styles.statusPill,
                  item.status === "Submitted"
                    ? styles.statusSubmitted
                    : styles.statusOther,
                ]}
              >
                <Text style={styles.statusText}>{item.status}</Text>
              </View>

              {/* Extremity pill */}
              <View style={[styles.extremityPillWrapper]}>
                <View
                  style={[
                    styles.extremityPill,
                    item.extremity === "Low" && styles.extLow,
                    item.extremity === "Medium" && styles.extMedium,
                    item.extremity === "High" && styles.extHigh,
                    item.extremity === "Extreme" && styles.extExtreme,
                  ]}
                >
                  <Text style={styles.extremityText}>{item.extremity || "N/A"}</Text>
                </View>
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

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.formCard}>
              {/* Mobile lookup field */}
              <Text style={styles.formLabel}>Farmer mobile number</Text>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Enter mobile number to load farmer"
                  value={mobileNo}
                  onChangeText={setMobileNo}
                  placeholderTextColor={C.muted}
                  keyboardType="phone-pad"
                  autoCorrect={false}
                />

                <TouchableOpacity
                  style={{ marginLeft: 8, paddingVertical: 10 }}
                  onPress={lookupFarmer}
                  disabled={lookupLoading}
                >
                  {lookupLoading ? (
                    <ActivityIndicator color={C.primary} />
                  ) : (
                    <Text style={{ color: C.primaryDark, fontWeight: "700" }}>Lookup</Text>
                  )}
                </TouchableOpacity>
              </View>

              {/* Extremity selector */}
              <Text style={[styles.formLabel, { marginTop: 12 }]}>Extremity</Text>
              <View style={styles.extremityRow}>
                {EXTREMITY_LEVELS.map((level) => {
                  const active = extremity === level;
                  return (
                    <TouchableOpacity
                      key={level}
                      onPress={() => setExtremity(level)}
                      style={[
                        styles.extremityOption,
                        active ? styles.extremityOptionActive : null,
                        level === "Low" ? { marginLeft: 0 } : null,
                      ]}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.extremityOptionText,
                          active ? styles.extremityOptionTextActive : null,
                        ]}
                      >
                        {level}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.photoRow}>
                <TouchableOpacity style={styles.photoAction} onPress={pickImage}>
                  <Ionicons name="image" size={18} color={C.primaryDark} />
                  <Text style={styles.photoActionText}>Pick photo</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.photoAction, styles.photoActionPrimary]}
                  onPress={takePhoto}
                >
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
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitText}>Submit survey</Text>
                )}
              </TouchableOpacity>
            </View>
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

    // extremity selector
    extremityRow: {
      flexDirection: "row",
      marginTop: 6,
      gap: 8,
    },
    extremityOption: {
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 8,
      backgroundColor: "#F3F4F6",
      borderWidth: 1,
      borderColor: "transparent",
      marginRight: 8,
    },
    extremityOptionActive: {
      backgroundColor: C.primary,
      borderColor: C.primaryDark,
    },
    extremityOptionText: {
      fontWeight: "700",
      color: C.primaryDark,
      fontSize: 13,
    },
    extremityOptionTextActive: {
      color: "#fff",
    },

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

    // extremity badge styles for list items
    extremityPillWrapper: { marginLeft: 8 },
    extremityPill: {
      paddingVertical: 4,
      paddingHorizontal: 8,
      borderRadius: 999,
      backgroundColor: "#F3F4F6",
    },
    extremityText: { fontSize: 12, fontWeight: "700", color: C.muted },

    extLow: { backgroundColor: "#E6F8EE" },
    extMedium: { backgroundColor: "#FFEDD5" },
    extHigh: { backgroundColor: "#FED7D7" },
    extExtreme: { backgroundColor: "#FEE2E2" },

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
