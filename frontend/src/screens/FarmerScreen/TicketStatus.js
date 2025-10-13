// src/screens/TicketDetail.js
import React, { useEffect, useState, useCallback } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import axios from "axios";
import { useNavigation, useRoute } from "@react-navigation/native";

/**
 * TicketDetail screen
 *
 * route.params may contain:
 *  - ticket: full ticket object (preferred)
 *  - ticketId: (short id) for display only
 *  - longTicketId / _id: the long ticket id used for matching claims
 *
 * APIs used (adjust if your backend differs):
 *  - GET `${API_BASE}/api/v1/tickets/:longId`  (if available)
 *  - GET `${CLAIMS_URL}` to fetch all claims and match by long id (exact normalized equality)
 *  - Also tries approved/rejected candidate endpoints for completeness
 */

const API_BASE = "http://10.123.20.253:8000";
const TICKETS_URL = `${API_BASE}/api/v1/tickets`;
const CLAIMS_URL = `${API_BASE}/api/v1/claims`;

/* optional candidate endpoints (same as other screens) */
const APPROVED_CANDIDATES = [
  `${API_BASE}/api/v1/approvedclaims`,
  `${CLAIMS_URL}/approvedclaims`,
  `${CLAIMS_URL}/approved`,
];
const REJECTED_CANDIDATES = [
  `${API_BASE}/api/v1/rejectedclaims`,
  `${CLAIMS_URL}/rejectedclaims`,
  `${CLAIMS_URL}/rejected`,
];

// helper - normalize id for exact matching
function normalizeId(id) {
  if (id === null || id === undefined) return "";
  return String(id).replace(/[^a-z0-9]/gi, "").toLowerCase();
}

function extractClaimTicketId(c) {
  return (
    c?.ticket_id ??
    c?.ticket_meta?.ticket_id ??
    c?.ticket?.ticket_id ??
    c?.ticket_number ??
    c?.ticket_no ??
    c?.ticketId ??
    c?.ticket?.id ??
    c?.ticketIdString ??
    null
  );
}

function extractTime(c) {
  return c?.updated_at ?? c?.updatedAt ?? c?.created_at ?? c?.createdAt ?? 0;
}

function normalizeClaimStatus(c) {
  const raw = (c?.status ?? c?.claimStatus ?? c?.state ?? c?.status_text ?? "").toString().toLowerCase();
  if (!raw) return "pending";
  if (raw.includes("approve") || raw.includes("resolve") || raw.includes("complete") || raw.includes("completed"))
    return "approved";
  if (raw.includes("reject") || raw.includes("denied")) return "rejected";
  if (raw.includes("pending") || raw.includes("submitted") || raw.includes("open")) return "pending";
  return "pending";
}

export default function TicketDetail() {
  const navigation = useNavigation();
  const route = useRoute();

  // route params
  const paramTicket = route.params?.ticket ?? null;
  const paramLongId = route.params?.longTicketId ?? route.params?._id ?? null;
  const paramShortId = route.params?.ticketId ?? paramTicket?.ticket_meta?.ticket_id ?? null;

  const [ticket, setTicket] = useState(paramTicket);
  const [loadingTicket, setLoadingTicket] = useState(false);

  const [matchedClaim, setMatchedClaim] = useState(null);
  const [claimStatus, setClaimStatus] = useState("pending");
  const [loadingClaims, setLoadingClaims] = useState(false);
  const [error, setError] = useState(null);

  const longIdCandidate = ticket?._id ?? paramLongId ?? null; // authoritative long id
  const longIdNorm = normalizeId(longIdCandidate);

  const fetchJson = useCallback(async (url) => {
    try {
      const res = await axios.get(url, { headers: { Accept: "application/json" } });
      return res.data;
    } catch (e) {
      // propagate so callers can fallback
      throw e;
    }
  }, []);

  // fetch freshest ticket from server if we have a long id (best-effort)
  useEffect(() => {
    const loadTicket = async () => {
      if (!longIdCandidate) return; // nothing to fetch
      setLoadingTicket(true);
      setError(null);

      // Try GET /tickets/:id -- many APIs support this, but if not available we keep provided ticket
      try {
        const res = await axios.get(`${TICKETS_URL}/${encodeURIComponent(longIdCandidate)}`, {
          headers: { Accept: "application/json" },
        });
        // api may return { data: {...} } or the object directly
        const t = res.data && (res.data.ticket ?? res.data.data ?? res.data) ? (res.data.ticket ?? res.data.data ?? res.data) : res.data;
        if (t && typeof t === "object") setTicket(t);
      } catch (e) {
        // ignore - many backends don't have GET by id; keep route ticket if present
        // but log for debugging
        console.warn("ticket fetch by id failed:", e?.message ?? e);
      } finally {
        setLoadingTicket(false);
      }
    };

    loadTicket();
  }, [longIdCandidate]);

  // fetch claims and match exact long-id equality
  useEffect(() => {
    const loadAndMatchClaims = async () => {
      setLoadingClaims(true);
      setError(null);
      setMatchedClaim(null);
      setClaimStatus("pending");

      try {
        // 1) fetch master claims list (if available)
        let claimsAll = [];
        try {
          const data = await fetchJson(CLAIMS_URL);
          claimsAll = Array.isArray(data) ? data : data?.data ?? data?.results ?? [];
        } catch (e) {
          console.warn("Failed to fetch master claims list:", e?.message ?? e);
          claimsAll = [];
        }

        // 2) fetch candidate endpoints
        const fetchedApproved = await Promise.all(
          APPROVED_CANDIDATES.map((u) => fetchJson(u).catch((err) => { console.warn("approved fetch failed", u, err?.message ?? err); return []; }))
        ).catch(() => []);
        const fetchedRejected = await Promise.all(
          REJECTED_CANDIDATES.map((u) => fetchJson(u).catch((err) => { console.warn("rejected fetch failed", u, err?.message ?? err); return []; }))
        ).catch(() => []);

        const approvedArr = fetchedApproved.flat().filter(Boolean);
        const rejectedArr = fetchedRejected.flat().filter(Boolean);

        // unify
        const combined = [...claimsAll, ...approvedArr, ...rejectedArr].filter(Boolean);

        if (!longIdNorm) {
          // can't match without a long id; we treat as no claim
          setMatchedClaim(null);
          setClaimStatus("rejected"); // per app convention earlier: default rejected if no match
          setLoadingClaims(false);
          return;
        }

        // find claims whose extracted ticket id normalized === longIdNorm
        const matches = [];
        for (const c of combined) {
          const cid = extractClaimTicketId(c);
          if (!cid) continue;
          if (normalizeId(cid) === longIdNorm) {
            matches.push(c);
          }
        }

        if (matches.length === 0) {
          setMatchedClaim(null);
          setClaimStatus("rejected"); // per your requested semantics
          setLoadingClaims(false);
          return;
        }

        // pick the most recent claim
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

        const normalized = normalizeClaimStatus(best);
        setMatchedClaim(best);
        setClaimStatus(normalized === "approved" ? "approved" : "rejected");
      } catch (e) {
        console.error("Error loading / matching claims:", e?.message ?? e);
        setError("Failed to load claim status");
      } finally {
        setLoadingClaims(false);
      }
    };

    loadAndMatchClaims();
  }, [ticket, paramLongId, fetchJson]);

  const onRefresh = async () => {
    // re-run both fetches: fetch ticket by id (if available) and claims match
    setError(null);
    setLoadingTicket(true);
    setLoadingClaims(true);
    try {
      if (longIdCandidate) {
        try {
          const res = await axios.get(`${TICKETS_URL}/${encodeURIComponent(longIdCandidate)}`, {
            headers: { Accept: "application/json" },
          });
          const t = res.data && (res.data.ticket ?? res.data.data ?? res.data) ? (res.data.ticket ?? res.data.data ?? res.data) : res.data;
          if (t && typeof t === "object") setTicket(t);
        } catch (e) {
          console.warn("refresh ticket by id failed:", e?.message ?? e);
        }
      }
      // re-run claim matching by resetting ticket state to trigger effect
      // a simpler approach: call the claims matching effect function by toggling ticket state or re-calling it here
      // but to keep code simple, we setTicket to trigger effect (or setTicket to same object will still trigger dependencies)
      setTicket((prev) => ({ ...(prev || {}), _lastRefreshAt: Date.now() }));
    } catch (e) {
      setError("Refresh failed");
    } finally {
      setLoadingTicket(false);
      setLoadingClaims(false);
    }
  };

  const statusBadge = (s) => {
    const status = (s || "").toLowerCase();
    const mapping = {
      approved: { bg: "#ecfdf5", color: "#065f46", text: "Approved" },
      rejected: { bg: "#fff1f2", color: "#9f1239", text: "Pending" },
      pending: { bg: "#fffbeb", color: "#92400e", text: "Pending" },
    };
    const info = mapping[status] ?? { bg: "#f3f4f6", color: "#374151", text: status ?? "Unknown" };
    return (
      <View style={[styles.statusBadge, { backgroundColor: info.bg }]}>
        <Text style={[styles.statusBadgeText, { color: info.color }]}>{info.text}</Text>
      </View>
    );
  };

  // UI values derived
  const displayShortId = ticket?.ticket_meta?.ticket_id ?? paramShortId ?? ticket?._shortId ?? "(no short id)";
  const displayLongId = ticket?._id ?? paramLongId ?? "(no long id)";
  const farmerName = ticket?.farmer?.name ?? ticket?.ticket_meta?.farmer_name ?? ticket?.farmerName ?? "(unknown)";
  const created = ticket?.ticket_meta?.created_at ?? ticket?.createdAt ?? ticket?.created_at ?? null;
  const crop = ticket?.crop ?? ticket?.ticket_meta?.crop ?? ticket?.commodity ?? "-";
  const severity = ticket?.extremity ?? ticket?.ticket_meta?.severity ?? ticket?.severity ?? "-";
  const description = ticket?.ticket_meta?.incident_title ?? ticket?.description ?? ticket?.summary ?? ticket?.notes ?? "-";

  return (
    <SafeAreaView style={styles.container}>
      
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Ticket Details</Text>
          <Text style={styles.subtitle}>#{displayShortId}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Long Ticket ID</Text>
            <Text style={styles.value}>{displayLongId}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Farmer</Text>
            <Text style={styles.value}>{farmerName}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Created</Text>
            <Text style={styles.value}>{created ? new Date(created).toLocaleString() : "-"}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Crop</Text>
            <Text style={styles.value}>{crop}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Severity</Text>
            <Text style={styles.value}>{severity}</Text>
          </View>

          <View style={{ marginTop: 12 }}>
            <Text style={styles.label}>Description</Text>
            <Text style={[styles.value, { marginTop: 6 }]}>{description}</Text>
          </View>
        </View>

        {/* Status card */}
        <View style={[styles.card, { marginTop: 12 }]}>
          <View style={styles.row}>
            <Text style={styles.label}>Status</Text>
            {loadingClaims ? <ActivityIndicator size="small" /> : statusBadge(claimStatus)}
          </View>

          <View style={{ marginTop: 12 }}>
            <Text style={styles.label}>Matched Claim</Text>
            {loadingClaims ? (
              <Text style={styles.value}>Checking claims…</Text>
            ) : matchedClaim ? (
              <>
                <Text style={[styles.value, { fontWeight: "700" }]}>
                  Claim #{matchedClaim._id ?? matchedClaim.id ?? (matchedClaim.claimId ?? "(id missing)")}
                </Text>
                <Text style={styles.value}>{(matchedClaim.notes ?? matchedClaim.summary ?? matchedClaim.message ?? "").slice(0, 250)}</Text>

                <View style={{ flexDirection: "row", marginTop: 12 }}>


                  <TouchableOpacity
                    style={[styles.button, { backgroundColor: "#e5e7eb" }]}
                    onPress={() => {
                      Alert.alert("Claim Info", `Status: ${normalizeClaimStatus(matchedClaim)}\nID: ${matchedClaim._id ?? matchedClaim.id}`);
                    }}
                  >
                    <Text style={[styles.buttonText]}>Claim Info</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <Text style={styles.value}>No claim found matching this ticket's long id.</Text>
                <Text style={[styles.value, { marginTop: 8 }]}>Per configuration, this will show as Rejected.</Text>
              </>
            )}
          </View>
        </View>

        {/* Raw ticket JSON (debug) - hidden unless error */}
        {error ? (
          <View style={[styles.card, { marginTop: 12, backgroundColor: "#fff6f6" }]}>
            <Text style={{ fontWeight: "700", color: "#9f1239" }}>Error</Text>
            <Text style={{ marginTop: 8 }}>{error}</Text>
            <Text style={{ marginTop: 8, fontSize: 12, color: "#666" }}>You can refresh to retry.</Text>
          </View>
        ) : null}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 12 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
  },

  header: { marginBottom: 8, paddingHorizontal: 4 },
  title: { fontSize: 20, fontWeight: "800", color: "#0f172a" },
  subtitle: { marginTop: 4, color: "#6b7280", fontWeight: "600" },

  card: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },

  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  label: { color: "#6b7280", fontWeight: "700" },
  value: { color: "#111827", maxWidth: "75%" },

  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  statusBadgeText: { fontWeight: "800", textTransform: "capitalize" },

  button: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, justifyContent: "center" },
  buttonText: { fontWeight: "700" },
});
