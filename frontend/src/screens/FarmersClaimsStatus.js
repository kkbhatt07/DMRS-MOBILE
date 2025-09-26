import React, { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { useNavigation } from "@react-navigation/native";

const FarmersClaimsStatus = () => {
  const navigation = useNavigation();
  const [selectedTicket, setSelectedTicket] = useState("");

  const ticketsRaised = [
    { id: "#3987612", status: "pending" },
    { id: "#3987623", status: "pending" },
  ];

  const pendingTickets = ticketsRaised.filter(t => t.status === "pending").length;
  const completedTickets = ticketsRaised.filter(t => t.status === "completed").length;

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={26} color="black" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate("Notifications")}>
          <Ionicons name="notifications-outline" size={26} color="black" />
          <View style={styles.badge}>
            <Text style={styles.badgeText}>2</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Tickets Raised */}
      <Text style={styles.heading}>Tickets Raised</Text>
      <FlatList
        horizontal
        data={ticketsRaised}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.ticketCard}
            onPress={() => alert(`Opening details for ${item.id}`)}
          >
            <Ionicons name="document-text-outline" size={30} color="#f39c12" />
            <Text style={styles.ticketText}>{item.id}</Text>
          </TouchableOpacity>
        )}
      />

      {/* Pending & Completed */}
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.statusCard, { backgroundColor: "#fdecea" }]}
          onPress={() => alert("View Pending Tickets")}
        >
          <Ionicons name="time-outline" size={30} color="#e74c3c" />
          <Text style={styles.statusNumber}>{pendingTickets}</Text>
          <Text>Pending Tickets</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.statusCard, { backgroundColor: "#eaf6fb" }]}
          onPress={() => alert("View Completed Tickets")}
        >
          <Ionicons name="checkmark-done-outline" size={30} color="#3498db" />
          <Text style={styles.statusNumber}>{completedTickets}</Text>
          <Text>Completed Tickets</Text>
        </TouchableOpacity>
      </View>

      {/* Check Claim Status */}
      <Text style={styles.heading}>Check Your Claim Status</Text>
      <Text style={styles.subText}>Please select your ticket</Text>

      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={selectedTicket}
          onValueChange={(val) => setSelectedTicket(val)}
        >
          <Picker.Item label="Select Ticket" value="" />
          {ticketsRaised.map((t) => (
            <Picker.Item key={t.id} label={t.id} value={t.id} />
          ))}
        </Picker>
      </View>

      <TouchableOpacity
        style={styles.submitBtn}
        onPress={() =>
          selectedTicket
            ? alert(`Checking claim for ${selectedTicket}`)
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
  badge: {
    position: "absolute",
    top: -4,
    right: -6,
    backgroundColor: "red",
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  badgeText: { color: "#fff", fontSize: 10 },
  heading: { fontSize: 18, fontWeight: "600", marginVertical: 10 },
  ticketCard: {
    backgroundColor: "#fef5e7",
    padding: 16,
    borderRadius: 12,
    marginRight: 12,
    alignItems: "center",
  },
  ticketText: { marginTop: 6, fontWeight: "500" },
  row: { flexDirection: "row", justifyContent: "space-between", marginTop: 20 },
  statusCard: {
    flex: 1,
    padding: 20,
    marginHorizontal: 8,
    borderRadius: 12,
    alignItems: "center",
  },
  statusNumber: { fontSize: 18, fontWeight: "600", marginTop: 4 },
  subText: { fontSize: 14, marginBottom: 6 },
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
});
