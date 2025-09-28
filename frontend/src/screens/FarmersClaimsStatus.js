import React, { useEffect, useState, useCallback } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { useNavigation, useRoute } from "@react-navigation/native";
import axios from "axios";

const API_BASE = "http://10.128.115.253:8000";
const TICKETS_URL = `${API_BASE}/api/v1/tickets`;

/* --- use your constants --- */
const BASE = "http://10.128.115.253:8000/api/v1";
const CLAIMS_URL = `${BASE}/claims`;
const APPROVED_CANDIDATES = [
  `${BASE}/approvedclaims`,
  `${CLAIMS_URL}/approvedclaims`,
  `${CLAIMS_URL}/approved`,
];
const REJECTED_CANDIDATES = [
  `${BASE}/rejectedclaims`,
  `${CLAIMS_URL}/rejectedclaims`,
  `${CLAIMS_URL}/rejected`,
];

const FarmersClaimsStatus = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const farmerId = route.params?.farmerId ?? null;

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState("");
  const [statusMap, setStatusMap] = useState({}); // ticket_id -> 'approved'|'rejected'|'pending'|'no-claim'

  const fetchJson = useCallback(async (url) => {
    const res = await axios.get(url, { headers: { Accept: "application/json" } });
    return res.data;
  }, []);

  const tryCandidates = useCallback(
    async (candidates = []) => {
      for (const url of candidates) {
        try {
          const data = await fetchJson(url);
          return data;
        } catch (e) {
          // continue to next candidate
          console.warn(`candidate fetch failed: ${url}`, e?.message ?? e);
        }
      }
      return [];
    },
    [fetchJson]
  );

  useEffect(() => {
    const fetchTickets = async () => {
      if (!farmerId) {
        console.log("❌ No farmerId passed to FarmersClaimsStatus");
        return;
      }
      try {
        setLoading(true);
        const res = await axios.get(TICKETS_URL);
        const filtered = (res.data || []).filter((t) => t.farmer?.farmer_id === farmerId);
        setTickets(filtered);
      } catch (err) {
        console.error("Error fetching tickets:", err?.message ?? err);
        setTickets([]);
      } finally {
        setLoading(false);
      }
    };
    fetchTickets();
  }, [farmerId]);

  // Load approved + rejected claim lists and build status map keyed by ticket_id
  useEffect(() => {
    const loadClaimStatuses = async () => {
      try {
        setLoading(true);
        const approvedRaw = await tryCandidates(APPROVED_CANDIDATES);
        const rejectedRaw = await tryCandidates(REJECTED_CANDIDATES);

        // normalize arrays (some endpoints may return { data: [...] } or similar)
        const approved = Array.isArray(approvedRaw)
          ? approvedRaw
          : approvedRaw?.data ?? approvedRaw?.results ?? [];
        const rejected = Array.isArray(rejectedRaw)
          ? rejectedRaw
          : rejectedRaw?.data ?? rejectedRaw?.results ?? [];

        const map = {};

        // mark approved first (priority)
        for (const c of approved) {
          const tid = c?.ticket_id ?? c?.ticket_meta?.ticket_id ?? null;
          if (tid) map[String(tid)] = "approved";
        }

        // then mark rejected if not approved
        for (const c of rejected) {
          const tid = c?.ticket_id ?? c?.ticket_meta?.ticket_id ?? null;
          if (tid && !map[String(tid)]) map[String(tid)] = "rejected";
        }

        // ensure tickets we have show at least 'pending' if no entry
        for (const t of tickets) {
          const key = String(t.ticket_meta?.ticket_id ?? t._id ?? "");
          if (!key) continue;
          if (!map[key]) map[key] = "pending";
        }

        setStatusMap(map);
      } catch (e) {
        console.error("Error loading claim statuses:", e?.message ?? e);
      } finally {
        setLoading(false);
      }
    };

    loadClaimStatuses();
    // keep dependency on tickets so newly loaded tickets get 'pending' marking
  }, [tickets, tryCandidates]);

  if (!farmerId) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={{ color: "red" }}>⚠ No farmerId provided</Text>
      </SafeAreaView>
    );
  }

  const statusBadge = (status) => {
    const s = (status || "").toLowerCase();
    const mapping = {
      pending: { bg: "#fffbeb", color: "#92400e", text: "Pending" },
      approved: { bg: "#ecfdf5", color: "#065f46", text: "Approved" },
      rejected: { bg: "#fff1f2", color: "#9f1239", text: "Rejected" },
      "no-claim": { bg: "#f3f4f6", color: "#374151", text: "No Claim" },
    };
    const info = mapping[s] ?? mapping["no-claim"];
    return (
      <View style={[styles.badge, { backgroundColor: info.bg }]}>
        <Text style={[styles.badgeText, { color: info.color }]}>{info.text}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={26} color="black" />
        </TouchableOpacity>
      </View>

      <Text style={styles.heading}>Tickets Raised</Text>

      {loading ? (
        <ActivityIndicator size="large" style={{ marginTop: 20 }} />
      ) : tickets.length === 0 ? (
        <Text>No tickets found for this farmer.</Text>
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => {
            const ticketKey = String(item.ticket_meta?.ticket_id ?? item._id ?? "");
            const status = statusMap[ticketKey] ?? "no-claim";
            return (
              <View style={styles.ticketCard}>
                <Ionicons name="document-text-outline" size={30} color="#f39c12" />
                <View style={{ marginLeft: 10, flex: 1 }}>
                  <Text style={styles.ticketText}>
                    Ticket #{item.ticket_meta?.ticket_id ?? item._id}
                  </Text>
                  <Text numberOfLines={1}>{item.ticket_meta?.incident_title || "No Incident"}</Text>
                  <Text>
                    {item.ticket_meta?.created_at
                      ? new Date(item.ticket_meta?.created_at).toLocaleDateString()
                      : "-"}
                  </Text>
                  <Text>
                    Crop: {item.crop ?? "-"} | Severity: {item.extremity ?? "-"}
                  </Text>
                </View>

                {statusBadge(status)}
              </View>
            );
          }}
        />
      )}

      <Text style={styles.heading}>Check Your Claim Status</Text>
      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={selectedTicket}
          onValueChange={(val) => setSelectedTicket(val)}
        >
          <Picker.Item label="Select Ticket" value="" />
          {tickets.map((t) => {
            const ticketKey = String(t.ticket_meta?.ticket_id ?? t._id ?? "");
            const status = statusMap[ticketKey] ?? "no-claim";
            return (
              <Picker.Item
                key={t._id}
                label={`#${t.ticket_meta?.ticket_id ?? t._id} - ${t.ticket_meta?.incident_title ?? "No Incident"} [${status}]`}
                value={t._id}
              />
            );
          })}
        </Picker>
      </View>

      <TouchableOpacity
        style={styles.submitBtn}
        onPress={() =>
          selectedTicket
            ? alert(`Checking claim for ticket ${selectedTicket}`)
            : alert("Please select a ticket")
        }
      >
        <Text style={styles.submitText}>Submit</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

export default FarmersClaimsStatus;

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fff" },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  heading: { fontSize: 18, fontWeight: "600", marginVertical: 10 },
  ticketCard: {
    flexDirection: "row",
    backgroundColor: "#fef5e7",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: "center",
  },
  ticketText: { fontWeight: "500" },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    marginBottom: 20,
  },
  submitBtn: {
    backgroundColor: "#2ecc71",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  submitText: { color: "#fff", fontWeight: "600" },
  badge: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, marginBottom: 6 },
  badgeText: { fontWeight: "700", fontSize: 12 },
});
