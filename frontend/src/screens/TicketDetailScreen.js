// TicketDetailScreen.jsx
import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "../utils/constant"; // adjust path if needed

export default function TicketDetailScreen({ route, navigation }) {
  const initialTicket = route?.params?.ticket ?? null;
  const [ticket, setTicket] = useState(initialTicket);
  const [loading, setLoading] = useState(false);

  // Helper to load token if your API requires auth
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
    } catch (e) {
      // ignore
    }
    return null;
  };

  // Defensive JSON parse (strings that contain JSON)
  const safeJsonParse = (v) => {
    if (v === null || v === undefined) return v;
    if (typeof v === "object") return v;
    if (typeof v === "string") {
      try {
        const t = v.trim();
        if ((t.startsWith("{") && t.endsWith("}")) || (t.startsWith("[") && t.endsWith("]"))) {
          return JSON.parse(t);
        }
      } catch (e) {
        // fallthrough
      }
    }
    return v;
  };

  // If crucial nested fields missing, attempt to fetch full ticket by id
  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!initialTicket) return;
      const parsedTicketMeta = safeJsonParse(initialTicket.ticket_meta) ?? {};
      const parsedFarmer = safeJsonParse(initialTicket.farmer) ?? {};

      const missingTicketMeta =
        parsedTicketMeta === undefined ||
        parsedTicketMeta === null ||
        (typeof parsedTicketMeta === "object" && Object.keys(parsedTicketMeta || {}).length === 0);
      const missingFarmer =
        parsedFarmer === undefined ||
        parsedFarmer === null ||
        (typeof parsedFarmer === "object" && Object.keys(parsedFarmer || {}).length === 0);

      if (!missingTicketMeta && !missingFarmer) {
        // everything present, nothing to fetch
        return;
      }

      // We have partial ticket, fetch complete ticket from backend using _id
      const ticketId = initialTicket._id || initialTicket.ticket_id || initialTicket.id;
      if (!ticketId) {
        console.warn("TicketDetailScreen: cannot fetch full ticket — no id present.");
        return;
      }

      try {
        setLoading(true);
        const token = await getTokenFromStorage();
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const resp = await axios.get(`${BASE_URL}/api/v1/tickets/${ticketId}`, { headers });
        const data = resp?.data?.data ?? resp?.data ?? resp;
        if (mounted && data) {
          // merge carefully: preserve top-level fields from initialTicket, but prefer backend values
          const merged = {
            ...initialTicket,
            ...data,
            ticket_meta: safeJsonParse(data.ticket_meta ?? initialTicket.ticket_meta) ?? {},
            farmer: safeJsonParse(data.farmer ?? initialTicket.farmer) ?? {},
            farmers_photos: safeJsonParse(data.farmers_photos ?? data.farmer_photos ?? initialTicket.farmers_photos ?? []) ?? [],
            farm_photos: safeJsonParse(data.farm_photos ?? data.farmPhotos ?? initialTicket.farm_photos ?? []) ?? [],
          };
          setTicket(merged);
        }
      } catch (err) {
        console.warn("TicketDetailScreen: fetching full ticket failed:", err?.message ?? err);
        // Not fatal — we keep rendering with what we have
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
    // only run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If still no ticket at all, show message
  if (!ticket) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.title}>No ticket data</Text>
        <Text style={{ color: "#666", marginTop: 8 }}>No ticket object was passed to this screen.</Text>
      </View>
    );
  }

  // show loading indicator overlay if fetching full ticket
  const renderLoading = () => {
    if (!loading) return null;
    return (
      <View style={styles.loadingOverlay}>
        <ActivityIndicator size="large" color="#25C35A" />
        <Text style={{ marginTop: 8 }}>Fetching details...</Text>
      </View>
    );
  };

  // normalize arrays that might be stringified
  const normalizeArrayField = (val) => {
    if (val === null || val === undefined) return [];
    if (Array.isArray(val)) return val.filter(Boolean);
    if (typeof val === "string") {
      const parsed = safeJsonParse(val);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
      const parts = val.split(",").map((s) => s.trim()).filter(Boolean);
      if (parts.length) return parts;
      if (val.trim().length) return [val.trim()];
    }
    return [];
  };

  const ticketMeta = safeJsonParse(ticket.ticket_meta) || {};
  const farmer = safeJsonParse(ticket.farmer) || {};
  const farmerPhotos = normalizeArrayField(ticket.farmers_photos ?? ticket.farmer_photos ?? []);
  const farmPhotos = normalizeArrayField(ticket.farm_photos ?? ticket.farmPhotos ?? []);

  const safe = (v) => (v === null || v === undefined || v === "" ? "—" : String(v));

  const normalizeImageUri = (uri) => {
    if (!uri) return null;
    const s = String(uri).trim();
    // If it's already an http(s) or data URI, return as-is
    if (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("data:")) return s;
    // file:// URIs are valid in React Native Image but may not render inside HTML used by Print.printToFileAsync.
    // For PDF generation via HTML, prefer remote URLs or base64 data URIs.
    if (s.startsWith("file://")) {
      // Return as-is for RN <Image/> display.
      // Note: Print.printToFileAsync may not display file:// images in generated HTML.
      return s;
    }
    // fallback: if looks like base64 (very loose test), convert to data URI
    const compact = s.replace(/\s/g, "");
    const maybeBase64 = /^[A-Za-z0-9+/=]+$/.test(compact) && compact.length > 100;
    if (maybeBase64) return `data:image/jpeg;base64,${compact}`;
    // otherwise assume it's a relative path or short id — return as-is (may not render)
    return s;
  };

  const avatarSrc = normalizeImageUri(farmerPhotos[0] || farmer.avatar || farmer.photo) || null;
  const farmPhotoSrc = normalizeImageUri(farmPhotos[0] || ticket.farm_photo || null) || null;

  const generatePDF = async () => {
    try {
      const fmap = (arr) =>
        (arr || [])
          .map((u) => {
            const src = normalizeImageUri(u);
            // If src is a local file:// path it may not be embedded into generated HTML PDF.
            // Prefer to have remote URLs or data:image/... base64 URIs here.
            return src ? `<img src="${src}" width="240" style="margin:8px 0; display:block;"/>` : "";
          })
          .join("");

      const html = ` 
        <html>
          <body style="font-family: Arial, sans-serif; padding:20px; color:#111;">
            <h1>Ticket #${safe(ticket._id || ticket.ticket_id)}</h1>

            <h2>Incident</h2>
            <p><b>Incident:</b> ${safe(ticketMeta.incident_title || ticketMeta.incident)}</p>
            <p><b>Crop:</b> ${safe(ticket.crop)}</p>
            <p><b>Extremity:</b> ${safe(ticket.extremity)}</p>
            <p><b>Support:</b> ${safe(ticket.support)}</p>
            <p><b>Survey:</b> ${safe(ticket.survey)}</p>

            <h3>Farmer Details</h3>
            <p><b>Name:</b> ${safe(farmer.name)}</p>
            <p><b>Farmer ID:</b> ${safe(farmer.farmer_id)}</p>
            <p><b>Mobile:</b> ${safe(farmer.mobile_no)}</p>
            <p><b>State:</b> ${safe(farmer.state)}</p>
            <p><b>District:</b> ${safe(farmer.district)}</p>
            <p><b>Sub-district:</b> ${safe(farmer.sub_district)}</p>
            <p><b>Village:</b> ${safe(farmer.village)}</p>
            <p><b>Farmer Survey No:</b> ${safe(farmer.survey_no)}</p>
            <p><b>Farmer Crop:</b> ${safe(farmer.crop)}</p>

            <h3>Farmer Photos</h3>
            ${fmap(farmerPhotos) || "<p>No farmer photos</p>"}

            <h3>Farm Photos</h3>
            ${fmap(farmPhotos) || "<p>No farm photos</p>"}
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (err) {
      console.error("PDF generation failed", err);
      Alert.alert("Error", "Failed to generate PDF. (If images are local file paths, try using remote URLs or base64 images.)");
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 36 }}>
      {renderLoading()}

      {/* Header row */}
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color="#111" />
        </TouchableOpacity>

        <View style={{ flex: 1 }} />

        <TouchableOpacity
          style={[styles.iconBtn, { marginRight: 12 }]}
          onPress={() => {
            Alert.alert("Notifications", "No notifications implemented.");
          }}
        >
          <Ionicons name="notifications-outline" size={20} color="#111" />
        </TouchableOpacity>
      </View>

      {/* Title Row */}
      <View style={styles.titleRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.ticketLabel}>Ticket</Text>
          <View style={styles.ticketRow}>
            <Text style={styles.ticketNum}>#{safe(ticket._id || ticket.ticket_id)}</Text>
          </View>
        </View>

        <View style={styles.avatarWrap}>
          {avatarSrc ? (
            <Image source={{ uri: avatarSrc }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Ionicons name="person" size={32} color="#fff" />
            </View>
          )}
        </View>
      </View>

      {/* Farmer name & address */}
      <View style={{ paddingHorizontal: 20 }}>
        <Text style={styles.fieldLabel}>Farmer Full Name</Text>
        <View style={styles.textBox}>
          <Text style={styles.textBoxText}>{safe(farmer.name)}</Text>
        </View>

        <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Farmer Address</Text>
        <View style={[styles.textBox, { minHeight: 72 }]}>
          <Text style={styles.textBoxText}>
            {[
              farmer.hno || farmer.house || "",
              farmer.village || "",
              farmer.sub_district || "",
              farmer.district || "",
              farmer.state || "",
            ]
              .filter(Boolean)
              .join(", ") || "—"}
          </Text>
        </View>
      </View>

      {/* Incident reported */}
      <View style={[styles.sectionBox, { marginTop: 16 }]}>
        <Text style={styles.sectionBoxTitle}>Incident reported</Text>

        <View style={styles.infoGrid}>
          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Disaster Type</Text>
            <Text style={styles.infoValue}>{safe(ticketMeta.incident_title || ticketMeta.incident)}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Extremity</Text>
            <Text style={styles.infoValue}>{safe(ticket.extremity)}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Crop Damaged</Text>
            <Text style={styles.infoValue}>{safe(ticket.crop)}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Survey number</Text>
            <Text style={styles.infoValue}>{safe(ticket.survey)}</Text>
          </View>
        </View>
      </View>

      {/* Support chosen */}
      <View style={[styles.sectionBox, { marginTop: 12 }]}>
        <Text style={styles.sectionBoxTitle}>Support chosen</Text>
        <View style={styles.supportRow}>
          <View style={styles.supportIcon}>
            <Ionicons name="hand-left" size={28} color="#fff" />
          </View>
          <TouchableOpacity onPress={() => {}} style={{ marginLeft: 12 }}>
            <Text style={styles.supportText}>{safe(ticket.support)}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Farm picture box */}
      <View style={[styles.sectionBox, { marginTop: 12 }]}>
        <Text style={styles.sectionBoxTitle}>Farm picture</Text>
        <View style={styles.farmPicBox}>
          {farmPhotoSrc ? (
            <Image source={{ uri: farmPhotoSrc }} style={styles.farmPic} />
          ) : (
            <View style={styles.farmPicPlaceholder}>
              <Ionicons name="image" size={26} color="#444" />
            </View>
          )}
        </View>
      </View>

      {/* Buttons */}
      <View style={styles.buttonsWrap}>
        <View style={{ marginVertical: 16 }}>
          <TouchableOpacity
            style={styles.assessBtn}
            onPress={() =>
              navigation.navigate("Assessment", {
                ticketId: ticket._id || ticket.id || ticket.ticket_id,
                farmerId: (farmer && (farmer._id || farmer.farmer_id || farmer.farmerId)) || null,
              })
            }
          >
            <Text style={styles.assessBtnText}>Take Assessment</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.downloadBtn} onPress={generatePDF}>
          <Text style={styles.downloadBtnText}>Download as PDF</Text>
        </TouchableOpacity>
      </View>

      {/* Optional galleries */}
      {(farmerPhotos.length > 0 || farmPhotos.length > 0) && (
        <View style={{ paddingHorizontal: 20, marginTop: 12 }}>
          {farmerPhotos.length > 0 && <Text style={styles.galleryTitle}>Farmer Photos</Text>}
          {farmerPhotos.map((u, i) => {
            const src = normalizeImageUri(u);
            return src ? <Image key={`f-${i}`} source={{ uri: src }} style={styles.galleryImage} /> : null;
          })}
          {farmPhotos.length > 0 && <Text style={[styles.galleryTitle, { marginTop: 8 }]}>Farm Photos</Text>}
          {farmPhotos.map((u, i) => {
            const src = normalizeImageUri(u);
            return src ? <Image key={`farm-${i}`} source={{ uri: src }} style={styles.galleryImage} /> : null;
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 12, backgroundColor: "#fff", flex: 1 },
  center: { justifyContent: "center", alignItems: "center" },
  loadingOverlay: {
    position: "absolute",
    left: 0, right: 0, top: 0, bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.7)",
    zIndex: 9999,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#eee",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 1,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  ticketLabel: { color: "#111", fontWeight: "700", marginBottom: 6 },
  ticketRow: { flexDirection: "row", alignItems: "center" },
  ticketNum: { fontSize: 18, fontWeight: "800", marginRight: 8 },

  avatarWrap: { marginLeft: 12 },
  avatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: "#eee" },
  avatarPlaceholder: { alignItems: "center", justifyContent: "center", backgroundColor: "#374151" },

  fieldLabel: { paddingHorizontal: 20, marginTop: 8, fontWeight: "700", color: "#111" },
  textBox: {
    marginTop: 6,
    marginHorizontal: 0,
    padding: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#111",
    backgroundColor: "#fff",
  },
  textBoxText: { color: "#111" },

  sectionBox: {
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: "#111",
    borderRadius: 8,
    padding: 12,
    backgroundColor: "#fff",
  },
  sectionBoxTitle: { fontWeight: "800", marginBottom: 8 },

  infoGrid: {
    borderTopWidth: 1,
    borderTopColor: "#eee",
    marginTop: 6,
    paddingTop: 8,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 0,
  },
  infoKey: { color: "#111", fontWeight: "700" },
  infoValue: { color: "#111", fontWeight: "700" },

  supportRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
  supportIcon: {
    width: 46,
    height: 46,
    borderRadius: 8,
    backgroundColor: "#25C35A",
    alignItems: "center",
    justifyContent: "center",
  },
  supportText: { fontWeight: "700", fontSize: 16 },

  farmPicBox: {
    marginTop: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  farmPic: { width: "100%", height: 130, borderRadius: 6 },
  farmPicPlaceholder: {
    width: "100%",
    height: 130,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fafafa",
  },

  buttonsWrap: {
    paddingHorizontal: 20,
    marginTop: 18,
    alignItems: "center",
  },
  assessBtn: {
    width: "100%",
    backgroundColor: "#25C35A",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  assessBtnText: { color: "#fff", fontWeight: "800", fontSize: 16, letterSpacing: 0.2 },

  downloadBtn: {
    width: "100%",
    marginTop: 12,
    backgroundColor: "#007bff",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  downloadBtnText: { color: "#fff", fontWeight: "800" },

  galleryTitle: { fontWeight: "700", color: "#374151", marginTop: 6 },
  galleryImage: {
    width: "100%",
    height: 180,
    resizeMode: "cover",
    marginTop: 8,
    borderRadius: 8,
    backgroundColor: "#eee",
  },
});
