// src/screens/StateTicketsDashboard.js
import React, { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Modal,
  FlatList,
} from "react-native";
import Svg, { G, Circle } from "react-native-svg";
import {
  fetchTicketStats,
  fetchTickets,
  fetchAvailableDates,
} from "../../api/ticketsApi";

// ---------- Multi-ring progress ----------
const ProgressRings = ({
  size = 200,
  strokeWidth = 14,
  rings = [
    { color: "#22C55E", value: 80 }, // completed %
    { color: "#F59E0B", value: 15 }, // pending %
    { color: "#94A3B8", value: 5 },  // leftover %
  ],
  centerPercent = 0,
}) => {
  const radius = (size - strokeWidth) / 2;

  return (
    <View style={{ width: size, height: size, alignSelf: "center" }}>
      <Svg width={size} height={size}>
        <G rotation="-90" originX={size / 2} originY={size / 2}>
          {/* base */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#ECECEC"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {rings.map((r, i) => {
            const inset = i * (strokeWidth * 0.45);
            const rR = radius - inset;
            const circ = 2 * Math.PI * rR;
            const v = Math.max(0, Math.min(100, Number.isFinite(r.value) ? r.value : 0));
            const dash = (v / 100) * circ;
            return (
              <Circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={rR}
                stroke={r.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dash},${circ}`}
                strokeLinecap="round"
                fill="none"
              />
            );
          })}
        </G>
      </Svg>

      {/* center label */}
      <View style={StyleSheet.absoluteFill}>
        <View style={styles.progressCenter}>
          <Text style={styles.percentText}>{centerPercent.toFixed(1)}%</Text>
          <Text style={styles.percentSub}>Complete</Text>
        </View>
      </View>
    </View>
  );
};

const StatCard = ({ count, label, tint = "#FFE9D6", icon = "📄" }) => (
  <View style={[styles.card, { backgroundColor: tint }]}>
    <View style={styles.cardIconWrap}>
      <Text style={styles.cardIcon}>{icon}</Text>
    </View>
    <Text style={styles.cardCount}>{count}</Text>
    <Text style={styles.cardLabel}>{label}</Text>
  </View>
);

function toDisplayDDMMYYYY(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export default function StateTicketsDashboard({ navigation }) {
  const sahayakId = "243"; // set dynamically if you have auth/user state
  const [stats, setStats] = useState({ all: 0, completed: 0, pending: 0 });
  const [availableDates, setAvailableDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null); // ISO yyyy-mm-dd or null for "All time"
  const [openDateModal, setOpenDateModal] = useState(false);

  // Load dates + initial stats
  useEffect(() => {
    (async () => {
      const dates = await fetchAvailableDates(sahayakId);
      setAvailableDates(dates);
      // default to latest date if present; else all-time
      const defaultDate = dates[dates.length - 1] || null;
      setSelectedDate(defaultDate);
    })();
  }, []);

  // Whenever selectedDate changes, (re)fetch stats
  useEffect(() => {
    (async () => {
      const data = await fetchTicketStats(sahayakId, selectedDate || undefined);
      setStats(data);
    })();
  }, [selectedDate]);

  const leftover = Math.max(stats.all - stats.completed - stats.pending, 0);
  const completedPct = stats.all ? (stats.completed / stats.all) * 100 : 0;
  const pendingPct = stats.all ? (stats.pending / stats.all) * 100 : 0;
  const leftoverPct = stats.all ? (leftover / stats.all) * 100 : 0;

  const rings = useMemo(
    () => [
      { color: "#22C55E", value: completedPct }, // green
      { color: "#F59E0B", value: pendingPct },   // amber
      { color: "#94A3B8", value: leftoverPct },  // slate
    ],
    [completedPct, pendingPct, leftoverPct]
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* top back */}
        <TouchableOpacity onPress={() => navigation?.goBack?.()} style={styles.backBtn}>
          <Text style={{ fontSize: 18 }}>←</Text>
        </TouchableOpacity>

        {/* welcome */}
        <View style={styles.headerWrap}>
          <Text style={styles.welcome}>
            Welcome, <Text style={styles.bold}>State Representative #0001</Text>
          </Text>
          <Text style={styles.subtle}>Great Work</Text>
        </View>

        {/* title */}
        <View style={{ marginTop: 10, marginBottom: 8 }}>
          <Text style={styles.titleCenter}>Your Tickets</Text>
          <Text style={styles.titleCenter}>Almost Done !</Text>
        </View>

        {/* rings */}
        <ProgressRings centerPercent={completedPct} rings={rings} />

        {/* date field */}
        <View style={{ marginTop: 24 }}>
          <Text style={styles.sectionTitle}>Start Date</Text>

          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => setOpenDateModal(true)}
          >
            <View style={styles.dateField}>
              <TextInput
                editable={false}
                placeholder="DD/MM/YYYY"
                placeholderTextColor="#9AA0A6"
                value={
                  selectedDate ? toDisplayDDMMYYYY(selectedDate) : ""
                }
                style={styles.dateInput}
              />
              <Text style={styles.calendarIcon}>📅</Text>
            </View>
          </TouchableOpacity>

          {/* date picker modal */}
          <Modal
            transparent
            visible={openDateModal}
            animationType="fade"
            onRequestClose={() => setOpenDateModal(false)}
          >
            <View style={styles.modalBackdrop}>
              <View style={styles.modalCard}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <Text style={{ fontSize: 16, fontWeight: "700" }}>Select Date</Text>
                  <TouchableOpacity onPress={() => setOpenDateModal(false)}>
                    <Text style={{ fontSize: 16 }}>✖️</Text>
                  </TouchableOpacity>
                </View>

                {/* “All time” option */}
                <TouchableOpacity
                  style={[styles.dateOption, !selectedDate && styles.dateOptionActive]}
                  onPress={() => {
                    setSelectedDate(null);
                    setOpenDateModal(false);
                  }}
                >
                  <Text style={styles.dateOptionText}>All time</Text>
                </TouchableOpacity>

                <FlatList
                  data={[...availableDates].reverse()} // latest first
                  keyExtractor={(d) => d}
                  renderItem={({ item }) => {
                    const active = item === selectedDate;
                    return (
                      <TouchableOpacity
                        style={[styles.dateOption, active && styles.dateOptionActive]}
                        onPress={() => {
                          setSelectedDate(item);
                          setOpenDateModal(false);
                        }}
                      >
                        <Text style={styles.dateOptionText}>
                          {toDisplayDDMMYYYY(item)}
                        </Text>
                      </TouchableOpacity>
                    );
                  }}
                  style={{ maxHeight: 260 }}
                />
              </View>
            </View>
          </Modal>
        </View>

        {/* stats */}
        <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
          {selectedDate ? `My Tickets (${toDisplayDDMMYYYY(selectedDate)})` : "My Tickets (All time)"}
        </Text>
        <View style={styles.cardsRow}>
  <StatCard
    count={stats.all}
    label="All Tickets raised"
    tint="#FFE9D6"
    icon="📄"
    onPress={() => navigation.navigate("AllTickets")}
  />
  <StatCard
    count={stats.completed}
    label="Completed Tickets"
    tint="#E9FCEB"
    icon="✅"
    onPress={() => navigation.navigate("CompletedTickets")}
  />
  <StatCard
    count={stats.pending}
    label="Pending Tickets"
    tint="#FFF3C9"
    icon="⏳"
    onPress={() => navigation.navigate("TicketList")}
  />
</View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  container: { flex: 1, paddingHorizontal: 20 },
  backBtn: {
    width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: "#E6E6E6",
    alignItems: "center", justifyContent: "center", marginTop: 4,
  },
  headerWrap: { alignItems: "center", marginTop: 6, marginBottom: 6 },
  welcome: { fontSize: 16, color: "#555" },
  bold: { fontWeight: "700", color: "#000" },
  subtle: { marginTop: 4, fontSize: 14, color: "#9AA0A6" },
  titleCenter: { textAlign: "center", fontSize: 18, fontWeight: "700", color: "#111" },
  progressCenter: { flex: 1, alignItems: "center", justifyContent: "center" },
  percentText: { fontSize: 22, fontWeight: "800", color: "#111" },
  percentSub: { marginTop: 4, fontSize: 12, color: "#444" },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#111" },
  dateField: {
    marginTop: 10, height: 48, borderRadius: 12, borderWidth: 1, borderColor: "#E6E6E6",
    paddingHorizontal: 14, flexDirection: "row", alignItems: "center",
  },
  dateInput: { flex: 1, fontSize: 14, color: "#111" },
  calendarIcon: { fontSize: 18, marginLeft: 6 },
  cardsRow: { flexDirection: "row", gap: 12, marginTop: 12 },
  card: {
    flex: 1, borderRadius: 16, padding: 12, justifyContent: "flex-start",
  },
  cardIconWrap: {
    width: 28, height: 28, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center", justifyContent: "center", marginBottom: 6,
  },
  cardIcon: { fontSize: 16 },
  cardCount: { fontSize: 18, fontWeight: "800", color: "#111", marginBottom: 4 },
  cardLabel: { fontSize: 12, color: "#555" },

  // modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.25)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 14,
  },
  dateOption: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#EEE",
    marginBottom: 8,
  },
  dateOptionActive: {
    borderColor: "#111",
    backgroundColor: "#F7F7F7",
  },
  dateOptionText: { fontSize: 14, color: "#111" },
});
