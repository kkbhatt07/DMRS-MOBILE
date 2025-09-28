import React, { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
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
        return;
      }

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
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  if (!ticket) {
    return (
      <SafeAreaView style={[styles.container, styles.center]}>
        <Text style={styles.title}>No ticket data</Text>
        <Text style={styles.subtitle}>No ticket object was passed to this screen.</Text>
      </SafeAreaView>
    );
  }

  const renderLoading = () => {
    if (!loading) return null;
    return (
      <View style={styles.loadingOverlay} pointerEvents="none">
        <ActivityIndicator size="large" color="#16A34A" />
        <Text style={{ marginTop: 8 }}>Fetching details…</Text>
      </View>
    );
  };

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
    if (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("data:")) return s;
    if (s.startsWith("file://")) return s;
    const compact = s.replace(/\s/g, "");
    const maybeBase64 = /^[A-Za-z0-9+/=]+$/.test(compact) && compact.length > 100;
    if (maybeBase64) return `data:image/jpeg;base64,${compact}`;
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
            return src ? `<img src="${src}" width="240" style="margin:8px 0; display:block; border-radius:8px;"/>` : "";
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
            <p><b>Address:</b> ${[
              farmer.hno || farmer.house || "",
              farmer.village || "",
              farmer.sub_district || "",
              farmer.district || "",
              farmer.state || "",
            ].filter(Boolean).join(", ") || "—"}</p>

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
    <SafeAreaView style={styles.container}>
      {renderLoading()}
      {/* <View style={styles.topHeader}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Ticket</Text>
          <Text style={styles.headerSubtitle}>#{safe(ticket._id || ticket.ticket_id)}</Text>
        </View>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => Alert.alert("Notifications", "No notifications implemented.")}
        >
          <Ionicons name="notifications-outline" size={20} color="#0F172A" />
        </TouchableOpacity>
      </View> */}

      <ScrollView contentContainerStyle={{ paddingBottom: 36 }}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>{safe(farmer.name)}</Text>
              <Text style={styles.sectionSubtitle}>{[farmer.village, farmer.district, farmer.state].filter(Boolean).join(" • ")}</Text>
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

          <View style={styles.infoRowCompact}>
            <View style={styles.infoChip}>
              <Text style={styles.infoChipLabel}>Crop</Text>
              <Text style={styles.infoChipValue}>{safe(ticket.crop)}</Text>
            </View>

            <View style={styles.infoChip}>
              <Text style={styles.infoChipLabel}>Disaster</Text>
              <Text style={styles.infoChipValue}>{safe(ticketMeta.incident_title || ticketMeta.incident)}</Text>
            </View>

            <View style={styles.infoChip}>
              <Text style={styles.infoChipLabel}>Survey</Text>
              <Text style={styles.infoChipValue}>{safe(ticket.survey)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionCardTitle}>Incident reported</Text>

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

        <View style={styles.sectionCard}>
          <Text style={styles.sectionCardTitle}>Support chosen</Text>
          <View style={styles.supportRow}>
            <View style={styles.supportIcon}>
              <Ionicons name="hand-left" size={20} color="#fff" />
            </View>
            <Text style={styles.supportText}>{safe(ticket.support)}</Text>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionCardTitle}>Farm picture</Text>
          <View style={styles.farmPicBox}>
            {farmPhotoSrc ? (
              <Image source={{ uri: farmPhotoSrc }} style={styles.farmPic} />
            ) : (
              <View style={styles.farmPicPlaceholder}>
                <Ionicons name="image" size={28} color="#6B7280" />
                <Text style={{ marginTop: 8, color: "#6B7280" }}>No farm photo</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.buttonsWrap}>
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

          <TouchableOpacity style={styles.downloadBtn} onPress={generatePDF}>
            <Ionicons name="download-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.downloadBtnText}>Download as PDF</Text>
          </TouchableOpacity>
        </View>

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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  center: { justifyContent: "center", alignItems: "center" },
  title: { fontSize: 18, fontWeight: "700", color: "#0F172A" },
  subtitle: { color: "#6B7280", marginTop: 6 },

  loadingOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.7)",
    zIndex: 9999,
  },

  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "android" ? 12 : 18,
    paddingBottom: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E6EEF8",
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EEF2FF",
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  headerTitleWrap: { flex: 1, marginLeft: 12 },
  headerTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A" },
  headerSubtitle: { color: "#334155", marginTop: 2 },

  card: {
    margin: 16,
    padding: 14,
    backgroundColor: "#fff",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 10,
    elevation: 3,
  },
  rowBetween: { flexDirection: "row", alignItems: "center" },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  sectionSubtitle: { color: "#64748B", marginTop: 4 },

  avatarWrap: { marginLeft: 12 },
  avatar: { width: 70, height: 70, borderRadius: 14, backgroundColor: "#E6EEF8" },
  avatarPlaceholder: { alignItems: "center", justifyContent: "center", backgroundColor: "#111827" },

  infoRowCompact: { flexDirection: "row", marginTop: 12, justifyContent: "space-between" },
  infoChip: { flex: 1, backgroundColor: "#F8FAFC", padding: 8, borderRadius: 8, marginRight: 8 },
  infoChipLabel: { fontSize: 12, color: "#475569" },
  infoChipValue: { fontWeight: "700", marginTop: 6, color: "#0F172A" },

  sectionCard: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#EEF2F7",
  },
  sectionCardTitle: { fontWeight: "800", marginBottom: 8, color: "#0F172A" },

  infoGrid: {
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    marginTop: 6,
    paddingTop: 8,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  infoKey: { color: "#475569", fontWeight: "700" },
  infoValue: { color: "#0F172A", fontWeight: "700" },

  supportRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
  supportIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#16A34A",
    alignItems: "center",
    justifyContent: "center",
  },
  supportText: { fontWeight: "700", fontSize: 15, marginLeft: 12 },

  farmPicBox: { marginTop: 8, alignItems: "center", justifyContent: "center" },
  farmPic: { width: "100%", height: 180, borderRadius: 10 },
  farmPicPlaceholder: {
    width: "100%",
    height: 180,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E6EEF8",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FBFBFD",
  },

  buttonsWrap: { paddingHorizontal: 16, marginTop: 18, marginBottom: 24 },
  assessBtn: {
    width: "100%",
    backgroundColor: "#16A34A",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
  },
  assessBtnText: { color: "#fff", fontWeight: "800", fontSize: 16 },

  downloadBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    backgroundColor: "#0B5FFF",
    paddingVertical: 12,
    borderRadius: 10,
  },
  downloadBtnText: { color: "#fff", fontWeight: "800" },

  galleryTitle: { fontWeight: "700", color: "#334155", marginTop: 6 },
  galleryImage: {
    width: "100%",
    height: 180,
    resizeMode: "cover",
    marginTop: 8,
    borderRadius: 10,
    backgroundColor: "#eee",
  },
});
