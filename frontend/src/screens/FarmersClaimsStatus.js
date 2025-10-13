// src/screens/FarmersClaimsStatus.js
import React, { useEffect, useState, useCallback } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import axios from "axios";

const API_BASE = "http://10.123.20.253:8000";
const TICKETS_URL = `${API_BASE}/api/v1/tickets`;

/* --- use your constants --- */
const BASE = "http://10.123.20.253:8000/api/v1";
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

export default function FarmersClaimsStatus() {
  const navigation = useNavigation();
  const route = useRoute();
  const farmerId = route.params?.farmerId ?? null;

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusMap, setStatusMap] = useState({}); // longTicketId -> 'approved'|'rejected'
  const [claimMap, setClaimMap] = useState({}); // longTicketId -> matched claim (most recent)
  const [error, setError] = useState(null);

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
          console.warn("candidate fetch failed:", url, e?.message ?? e);
        }
      }
      return [];
    },
    [fetchJson]
  );

  function normalizeId(id) {
    if (id === null || id === undefined) return "";
    return String(id).replace(/[^a-z0-9]/gi, "").toLowerCase();
  }

  // robust created time extractor for sorting
  const getTicketCreatedTime = (t) => {
    const cand =
      t.ticket_meta?.created_at ??
      t.createdAt ??
      t.created_at ??
      t.ticket_meta?.createdAt ??
      t.created ??
      null;
    const dt = cand ? new Date(cand).getTime() : null;
    // fallback: try timestamp-like fields or use 0
    return isNaN(dt) || dt === null ? 0 : dt;
  };

  // Fetch tickets for farmer (sorted descending by created time)
  useEffect(() => {
    const loadTickets = async () => {
      if (!farmerId) {
        setTickets([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError(null);
        const res = await axios.get(TICKETS_URL, { headers: { Accept: "application/json" } });
        const all = res.data ?? [];
        const arr = Array.isArray(all) ? all : all.data ?? [];
        const filtered = arr.filter((t) => {
          const fid =
            t.farmer?.farmer_id ??
            t.farmer_id ??
            t.ticket_meta?.farmer_id ??
            t.ticket_meta?.owner_id ??
            null;
          return String(fid) === String(farmerId);
        });

        // sort descending by created time (newest first). stable fallback: use _id string reverse
        filtered.sort((a, b) => {
          const ta = getTicketCreatedTime(a);
          const tb = getTicketCreatedTime(b);
          if (ta === tb) {
            const aid = String(a._id ?? a.id ?? "");
            const bid = String(b._id ?? b.id ?? "");
            return bid.localeCompare(aid);
          }
          return tb - ta;
        });

        setTickets(filtered);
      } catch (e) {
        console.error("Error fetching tickets:", e?.message ?? e);
        setError("Could not load tickets");
        setTickets([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    };
    loadTickets();
  }, [farmerId]);

  // Load claims and match to tickets by exact normalized long id
  useEffect(() => {
    const loadClaims = async () => {
      try {
        setLoading(true);
        setError(null);

        let claimsRaw = [];
        try {
          const data = await fetchJson(CLAIMS_URL);
          claimsRaw = Array.isArray(data) ? data : data?.data ?? data?.results ?? [];
        } catch (e) {
          console.warn("Failed to fetch master claims list:", e?.message ?? e);
          claimsRaw = [];
        }

        const approvedRaw = await tryCandidates(APPROVED_CANDIDATES);
        const rejectedRaw = await tryCandidates(REJECTED_CANDIDATES);

        const approved = Array.isArray(approvedRaw) ? approvedRaw : approvedRaw?.data ?? approvedRaw?.results ?? [];
        const rejected = Array.isArray(rejectedRaw) ? rejectedRaw : rejectedRaw?.data ?? rejectedRaw?.results ?? [];

        const combined = [...claimsRaw, ...approved, ...rejected].filter(Boolean);

        const extractTicketIdFromClaim = (c) =>
          c?.ticket_id ??
          c?.ticket_meta?.ticket_id ??
          c?.ticket?.ticket_id ??
          c?.ticket_number ??
          c?.ticket_no ??
          c?.ticketId ??
          c?.ticket?.id ??
          c?.ticketIdString ??
          null;

        const extractTime = (c) => c?.updated_at ?? c?.updatedAt ?? c?.created_at ?? c?.createdAt ?? 0;

        const extractStatus = (c) => {
          const raw = (c?.status ?? c?.claimStatus ?? c?.state ?? c?.status_text ?? "").toString().toLowerCase();
          if (!raw) return "pending";
          if (raw.includes("approve") || raw.includes("resolve") || raw.includes("complete") || raw.includes("completed"))
            return "approved";
          if (raw.includes("reject") || raw.includes("denied")) return "rejected";
          if (raw.includes("pending") || raw.includes("submitted") || raw.includes("open")) return "pending";
          return "pending";
        };

        const claimMapBuilt = {};
        const statusMapBuilt = {};

        for (const t of tickets) {
          const longTicketId =
            t._id ?? t.id ?? t.ticket_meta?.long_id ?? t.ticket_meta?.original_id ?? null;

          if (!longTicketId) {
            const fallbackKey = String(t._id ?? t.id ?? "");
            statusMapBuilt[fallbackKey] = "rejected";
            claimMapBuilt[fallbackKey] = null;
            continue;
          }

          const longNorm = normalizeId(longTicketId);
          if (!longNorm) {
            statusMapBuilt[String(longTicketId)] = "rejected";
            claimMapBuilt[String(longTicketId)] = null;
            continue;
          }

          const matches = [];
          for (const c of combined) {
            const cid = extractTicketIdFromClaim(c);
            if (!cid) continue;
            if (normalizeId(cid) === longNorm) {
              matches.push(c);
            }
          }

          if (matches.length === 0) {
            statusMapBuilt[String(longTicketId)] = "rejected";
            claimMapBuilt[String(longTicketId)] = null;
          } else {
            let best = matches[0];
            let bestTs = new Date(extractTime(best)).getTime() || 0;
            for (let i = 1; i < matches.length; i++) {
              const cand = matches[i];
              const ts = new Date(extractTime(cand)).getTime() || 0;
              if (ts > bestTs) {
                best = cand;
                bestTs = ts;
              }
            }
            const normalizedStatus = extractStatus(best);
            statusMapBuilt[String(longTicketId)] = normalizedStatus === "approved" ? "approved" : "rejected";
            claimMapBuilt[String(longTicketId)] = best;
          }
        }

        setClaimMap(claimMapBuilt);
        setStatusMap(statusMapBuilt);
      } catch (e) {
        console.error("Error loading claims:", e?.message ?? e);
        setError("Could not load claims");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    };

    // only load claims when tickets are available (so we can match by their long ids)
    if (tickets.length > 0) {
      loadClaims();
    } else {
      // clear maps if no tickets
      setClaimMap({});
      setStatusMap({});
    }
  }, [tickets, fetchJson, tryCandidates]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await axios.get(TICKETS_URL, { headers: { Accept: "application/json" } });
      const all = res.data ?? [];
      const arr = Array.isArray(all) ? all : all.data ?? [];
      const filtered = arr.filter((t) => {
        const fid =
          t.farmer?.farmer_id ??
          t.farmer_id ??
          t.ticket_meta?.farmer_id ??
          t.ticket_meta?.owner_id ??
          null;
        return String(fid) === String(farmerId);
      });

      filtered.sort((a, b) => {
        const ta = getTicketCreatedTime(a);
        const tb = getTicketCreatedTime(b);
        if (ta === tb) {
          const aid = String(a._id ?? a.id ?? "");
          const bid = String(b._id ?? b.id ?? "");
          return bid.localeCompare(aid);
        }
        return tb - ta;
      });

      setTickets(filtered);
    } catch (e) {
      console.warn("Refresh tickets error:", e?.message ?? e);
      setError("Refresh failed");
    } finally {
      setRefreshing(false);
    }
  };

  const statusBadge = (status) => {
    const s = (status || "").toLowerCase();
    const mapping = {
      approved: { bg: "#ecfdf5", color: "#065f46", text: "Approved" },
      rejected: { bg: "#fff1f2", color: "#9f1239", text: "Pending" },
    };
    const info = mapping[s] ?? { bg: "#f3f4f6", color: "#374151", text: (status || "Unknown").toString() };
    return (
      <View style={[styles.badge, { backgroundColor: info.bg, borderColor: info.color, borderWidth: 1 }]}>
        <Text style={[styles.badgeText, { color: info.color }]}>{info.text}</Text>
      </View>
    );
  };

  const openTicket = (ticket) => {
    if (!ticket) return;
    const longTicketId = ticket._id ?? ticket.id ?? ticket.ticket_meta?.long_id ?? null;
    const key = String(longTicketId ?? "");
    const claim = claimMap[key] ?? null;
    navigation.navigate("TicketStatus", { ticket, claim });
  };

  const viewClaim = (claim) => {
    if (!claim) return;
    navigation.navigate("ClaimDetail", { claim });
  };

  const renderTicket = ({ item }) => {
    const displayId = item.ticket_meta?.ticket_id ?? (item._id ? String(item._id).slice(0, 8) : "N/A");
    const longTicketId = item._id ?? item.id ?? item.ticket_meta?.long_id ?? null;
    const key = String(longTicketId ?? "");
    const status = statusMap[key] ?? "rejected";
    const farmerName = item.farmer?.name ?? item.farmerName ?? item.ticket_meta?.farmer_name ?? null;
    const created = item.ticket_meta?.created_at ?? item.createdAt ?? item.created_at ?? null;
    const matchedClaim = claimMap[key] ?? null;

    return (
      <TouchableOpacity style={styles.card} onPress={() => openTicket(item)} activeOpacity={0.9}>
        <View style={styles.left}>
          <View style={styles.iconBox}>
            <MaterialCommunityIcons name="file-document" size={20} color="#fff" />
          </View>
        </View>

        <View style={styles.center}>
          <View style={styles.idRow}>
            <Text style={styles.claimId}>#{displayId}</Text>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              {statusBadge(status)}
            </View>
          </View>

          <Text style={styles.titleText} numberOfLines={1}>
            {item.ticket_meta?.incident_title ?? item.title ?? "No title"}
          </Text>

          <Text style={styles.metaText}>
            {farmerName ? `${farmerName} • ` : ""}
            {created ? new Date(created).toLocaleString() : "Date unknown"}
          </Text>

          <Text style={styles.hintText}>Tap card to open ticket details (matching by long ticket id)</Text>
        </View>

        
      </TouchableOpacity>
    );
  };

  if (!farmerId) {
    return (
      <SafeAreaView style={styles.centerLoading}>
        <Text style={{ color: "red" }}>⚠ No farmerId provided</Text>
      </SafeAreaView>
    );
  }

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={styles.centerLoading}>
        <ActivityIndicator size="large" color="#0066cc" />
        <Text style={{ marginTop: 12, color: "#666" }}>Loading…</Text>
      </SafeAreaView>
    );
  }

  const header = (
    <View style={styles.header}>
      
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {header}

      {tickets.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>No tickets found</Text>
          <Text style={styles.emptySub}>{error ?? "This farmer hasn't raised any tickets."}</Text>
          <TouchableOpacity style={styles.tryBtn} onPress={onRefresh}>
            <Text style={styles.tryBtnText}>Reload</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={tickets}
          renderItem={renderTicket}
          keyExtractor={(item) => String(item._id ?? item.id ?? item.ticket_meta?.ticket_id ?? Math.random())}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          refreshing={refreshing}
          onRefresh={onRefresh}
          ListFooterComponent={<View style={{ height: 24 }} />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e6e6e6",
  },
  backBtn: { padding: 6, marginRight: 8 },
  refreshBtn: { padding: 6, marginLeft: 8 },
  heading: { fontSize: 18, fontWeight: "700", color: "#0f172a" },
  subHeading: { fontSize: 12, color: "#6b7280", marginTop: 2 },

  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 14,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  left: { marginRight: 12 },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: "#0066cc",
    justifyContent: "center",
    alignItems: "center",
  },
  center: { flex: 1 },
  idRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  claimId: { fontSize: 14, fontWeight: "800", color: "#0f172a" },
  titleText: { marginTop: 6, fontSize: 14, fontWeight: "700", color: "#111827" },
  metaText: { marginTop: 6, color: "#6b7280", fontSize: 13 },
  hintText: { marginTop: 6, color: "#9aa0a6", fontSize: 12 },

  right: { marginLeft: 12, alignItems: "flex-end", width: 110 },
  openBtn: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: "#eef2ff",
    borderWidth: 1,
    borderColor: "#c7d2fe",
    alignItems: "center",
  },
  openBtnText: { color: "#3730a3", fontWeight: "700", fontSize: 13 },

  badge: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, marginLeft: 8 },
  badgeText: { fontWeight: "700", fontSize: 12 },

  smallIdText: { marginTop: 6, fontSize: 10, color: "#9ca3af", textAlign: "right" },

  emptyBox: { flex: 1, padding: 24, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 18, fontWeight: "800", color: "#111827" },
  emptySub: { color: "#6b7280", marginTop: 8, textAlign: "center" },
  tryBtn: { marginTop: 14, backgroundColor: "#0066cc", paddingVertical: 10, paddingHorizontal: 18, borderRadius: 8 },
  tryBtnText: { color: "#fff", fontWeight: "700" },

  centerLoading: { flex: 1, justifyContent: "center", alignItems: "center" },
});
