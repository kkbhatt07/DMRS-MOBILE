// src/screens/AllClaimsMergedScreen.js
import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { fetchClaimsDashboard } from "../../api/claimsApi";
import { fetchIncidentsBySahayak } from "../../api/mockincidentsapi";
import IncidentsModal from "../../components/IncidentsModal";
import BottomBar from "../../components/BottomBar";


const C = {
  bg: "#FFFFFF",
  text: "#0F172A",
  sub: "#6B7280",
  border: "#E5E7EB",
  primary: "#22C36B",
  severe: "#F97316",
  moderate: "#FBBF24",
  low: "#34D399",
  future: "#E5E7EB",
  card1: "#FDEDEA",
  card2: "#FEF9E8",
  card3: "#EAF3F9",
  badge: "#EF4444",
};

export default function AllClaimsMergedScreen({ navigation }) {
  const [data, setData] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetchClaimsDashboard().then((d) => mounted && setData(d));
    return () => (mounted = false);
  }, []);

  useEffect(() => {
    // fetch incidents once for popup
    (async () => {
      const result = await fetchIncidentsBySahayak("243"); // mock sahayakId
      setIncidents(result);
    })();
  }, []);

  if (!data) {
    return (
      <SafeAreaView style={[s.container, { alignItems: "center", justifyContent: "center" }]}>
        <Text style={{ color: C.sub }}>Loading…</Text>
      </SafeAreaView>
    );
  }

  const { days, tickets, activities, notifications } = data;

  return (
    <SafeAreaView style={s.container}>
      {/* Top controls */}
      <View style={s.topRow}>
        <TouchableOpacity style={s.iconBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={20} color={C.text} />
        </TouchableOpacity>

        <View style={{ flexDirection: "row", gap: 10 }}>
          <TouchableOpacity style={s.iconBtn}>
            <MaterialCommunityIcons name="filter-variant" size={20} color={C.text} />
          </TouchableOpacity>

          <View>
            <TouchableOpacity style={s.iconBtn}>
              <Ionicons name="notifications-outline" size={20} color={C.text} />
            </TouchableOpacity>
            {notifications > 0 && (
              <View style={s.redDot}>
                <Text style={s.redDotText}>{notifications}</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 100 }}>
        {/* Title */}
        <Text style={s.h1}>Incidents Ranking (Extremity)</Text>

        {/* Legend */}
        <View style={s.legendRow}>
          <Legend color={C.severe} label="Severe" />
          <Legend color={C.moderate} label="Moderate" />
          <Legend color={C.low} label="Low" />
        </View>

        {/* Bar chart */}
        <View style={s.chartRow}>
          {days.map((d, i) => (
            <Bar key={i} day={d} />
          ))}
        </View>

        {/* My Tickets */}
        <Text style={s.h2}>My Tickets</Text>
        <View style={s.ticketRow}>
          <TicketCard
            color={C.card1}
            icon="document-text-outline"
            count={tickets.all}
            title="All Tickets raised"
            onPress={() => navigation.navigate("TicketsList", { filter: "all" })}
          />
          <TicketCard
            color={C.card2}
            icon="document-check-outline"
            count={tickets.completed}
            title="Completed Tickets"
            onPress={() => navigation.navigate("TicketList", { filter: "completed" })}
          />
          <TicketCard
            color={C.card3}
            icon="time-outline"
            count={tickets.pending}
            title="Pending Tickets"
            onPress={() => navigation.navigate("TicketList", { filter: "completed" })}
          />
        </View>

        {/* My Activity */}
        <Text style={s.h2}>My Activity</Text>
        {activities.map((a) => (
          <TouchableOpacity
            key={a.id}
            style={s.activityCard}
            onPress={() => navigation.navigate("StateTickets", { screen: "TicketsList", params: { filter: a.filter } })}
            activeOpacity={0.8}
          >
            <View style={s.activityLeft}>
              <View style={s.activityIconWrap}>
                <MaterialCommunityIcons name="chart-line" size={22} color={C.primary} />
              </View>
              <Text style={s.activityTitle}>Dashboard</Text>
            </View>
            <View style={s.activityRightDecor} />
          </TouchableOpacity>
        ))}
      </ScrollView>
      <BottomBar />

      {/* Popup Modal */}
      <IncidentsModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        incidents={incidents}
        onItemPress={(item) => {
          console.log("Selected incident:", item);
          setModalOpen(false);
        }}
      />
    </SafeAreaView>
  );
}

/* ---------- Pieces ---------- */

function Legend({ color, label }) {
  return (
    <View style={s.legendItem}>
      <View style={[s.legendSwatch, { backgroundColor: color }]} />
      <Text style={s.legendText}>{label}</Text>
    </View>
  );
}

function Bar({ day }) {
  const MAX = 6;
  const total = (day.severe || 0) + (day.moderate || 0) + (day.low || 0);
  const remainder = Math.max(0, MAX - total);
  const seg = (value) => ({ flex: value });

  return (
    <View style={s.barWrap}>
      <View style={s.bar}>
        {remainder > 0 && <View style={[s.seg, seg(remainder), { backgroundColor: C.future }]} />}
        {day.low > 0 && <View style={[s.seg, seg(day.low), { backgroundColor: C.low }]} />}
        {day.moderate > 0 && <View style={[s.seg, seg(day.moderate), { backgroundColor: C.moderate }]} />}
        {day.severe > 0 && <View style={[s.seg, seg(day.severe), { backgroundColor: C.severe }]} />}
      </View>
      <Text style={s.barDay}>{day.dow}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        {day.today ? (
          <View style={s.todayDot}>
            <Text style={s.todayText}>{day.d}</Text>
          </View>
        ) : (
          <Text style={s.barDate}>{day.d}</Text>
        )}
      </View>
    </View>
  );
}

function TicketCard({ color, icon, count, title, onPress }) {
  return (
    <TouchableOpacity
      style={[s.ticketCard, { backgroundColor: color }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={s.ticketIcon}>
        <Ionicons name={icon} size={18} color="#F97316" />
      </View>
      <Text style={s.ticketCount}>{count}</Text>
      <Text style={s.ticketTitle}>{title}</Text>
    </TouchableOpacity>
  );
}

function Tab({ icon }) {
  return (
    <TouchableOpacity style={s.tabItem}>
      <Ionicons name={icon} size={22} color={C.text} />
    </TouchableOpacity>
  );
}

/* ---------- Styles ---------- */
const s = StyleSheet.create({
  container: { marginTop: 35, flex: 1, backgroundColor: C.bg },
  topRow: {
    paddingHorizontal: 16,
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  iconBtn: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: C.bg,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: C.border,
  },
  redDot: {
    position: "absolute", right: 0, top: -4, minWidth: 18, height: 18,
    backgroundColor: C.badge, borderRadius: 9, alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: C.bg, paddingHorizontal: 4,
  },
  redDotText: { color: "#fff", fontSize: 10, fontWeight: "700" },

  h1: { marginTop: 16, fontSize: 20, fontWeight: "800", color: C.text },
  legendRow: { flexDirection: "row", gap: 22, alignItems: "center", marginTop: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendSwatch: { width: 18, height: 3, borderRadius: 3 },
  legendText: { color: C.sub, fontSize: 12 },

  chartRow: {
    marginTop: 14, flexDirection: "row", gap: 14, alignItems: "flex-end",
    paddingVertical: 8,
  },
  barWrap: { width: 20, alignItems: "center" },
  bar: {
    width: 20, height: 140, borderRadius: 6, overflow: "hidden",
    justifyContent: "flex-end",
  },
  seg: { width: "100%" },
  barDay: { marginTop: 6, color: C.sub, fontSize: 10 },
  barDate: { color: C.sub, fontSize: 10 },
  todayDot: {
    backgroundColor: C.low, width: 18, height: 18, borderRadius: 9,
    alignItems: "center", justifyContent: "center",
  },
  todayText: { color: "#fff", fontSize: 10, fontWeight: "700" },

  h2: { marginTop: 16, fontSize: 18, fontWeight: "800", color: C.text },
  ticketRow: { flexDirection: "row", gap: 12, marginTop: 10 },
  ticketCard: {
    flex: 1, borderRadius: 14, padding: 12, gap: 6,
  },
  ticketIcon: {
    width: 28, height: 28, borderRadius: 6, backgroundColor: "#FFF1E6",
    alignItems: "center", justifyContent: "center",
    marginBottom: 4,
  },
  ticketCount: { fontSize: 18, fontWeight: "800", color: C.text },
  ticketTitle: { color: C.sub, fontSize: 12 },

  activityCard: {
    marginTop: 10,
    backgroundColor: "#CFFAE1",
    borderRadius: 16,
    padding: 16,
    overflow: "hidden",
  },
  activityLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  activityIconWrap: {
    width: 38, height: 38, borderRadius: 10, backgroundColor: "#E8FFF3",
    alignItems: "center", justifyContent: "center",
  },
  activityTitle: { fontSize: 16, fontWeight: "700", color: C.text },
  activityRightDecor: {
    position: "absolute", right: -20, top: -10, width: 120, height: 120,
    borderRadius: 60, backgroundColor: "rgba(0,0,0,0.05)",
  },

  tabBar: {
    position: "absolute", left: 0, right: 0, bottom: 8, height: 60,
    backgroundColor: C.bg, marginHorizontal: 12, borderRadius: 16,
    flexDirection: "row", alignItems: "center", justifyContent: "space-around",
    shadowColor: "#000", shadowOpacity: 0.12, shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10, elevation: 8,
  },
  tabItem: { flex: 1, alignItems: "center", justifyContent: "center" },
});
