import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BASE_URL } from "../utils/constant";

const API_URL = BASE_URL + "/api/v1/tickets"; // replace with LAN IP

export default function TicketListScreen({ navigation }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTickets();
  }, []);

  async function fetchTickets() {
    try {
      setLoading(true);
      const res = await fetch(API_URL);
      const data = await res.json();

      // Sort descending (latest first)
      const sorted = [...data].sort((a, b) => {
        if (a.createdAt && b.createdAt) {
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
        // fallback: sort by MongoDB ObjectId (descending)
        return b._id.localeCompare(a._id);
      });

      setTickets(sorted);
    } catch (err) {
      console.error("Error fetching tickets:", err);
    } finally {
      setLoading(false);
    }
  }

  const renderTicket = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate("TicketDetail", { ticket: item })}
      activeOpacity={0.8}
    >
      <View style={styles.iconBox}>
        <MaterialCommunityIcons name="file-document" size={32} color="#fff" />
      </View>

      <View style={{ flex: 1 }}>
        <Text style={styles.ticketId}>🎫 Ticket ID: {item._id}</Text>
        <Text style={styles.infoText}>Tap to view farmer details</Text>
      </View>

      <MaterialCommunityIcons
        name="chevron-right"
        size={28}
        color="#999"
        style={{ marginLeft: 10 }}
      />
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#ff6600" />
        <Text style={{ marginTop: 10, color: "#666" }}>Loading tickets...</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={tickets}
      renderItem={renderTicket}
      keyExtractor={(item) => item._id}
      contentContainerStyle={{ padding: 15 }}
      ListEmptyComponent={
        <View style={styles.emptyBox}>
          <MaterialCommunityIcons name="file-remove" size={50} color="#ccc" />
          <Text style={{ color: "#888", marginTop: 10 }}>No tickets found</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    marginBottom: 15,
    borderRadius: 12,
    backgroundColor: "#fff",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  iconBox: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: "#ff6600",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  ticketId: {
    fontWeight: "bold",
    fontSize: 16,
    color: "#333",
    marginBottom: 3,
  },
  infoText: {
    fontSize: 14,
    color: "#666",
  },
  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyBox: {
    justifyContent: "center",
    alignItems: "center",
    marginTop: 50,
  },
});
