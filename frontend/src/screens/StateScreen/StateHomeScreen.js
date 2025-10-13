// src/screens/HomeScreen.js
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
  Pressable,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

const C = {
  primary: "#22C36B",
  tileBg: "#0B7A72",
  white: "#FFFFFF",
  text: "#111827",
  border: "#E5E7EB",
  badge: "#EF4444",
  muted: "#6B7280",
};

/* --- use your constants --- */
const API_BASE = "http://10.123.20.253:8000";
const TICKETS_URL = `${API_BASE}/api/v1/tickets`;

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

const POLL_INTERVAL_MS = 30_000; // 30 seconds
const SEEN_IDS_KEY = "home_seen_ids_v1";

export default function StateHomeScreen({ navigation, route }) {
  const user = route?.params?.user ?? {
    id: "STATE000",
    name: "State Assessor #0001",
    token: undefined,
  };

  // allow overriding base from route if desired (keeps your provided constants intact)
  const overrideBase = route?.params?.apiBase;
  const ticketsUrl = overrideBase ? `${overrideBase.replace(/\/$/, "")}/api/v1/tickets` : TICKETS_URL;
  const claimsUrl = overrideBase ? `${overrideBase.replace(/\/$/, "")}/api/v1/claims` : CLAIMS_URL;

  // notifications state
  const [notifications, setNotifications] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const pollTimerRef = useRef(null);
  const abortRef = useRef(null);
  const seenIdsRef = useRef(new Set());

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  // load seen IDs from storage
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(SEEN_IDS_KEY);
        if (!mounted) return;
        if (raw) {
          const arr = JSON.parse(raw);
          seenIdsRef.current = new Set(arr);
        }
      } catch (e) {
        console.warn("Failed to load seen IDs:", e);
      }
    })();
    return () => (mounted = false);
  }, []);

  // initial load + polling
  useEffect(() => {
    abortRef.current = new AbortController();

    const doInitial = async () => {
      await fetchAndProcess(abortRef.current.signal, {
        ticketsUrl,
        claimsUrl,
        showToastOnNew: false,
      });
      setLoadingInitial(false);

      pollTimerRef.current = setInterval(() => {
        fetchAndProcess(undefined, { ticketsUrl, claimsUrl, showToastOnNew: true }).catch((e) =>
          console.warn("Poll error:", e?.message ?? e)
        );
      }, POLL_INTERVAL_MS);
    };

    doInitial().catch((e) => {
      console.warn("Initial fetch error:", e?.message ?? e);
      setLoadingInitial(false);
    });

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketsUrl, claimsUrl, user?.id, user?.token]);

  // manual refresh
  async function onRefresh() {
    setRefreshing(true);
    try {
      await fetchAndProcess(undefined, { ticketsUrl, claimsUrl, showToastOnNew: true });
    } catch (e) {
      console.warn("Refresh error:", e);
    } finally {
      setRefreshing(false);
    }
  }

  /**
   * Core fetch & process:
   * - fetch tickets (TICKETS_URL)
   * - fetch claims (CLAIMS_URL)
   * - fetch each approved-candidate endpoint and tag results as approved
   * - fetch each rejected-candidate endpoint and tag results as rejected
   */
  async function fetchAndProcess(signal, { ticketsUrl, claimsUrl, showToastOnNew = true } = {}) {
    const headers = { Accept: "application/json" };
    if (user?.token) headers["Authorization"] = `Bearer ${user.token}`;

    // helper to run a fetch and return JSON or [] safely
    async function safeFetchJson(url) {
      try {
        const res = await fetch(url, { headers, signal });
        if (!res.ok) {
          const txt = await safeText(res);
          console.warn(`Fetch failed ${url}: ${res.status} ${txt}`);
          return [];
        }
        const json = await res.json();
        // if API returns object with results, try to coerce
        if (Array.isArray(json)) return json;
        if (json && Array.isArray(json.results)) return json.results;
        // sometimes returns object keyed by id -> object -> convert to array
        if (json && typeof json === "object") return Object.values(json);
        return [];
      } catch (e) {
        console.warn("safeFetchJson error for", url, e?.message ?? e);
        return [];
      }
    }

    // parallel fetch main lists
    const [tickets, claims] = await Promise.all([safeFetchJson(ticketsUrl), safeFetchJson(claimsUrl)]);

    // fetch approved candidates (any of the candidate endpoints)
    const approvedFetches = APPROVED_CANDIDATES.map((u) => safeFetchJson(u));
    const rejectedFetches = REJECTED_CANDIDATES.map((u) => safeFetchJson(u));

    const approvedArrays = await Promise.all(approvedFetches);
    const rejectedArrays = await Promise.all(rejectedFetches);

    // flatten
    const approved = approvedArrays.flat();
    const rejected = rejectedArrays.flat();

    // normalize and combine
    const items = [
      ...(Array.isArray(tickets) ? tickets.map((t) => normalizeTicket(t)) : []),
      ...(Array.isArray(claims) ? claims.map((c) => normalizeClaim(c)) : []),
      ...(Array.isArray(approved) ? approved.map((c) => normalizeClaim(c, "approved")) : []),
      ...(Array.isArray(rejected) ? rejected.map((c) => normalizeClaim(c, "rejected")) : []),
    ];

    // newest first
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // dedupe into notifications based on seenIdsRef
    const newNotifs = [];
    for (const item of items) {
      if (!item.id) continue;
      // create a unique seen ID that includes status tag for approved/rejected origin
      const seenKey = item.type === "claim" && item.claimStatus ? `${item.id}::${item.claimStatus}` : item.id;
      if (!seenIdsRef.current.has(seenKey)) {
        seenIdsRef.current.add(seenKey);
        const title =
          item.type === "ticket"
            ? item.title || "New Ticket"
            : item.claimStatus === "approved"
            ? item.title || "Claim Approved"
            : item.claimStatus === "rejected"
            ? item.title || "Claim Rejected"
            : item.title || "Claim Update";

        const n = {
          id: `n-${item.type}-${seenKey}`, // unique per item+status
          type: item.type, // 'ticket' | 'claim'
          subType: item.claimStatus ?? null, // 'approved' | 'rejected' | null
          title,
          message: item.message || item.summary || "",
          time: item.createdAt,
          read: false,
          refId: item.refId ?? item.id,
        };
        newNotifs.push(n);
      }
    }

    // persist seen ids (best-effort) - cap size to last 5000
    try {
      const arr = Array.from(seenIdsRef.current).slice(-5000);
      await AsyncStorage.setItem(SEEN_IDS_KEY, JSON.stringify(arr));
    } catch (e) {
      console.warn("Failed to persist seen IDs:", e);
    }

    if (newNotifs.length > 0) {
      setNotifications((prev) => [...newNotifs, ...prev]);
      if (showToastOnNew) {
        Alert.alert(
          `${newNotifs.length} new item${newNotifs.length > 1 ? "s" : ""}`,
          `You have ${newNotifs.length} new notification${newNotifs.length > 1 ? "s" : ""}.`,
          [{ text: "View", onPress: () => setModalVisible(true) }, { text: "Later" }]
        );
      }
    }
  }

  // normalization functions - adapt these to your API shape if needed
  function normalizeTicket(t) {
    return {
      id: t.id ?? t.ticketId ?? t._id ?? (t.ticket_number ?? null),
      type: "ticket",
      title: t.title ?? t.summary ?? `Ticket ${t.id ?? t.ticketId ?? ""}`,
      message: t.description ?? t.message ?? t.summary ?? "",
      createdAt: t.createdAt ?? t.created_at ?? t.created_on ?? new Date().toISOString(),
      refId: t.id ?? t.ticketId ?? t._id ?? null,
    };
  }

  // normalize claims; optional status param forces claimStatus when coming from approved/rejected endpoints
  function normalizeClaim(c, forcedStatus = null) {
    const id = c.id ?? c.claimId ?? c._id ?? (c.claim_number ?? null);
    const statusFromPayload = c.status ?? c.claim_status ?? c.state ?? null;
    const claimStatus = forcedStatus ?? (typeof statusFromPayload === "string" ? statusFromPayload.toLowerCase() : statusFromPayload);
    return {
      id,
      type: "claim",
      claimStatus,
      title:
        c.title ??
        (claimStatus === "approved" ? `Claim Approved: ${id}` : claimStatus === "rejected" ? `Claim Rejected: ${id}` : `Claim ${id}`),
      message: c.notes ?? c.message ?? c.summary ?? c.remarks ?? "",
      createdAt: c.createdAt ?? c.created_at ?? c.updated_at ?? new Date().toISOString(),
      refId: id,
    };
  }

  function markAsRead(id) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }
  function markAsUnread(id) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: false } : n)));
  }
  function clearAll() {
    Alert.alert("Clear notifications", "Remove all notifications?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: () => setNotifications([]),
      },
    ]);
  }

  function openNotification(n) {
    markAsRead(n.id);
    setModalVisible(false);
    // deep link to appropriate screens
    if (n.type === "ticket") {
      navigation.navigate("TicketList", { user, highlightTicketId: n.refId });
    } else if (n.type === "claim") {
      navigation.navigate("ClaimList", { user, highlightClaimId: n.refId });
    } else {
      Alert.alert(n.title, n.message);
    }
  }

  if (loadingInitial) {
    return (
      <SafeAreaView style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 12, color: C.muted }}>Loading notifications...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.container}>
      {/* Top bar */}
      <View style={s.topBar}>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>

          {/* Notification bell */}
          <View>
            <TouchableOpacity
              style={s.iconBtn}
              onPress={() => setModalVisible(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="notifications-outline" size={20} color={C.text} />
            </TouchableOpacity>

            {/* unread badge */}
            {unreadCount > 0 && (
              <View style={s.badge}>
                <Text style={s.badgeText}>{unreadCount}</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <View style={{ paddingHorizontal: 20 }}>
        <Text style={s.welcome}>Welcome State Assessor,</Text>
        <Text style={s.name}>{user?.name}</Text>

        <View style={s.cardRow}>
          <Tile
            title="Start Assessment"
            onPress={() => navigation.navigate("TicketList", { user })}
            icon={<MaterialCommunityIcons name="file-document-multiple" size={36} color={C.white} />}
          />
          <Tile
            title="All Incidents"
            onPress={() => navigation.navigate("ClaimList", { user })}
            icon={<MaterialCommunityIcons name="file-document-check-outline" size={36} color={C.white} />}
          />
          <Tile
            title="Forecasted Disaster"
            onPress={() => navigation.navigate("ForecastingSurvey", { user })}
            icon={<MaterialCommunityIcons name="weather-partly-cloudy" size={36} color={C.white} />}
          />
        </View>
      </View>

      {/* Notification Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable style={s.modalOverlay} onPress={() => setModalVisible(false)} />
        <View style={s.modalContainer}>
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>Notifications</Text>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <TouchableOpacity onPress={clearAll} style={{ marginRight: 12 }}>
                <Text style={s.clearText}>Clear all</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={20} color={C.muted} />
              </TouchableOpacity>
            </View>
          </View>

          <FlatList
            data={notifications}
            keyExtractor={(item) => item.id}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListEmptyComponent={
              <View style={s.emptyBox}>
                <Text style={s.emptyText}>No notifications</Text>
              </View>
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[s.notificationRow, item.read ? s.read : s.unread]}
                onPress={() => openNotification(item)}
              >
                <View style={s.notificationLeft}>
                  <View style={s.notificationIcon}>
                    <MaterialCommunityIcons
                      name={item.type === "ticket" ? "ticket" : "file-document"}
                      size={20}
                      color={C.primary}
                    />
                  </View>
                </View>

                <View style={s.notificationBody}>
                  <Text style={s.notificationTitle}>
                    {item.title}
                    {item.subType ? ` · ${item.subType.toUpperCase()}` : ""}
                  </Text>
                  <Text numberOfLines={2} style={s.notificationMessage}>
                    {item.message}
                  </Text>
                  <View style={s.notificationMeta}>
                    <Text style={s.notificationTime}>{item.time}</Text>

                    <TouchableOpacity
                      onPress={() =>
                        item.read ? markAsUnread(item.id) : markAsRead(item.id)
                      }
                      style={{ paddingHorizontal: 6, paddingVertical: 4 }}
                    >
                      <Text style={s.markText}>{item.read ? "Mark unread" : "Mark read"}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            )}
            ItemSeparatorComponent={() => <View style={s.sep} />}
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/* ---------- small helpers & UI components ---------- */

function Tile({ title, icon, onPress }) {
  return (
    <TouchableOpacity style={s.tile} onPress={onPress} activeOpacity={0.9}>
      <View style={s.tileIcon}>{icon}</View>
      <Text style={s.tileText}>{title}</Text>
    </TouchableOpacity>
  );
}

/* safe read text helper */
async function safeText(res) {
  try {
    return (await res.text()).slice(0, 240);
  } catch {
    return "";
  }
}

/* stylesheet (kept mostly as before) */
const s = StyleSheet.create({
  container: { marginTop: 40, flex: 1, backgroundColor: C.white },
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  iconBtn: {
    width: 36,
    height: 36,
    marginLeft:300,
    borderRadius: 10,
    backgroundColor: C.white,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 3,
    elevation: 2,
  },
  badge: {
    position: "absolute",
    right: -2,
    top: -4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    backgroundColor: C.badge,
    borderRadius: 9,
    borderColor: C.white,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  badgeText: { color: C.white, fontSize: 10, fontWeight: "700" },
  welcome: { marginTop: 20, color: "#6B7280", fontSize: 16 },
  name: { marginTop: 2, color: C.text, fontSize: 30, fontWeight: "800" },
  cardRow: {
    marginTop: 22,
    flexDirection: "row",
    gap: 16,
    flexWrap: "wrap",
  },
  tile: {
    width: "46%",
    backgroundColor: C.tileBg,
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 14,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 5,
    marginBottom: 12,
  },
  tileIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  tileText: { color: C.white, fontWeight: "700" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  modalContainer: {
    maxHeight: "75%",
    backgroundColor: C.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingBottom: 24,
  },
  modalHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: C.text },
  clearText: { color: C.muted },
  emptyBox: { padding: 28, alignItems: "center" },
  emptyText: { color: C.muted },
  notificationRow: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  notificationLeft: {
    width: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  notificationIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(34,195,107,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  notificationBody: { flex: 1, paddingLeft: 8 },
  notificationTitle: { fontWeight: "700", color: C.text },
  notificationMessage: { color: C.muted, marginTop: 4 },
  notificationMeta: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  notificationTime: { color: C.muted, fontSize: 12 },
  markText: { color: C.primary, fontSize: 12, fontWeight: "700" },
  sep: { height: 1, backgroundColor: C.border, marginHorizontal: 12 },
  unread: { backgroundColor: "rgba(34,195,107,0.03)" },
  read: { backgroundColor: C.white },
});
