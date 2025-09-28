import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { downloadClaimPDF } from "../api/claims";
import { BASE_URL } from "../utils/constant";

// Usage: navigation.navigate('ClaimInfo', { claimId: '...'} )
export default function ClaimInfoScreen({ route, navigation }) {
  const [claim, setClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [farmerName, setFarmerName] = useState(null);
  const [farmerLoading, setFarmerLoading] = useState(false);

  const claimId = route?.params?.claimId ?? route?.params?._id ?? null;

  useEffect(() => {
    let mounted = true;

    const fetchClaim = async (id) => {
      if (!id) {
        if (mounted) {
          Alert.alert("Missing id", "No claimId provided in route.params.");
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      try {
        const url = `${BASE_URL.replace(/\/$/, "")}/api/v1/claims/${encodeURIComponent(id)}`;
        const res = await axios.get(url);
        const payload = res?.data;
        const claimObj = payload?.claim ?? payload ?? null;
        if (mounted) setClaim(claimObj);
      } catch (err) {
        console.error("fetchClaim error:", err?.response?.data ?? err.message ?? err);
        if (mounted) {
          Alert.alert("Error", "Failed to fetch claim. Check console for details.");
          setClaim(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchClaim(claimId);
    return () => (mounted = false);
  }, [claimId]);

  useEffect(() => {
    let mounted = true;

    const extractNameFromClaim = (c) => {
      if (!c) return null;
      const direct =
        c.farmer_name ??
        c.farmerName ??
        (c.farmer && (c.farmer.name ?? `${c.farmer.firstName ?? ""} ${c.farmer.lastName ?? ""}`.trim())) ??
        null;
      if (direct && typeof direct === "string" && direct.trim() !== "") return direct;
      return null;
    };

    const fetchFarmerNameById = async (farmerId) => {
      if (!farmerId) return null;
      setFarmerLoading(true);
      try {
        const url = `${BASE_URL.replace(/\/$/, "")}/api/v1/farmers/${encodeURIComponent(farmerId)}`;
        const res = await axios.get(url);
        const payload = res?.data;
        const farmerObj = payload?.farmer ?? payload ?? null;
        const name =
          farmerObj?.farmer_name ??
          farmerObj?.fullName ??
          (farmerObj?.firstName || farmerObj?.lastName
            ? `${farmerObj.firstName ?? ""} ${farmerObj.lastName ?? ""}`.trim()
            : null);
        return name;
      } catch (err) {
        console.warn("Failed to fetch farmer:", err?.response?.data ?? err.message ?? err);
        return null;
      } finally {
        if (mounted) setFarmerLoading(false);
      }
    };

    (async () => {
      if (!claim) {
        setFarmerName(null);
        return;
      }

      const extracted = extractNameFromClaim(claim);
      if (extracted) {
        if (mounted) setFarmerName(extracted);
        return;
      }

      const farmerId = claim.farmer_id ?? claim.farmerId ?? claim.farmer?._id ?? claim.farmer?.id ?? null;
      if (farmerId) {
        const name = await fetchFarmerNameById(farmerId);
        if (mounted) setFarmerName(name);
        return;
      }

      if (mounted) setFarmerName(null);
    })();

    return () => {
      mounted = false;
    };
  }, [claim]);

  const safeDate = (d) => {
    try {
      return d ? new Date(d).toLocaleString() : "—";
    } catch {
      return d;
    }
  };

  const fmtNum = (n) => (n === null || n === undefined ? "—" : String(n));

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" />
      </SafeAreaView>
    );
  }

  if (!claim) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.topRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#0F172A" />
          </TouchableOpacity>
          <Text style={styles.header}>Claim Information</Text>
        </View>
        <View style={styles.emptyState}>
          <Text>No claim found for provided id.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const photos = Array.isArray(claim.photos) ? claim.photos : [];

  const handleDownload = () => {
    const idToSend = claim._id ?? claim.id;
    if (!idToSend) {
      Alert.alert("Cannot download", "Claim id not available.");
      return;
    }
    downloadClaimPDF(idToSend).catch((e) => {
      console.warn("downloadClaimPDF error", e);
      Alert.alert("Download failed", "See console for details.");
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* <View style={styles.topRow}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.header}>Claim Information</Text>
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={handleDownload} style={styles.iconAction}>
          <Ionicons name="download-outline" size={20} color="#0F172A" />
        </TouchableOpacity>
      </View> */}

      <ScrollView contentContainerStyle={{ paddingBottom: 36 }}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Claim ID</Text>
              <Text style={styles.titleValue}>{claim._id ?? claim.id ?? "—"}</Text>
            </View>

            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>Status</Text>
              <View style={[styles.statusPill, claim.status === "approved" ? styles.statusApproved : styles.statusPending]}>
                <Text style={styles.statusText}>{claim.status ?? "—"}</Text>
              </View>
            </View>
          </View>

          <View style={styles.infoBlock}>
            <InfoRow label="Ticket ID" value={claim.ticket_id ?? claim.ticketId ?? "—"} />
            <InfoRow label="Farmer ID" value={claim.farmer_id ?? claim.farmerId ?? "—"} />
            {/* <InfoRow label="Farmer Name" value={farmerLoading ? "Loading..." : farmerName ?? "—"} /> */}
            <InfoRow label="Disaster" value={claim.disaster_type ?? claim.disaster ?? "—"} />
            <InfoRow label="Crop / Variety" value={(claim.crop ?? "—") + (claim.crop_variety ? ` / ${claim.crop_variety}` : "")} />
            <InfoRow label="Estimated Area (ha)" value={fmtNum(claim.estimated_area_ha ?? claim.estimatedAreaHa)} />
            <InfoRow label="Damaged Area (ha)" value={fmtNum(claim.damaged_area_ha ?? claim.damagedAreaHa)} />
            <InfoRow label="Percent damage" value={claim.percent_damage ?? claim.percentDamage ? `${fmtNum(claim.percent_damage ?? claim.percentDamage)}%` : "—"} />
            <InfoRow label="Estimated loss" value={fmtNum(claim.estimated_loss_amount ?? claim.estimatedLossAmount)} />
            <InfoRow label="Claim amount" value={fmtNum(claim.claim_amount ?? claim.claimAmount)} />
            {/* <InfoRow label="Created" value={safeDate(claim.createdAt ?? claim.created)} /> */}
          </View>

          <View style={{ marginTop: 8 }}>
            <Text style={styles.subHeader}>Notes</Text>
            <Text style={styles.notes}>{claim.notes ?? "—"}</Text>
          </View>

          <View style={{ marginTop: 12 }}>
            <Text style={styles.subHeader}>Claim Photos</Text>
            <ScrollView horizontal contentContainerStyle={styles.photosRow}>
              {photos.length > 0 ? (
                photos.map((img, i) => {
                  const uri =
                    typeof img === "string" && /^https?:\/\//i.test(img)
                      ? img
                      : `${BASE_URL.replace(/\/$/, "")}/${img}`.replace(/([^:]\/)\//, "$1");
                  return (
                    <Image
                      key={i}
                      source={{ uri }}
                      style={styles.image}
                      resizeMode="cover"
                    />
                  );
                })
              ) : (
                <View style={styles.noPhoto}>
                  <Text>No photos uploaded</Text>
                </View>
              )}
            </ScrollView>
          </View>

          {/* <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate("Assessment", { ticketId: claim.ticket_id })}>
              <Text style={styles.primaryBtnText}>Open Assessment</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.ghostBtn} onPress={handleDownload}>
              <Text style={styles.ghostBtnText}>Download PDF</Text>
            </TouchableOpacity>
          </View> */}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value ?? "—"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  topRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: Platform.OS === "android" ? 12 : 18, paddingBottom: 12, backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#E6EEF8" },
  backBtn: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "#EEF2FF" },
  iconAction: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "#fff", borderWidth: 1, borderColor: "#F1F5F9" },
  header: { fontSize: 18, fontWeight: "800", color: "#0F172A", marginLeft: 12 },

  card: { margin: 16, padding: 14, backgroundColor: "#fff", borderRadius: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowOffset: { width: 0, height: 6 }, shadowRadius: 10, elevation: 3 },
  rowBetween: { flexDirection: "row", alignItems: "center" },
  title: { fontSize: 13, color: "#475569", fontWeight: "700" },
  titleValue: { fontSize: 16, color: "#0F172A", fontWeight: "800", marginTop: 4 },
  metaCol: { alignItems: "flex-end" },
  metaLabel: { fontSize: 12, color: "#64748B" },
  statusPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, marginTop: 6 },
  statusApproved: { backgroundColor: "#ECFDF5" },
  statusPending: { backgroundColor: "#FEF3C7" },
  statusText: { fontWeight: "700", color: "#0F172A" },

  infoBlock: { marginTop: 12, borderTopWidth: 1, borderTopColor: "#F1F5F9", paddingTop: 12 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8 },
  infoLabel: { color: "#64748B", fontWeight: "700", width: 160 },
  infoValue: { color: "#0F172A", fontWeight: "700", flex: 1, textAlign: "right" },

  subHeader: { fontSize: 14, fontWeight: "600", marginBottom: 6, color: "#0F172A" },
  notes: { backgroundColor: "#F8FAFC", padding: 10, borderRadius: 8 },

  photosRow: { alignItems: "center", paddingVertical: 6 },
  image: { width: 120, height: 90, marginRight: 10, borderRadius: 8, backgroundColor: "#ddd" },
  noPhoto: { width: 160, height: 90, alignItems: "center", justifyContent: "center", borderRadius: 8, backgroundColor: "#F3F4F6" },

  actionsRow: { flexDirection: "row", marginTop: 16, justifyContent: "space-between" },
  primaryBtn: { flex: 1, backgroundColor: "#16A34A", paddingVertical: 12, borderRadius: 10, alignItems: "center", marginRight: 8 },
  primaryBtnText: { color: "#fff", fontWeight: "800" },
  ghostBtn: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#E6EEF8", paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  ghostBtnText: { color: "#0F172A", fontWeight: "700" },

  emptyState: { padding: 20, alignItems: "center" },
});
