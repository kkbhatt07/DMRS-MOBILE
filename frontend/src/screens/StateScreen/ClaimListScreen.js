// ClaimListScreen_NoLibs.js
import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TextInput,
  RefreshControl,
  Dimensions,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

const API_URL = "http://10.123.20.253:8000/api/v1/claims";
const SCREEN_WIDTH = Dimensions.get("window").width;

// Simple segmented horizontal bar using plain Views (no libs)
function SegmentedBar({ segments = [], height = 20, borderRadius = 8 }) {
  const total = segments.reduce((s, x) => s + (x.value || 0), 0) || 1;
  return (
    <View style={[{ width: "100%", height, borderRadius, overflow: "hidden", backgroundColor: "#f3f4f6" }]}>
      <View style={{ flexDirection: "row", height: "100%" }}>
        {segments.map((seg, i) => {
          const widthPercent = (seg.value / total) * 100;
          // if value is 0, render a zero-width container to avoid flex issues
          return (
            <View
              key={seg.name + i}
              style={{
                width: `${widthPercent}%`,
                backgroundColor: seg.color,
                justifyContent: "center",
                alignItems: "center",
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function ClaimListScreen({ navigation }) {
  const [claims, setClaims] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [debounceTimer, setDebounceTimer] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchClaims();
    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, []);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const t = setTimeout(() => applyFilter(query), 300);
    setDebounceTimer(t);
    return () => clearTimeout(t);
  }, [query]);

  const fetchClaims = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(API_URL);
      const data = await res.json();
      const arr = Array.isArray(data) ? data : data.claims ?? [];
      setClaims(arr);
      setFiltered(arr);
    } catch (err) {
      console.error("Error fetching claims:", err);
      setError("Unable to load claims. Check server or network.");
      setClaims([]);
      setFiltered([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchClaims();
  }, []);

  function applyFilter(q) {
    const qLower = (q || "").trim().toLowerCase();
    if (!qLower) {
      setFiltered(claims);
      return;
    }
    const result = claims.filter((c) => {
      const id = (c._id ?? c.id ?? "").toString().toLowerCase();
      const ticket = (c.ticket_id ?? c.ticketId ?? "").toString().toLowerCase();
      const farmer = (c.farmerName ?? c.farmer_name ?? c.name ?? "").toString().toLowerCase();
      const status = (c.status ?? c.claimStatus ?? "").toString().toLowerCase();
      return id.includes(qLower) || ticket.includes(qLower) || farmer.includes(qLower) || status.includes(qLower);
    });
    setFiltered(result);
  }

  const formatDate = (d) => {
    if (!d) return "";
    const date = typeof d === "string" ? new Date(d) : d instanceof Date ? d : new Date(d);
    if (isNaN(date)) return "";
    return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  // derive counts for segmented bar / legend
  const statusCounts = useMemo(() => {
    const counts = { approved: 0, pending: 0, rejected: 0 };
    (claims || []).forEach((c) => {
      const s = (c.status ?? c.claimStatus ?? "").toString().toLowerCase();
      if (s.includes("resolve") || s.includes("approved") || s.includes("completed")) counts.approved += 1;
      else if (s.includes("pending") || s.includes("submitted") || s.includes("open")) counts.pending += 1;
      else if (s.includes("reject") || s.includes("rejected") || s.includes("denied")) counts.rejected += 1;
      else counts.pending += 1; // unknown -> pending bucket
    });
    return counts;
  }, [claims]);

  const segments = useMemo(() => {
    const { approved, pending, rejected } = statusCounts;
    return [
      { name: `Approved`, value: approved, color: "#16a34a", label: `Approved (${approved})` },
      { name: `Pending`, value: pending, color: "#f59e0b", label: `Pending (${pending})` },
      { name: `Rejected`, value: rejected, color: "#ef4444", label: `Rejected (${rejected})` },
    ];
  }, [statusCounts]);

  const renderClaim = ({ item }) => {
    const id = item._id ?? item.id ?? "N/A";
    const ticketId = item.ticket_id ?? item.ticketId ?? null;
    const status = item.status ?? item.claimStatus ?? "unknown";
    const created = item.createdAt ?? item.created_at ?? item.date ?? null;
    const farmer = item.farmerName ?? item.farmer_name ?? item.name ?? null;

    const pillStyle =
      status.toString().toLowerCase() === "resolved"
        ? styles.statusResolved
        : status.toString().toLowerCase() === "pending"
        ? styles.statusPending
        : status.toString().toLowerCase() === "rejected"
        ? styles.statusRejected
        : styles.statusNeutral;

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => navigation.navigate("ClaimInfo", { claimId: id, ticketId })}
      >
        <View style={styles.left}>
          <View style={styles.iconBox}>
            <MaterialCommunityIcons name="file-document-check-outline" size={22} color="#fff" />
          </View>
        </View>

        <View style={styles.center}>
          <View style={styles.idRow}>
            <Text style={styles.claimId}>#{id}</Text>
            <View style={[styles.statusPill, pillStyle]}>
              <Text style={styles.statusText}>{status}</Text>
            </View>
          </View>

          <Text style={styles.metaText}>
            {farmer ? `${farmer} • ` : ""}
            {ticketId ? `Ticket: ${ticketId} • ` : ""}
            {created ? formatDate(created) : ""}
          </Text>

          <Text style={styles.hintText}>Tap to open claim details</Text>
        </View>

        <View style={styles.right}>
          <MaterialCommunityIcons name="chevron-right" size={28} color="#bdbdbd" />
        </View>
      </TouchableOpacity>
    );
  };

  const keyExtractor = (item, idx) => (item._id ?? item.id ?? idx.toString());

  const header = useMemo(() => {
    const total = segments.reduce((s, x) => s + x.value, 0);
    return (
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.headerTitle}>Claims</Text>
          <Text style={styles.headerCount}>{filtered.length} results</Text>
        </View>

        <View style={styles.chartWrap}>
          <View style={{ width: "100%" }}>
            <SegmentedBar segments={segments} height={22} />
            <View style={styles.legendRow}>
              <View style={styles.legendLeft}>
                {segments.map((s) => (
                  <View key={s.name} style={styles.legendItem}>
                    <View style={[styles.legendColor, { backgroundColor: s.color }]} />
                    <Text style={styles.legendText}>{s.label}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.legendRight}>
                <Text style={styles.totalText}>Total: {total}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <MaterialCommunityIcons name="magnify" size={20} color="#666" style={{ marginRight: 8 }} />
            <TextInput
              placeholder="Search by claim id, ticket, farmer or status"
              placeholderTextColor="#9aa0a6"
              value={query}
              onChangeText={setQuery}
              style={styles.searchInput}
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
            {query.length > 0 ? (
              <TouchableOpacity onPress={() => setQuery("")} style={{ paddingHorizontal: 6 }}>
                <MaterialCommunityIcons name="close-circle" size={18} color="#999" />
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity style={styles.refreshBtn} onPress={fetchClaims}>
            <MaterialCommunityIcons name="refresh" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    );
  }, [query, filtered.length, segments]);

  if (loading && !refreshing) {
    return (
      <View style={styles.centerLoading}>
        <ActivityIndicator size="large" color="#0066cc" />
        <Text style={{ marginTop: 12, color: "#666" }}>Loading claims…</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={filtered}
      renderItem={renderClaim}
      keyExtractor={keyExtractor}
      ListHeaderComponent={header}
      contentContainerStyle={{ padding: 15, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0066cc" />}
      ListEmptyComponent={
        <View style={styles.emptyBox}>
          <MaterialCommunityIcons name="file-remove-outline" size={64} color="#d0d0d0" />
          <Text style={styles.emptyTitle}>{error ? "Couldn't load claims" : "No claims found"}</Text>
          <Text style={styles.emptySub}>{error ?? "Try refreshing or check your server."}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchClaims}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 12 },
  headerTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  headerTitle: { fontSize: 22, fontWeight: "800", color: "#1f2937" },
  headerCount: { color: "#6b7280", fontWeight: "600" },

  chartWrap: { marginBottom: 10 },

  legendRow: { flexDirection: "row", marginTop: 8, alignItems: "center", justifyContent: "space-between" },
  legendLeft: { flexDirection: "row", alignItems: "center", flexWrap: "wrap" },
  legendRight: { paddingHorizontal: 6 },
  totalText: { fontSize: 12, color: "#666", fontWeight: "600" },

  legendItem: { flexDirection: "row", alignItems: "center", marginRight: 12, marginBottom: 6 },
  legendColor: { width: 12, height: 12, borderRadius: 3, marginRight: 6 },
  legendText: { fontSize: 12, color: "#333" },

  searchRow: { flexDirection: "row", alignItems: "center" },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f6f7f9",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  searchInput: { flex: 1, fontSize: 14, color: "#111827" },
  refreshBtn: { backgroundColor: "#0066cc", marginLeft: 10, padding: 10, borderRadius: 10 },

  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    marginBottom: 12,
    borderRadius: 14,
    backgroundColor: "#fff",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  left: { marginRight: 12 },
  iconBox: { width: 48, height: 48, borderRadius: 12, backgroundColor: "#0066cc", justifyContent: "center", alignItems: "center" },
  center: { flex: 1 },
  idRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  claimId: { fontSize: 13, fontWeight: "800", color: "#111827" },
  statusPill: { marginLeft: 15, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  statusText: { color: "#fff", fontWeight: "700", fontSize: 12, textTransform: "capitalize" },
  statusResolved: { backgroundColor: "#16a34a" },
  statusPending: { backgroundColor: "#f59e0b" },
  statusRejected: { backgroundColor: "#ef4444" },
  statusNeutral: { backgroundColor: "#6b7280" },

  metaText: { marginTop: 6, color: "#6b7280", fontSize: 13 },
  hintText: { marginTop: 6, color: "#9aa0a6", fontSize: 12 },

  right: { marginLeft: 12 },

  emptyBox: { marginTop: 60, alignItems: "center" },
  emptyTitle: { fontSize: 18, color: "#444", marginTop: 10, fontWeight: "700" },
  emptySub: { color: "#777", marginTop: 6, textAlign: "center", paddingHorizontal: 24 },
  retryBtn: { marginTop: 14, backgroundColor: "#0066cc", paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  retryText: { color: "#fff", fontWeight: "700" },

  centerLoading: { flex: 1, justifyContent: "center", alignItems: "center" },
});
