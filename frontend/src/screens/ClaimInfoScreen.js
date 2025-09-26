import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Button,
  ActivityIndicator,
  Alert,
} from "react-native";
import axios from "axios";
import { downloadClaimPDF } from "../api/claims";
import { BASE_URL } from "../utils/constant";

// This screen fetches a single claim by claimId (route.params.claimId)
// Usage: navigation.navigate('ClaimInfo', { claimId: '...'} )
export default function ClaimInfoScreen({ route }) {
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
        const url = `${BASE_URL.replace(/\/$/, "")}/api/v1/claims/${encodeURIComponent(
          id
        )}`;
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

  // If claim is present but no farmer name, try to derive or fetch it
  useEffect(() => {
    let mounted = true;

    const extractNameFromClaim = (c) => {
      if (!c) return null;
      // common shapes: farmer_name, farmerName, farmer: { name, firstName, lastName }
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
        const url = `${BASE_URL.replace(/\/$/, "")}/api/v1/farmers/${encodeURIComponent(
          farmerId
        )}`;
        const res = await axios.get(url);
        const payload = res?.data;
        // common shapes: { farmer: {...} } or {...}
        const farmerObj = payload?.farmer ?? payload ?? null;
        const name =
          farmerObj?.name ??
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

      // try extract
      const extracted = extractNameFromClaim(claim);
      if (extracted) {
        if (mounted) setFarmerName(extracted);
        return;
      }

      // try fetch by farmer id (if present)
      const farmerId = claim.farmer_id ?? claim.farmerId ?? claim.farmer?._id ?? claim.farmer?.id ?? null;
      if (farmerId) {
        const name = await fetchFarmerNameById(farmerId);
        if (mounted) setFarmerName(name);
        return;
      }

      // no info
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
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!claim) {
    return (
      <View style={styles.container}>
        <Text style={styles.header}>Claim Information</Text>
        <Text>No claim found for provided id.</Text>
      </View>
    );
  }

  const photos = Array.isArray(claim.photos) ? claim.photos : [];

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>Claim Information</Text>

      <View style={styles.card}>
        <Text style={styles.title}>Claim ID: {claim._id ?? claim.id ?? "—"}</Text>

        <View style={styles.row}>
          <Text style={styles.label}>Ticket ID:</Text>
          <Text style={styles.value}>{claim.ticket_id ?? claim.ticketId ?? "—"}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Farmer ID:</Text>
          <Text style={styles.value}>{claim.farmer_id ?? claim.farmerId ?? "—"}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Farmer Name:</Text>
          <Text style={styles.value}>
            {farmerLoading ? "Loading..." : farmerName ?? "—"}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Disaster:</Text>
          <Text style={styles.value}>{claim.disaster_type ?? claim.disaster ?? "—"}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Crop / Variety:</Text>
          <Text style={styles.value}>
            {(claim.crop ?? "—") + (claim.crop_variety ? ` / ${claim.crop_variety}` : "")}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Estimated Area (ha):</Text>
          <Text style={styles.value}>{fmtNum(claim.estimated_area_ha ?? claim.estimatedAreaHa)}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Damaged Area (ha):</Text>
          <Text style={styles.value}>{fmtNum(claim.damaged_area_ha ?? claim.damagedAreaHa)}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Percent damage:</Text>
          <Text style={styles.value}>
            {claim.percent_damage ?? claim.percentDamage ? `${fmtNum(claim.percent_damage ?? claim.percentDamage)}%` : "—"}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Estimated loss:</Text>
          <Text style={styles.value}>{fmtNum(claim.estimated_loss_amount ?? claim.estimatedLossAmount)}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Claim amount:</Text>
          <Text style={styles.value}>{fmtNum(claim.claim_amount ?? claim.claimAmount)}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Status:</Text>
          <Text style={styles.value}>{claim.status ?? "—"}</Text>
        </View>

        <View style={{ marginTop: 8 }}>
          <Text style={styles.subHeader}>Notes</Text>
          <Text style={styles.notes}>{claim.notes ?? "—"}</Text>
        </View>

        <View style={{ marginTop: 8 }}>
          <Text style={styles.subHeader}>Claim Photos</Text>
          <ScrollView horizontal contentContainerStyle={styles.photosRow}>
            {photos.length > 0 ? (
              photos.map((img, i) => {
                const uri =
                  typeof img === "string" && /^https?:\/\//i.test(img)
                    ? img
                    : `${BASE_URL.replace(/\/$/, "")}/${img}`.replace(/([^:]\/)\/+/, "$1");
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

        <View style={{ marginTop: 12 }}>
          <Button
            title="Download PDF"
            onPress={() => {
              const idToSend = claim._id ?? claim.id;
              if (!idToSend) {
                Alert.alert("Cannot download", "Claim id not available.");
                return;
              }
              downloadClaimPDF(idToSend);
            }}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fff" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: { fontSize: 22, fontWeight: "bold", marginBottom: 10 },
  card: {
    padding: 12,
    marginBottom: 16,
    backgroundColor: "#f2f2f2",
    borderRadius: 8,
  },
  title: { fontSize: 16, fontWeight: "bold", marginBottom: 8 },
  row: { flexDirection: "row", marginBottom: 6 },
  label: { width: 150, fontWeight: "600" },
  value: { flex: 1 },
  subHeader: { fontSize: 14, fontWeight: "600", marginBottom: 4 },
  notes: { backgroundColor: "#fff", padding: 8, borderRadius: 6 },
  photosRow: { alignItems: "center" },
  image: {
    width: 120,
    height: 90,
    marginRight: 10,
    borderRadius: 8,
    backgroundColor: "#ddd",
  },
  noPhoto: {
    width: 160,
    height: 90,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#eee",
  },
});
