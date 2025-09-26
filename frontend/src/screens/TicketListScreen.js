import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, FlatList, Image } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BASE_URL } from "../utils/constant";


const API_URL = BASE_URL+"/api/v1/tickets"; // replace with LAN IP

export default function TicketListScreen({ navigation }) {
  const [tickets, setTickets] = useState([]);

  useEffect(() => {
    fetchTickets();
  }, []);

  async function fetchTickets() {
    const res = await fetch(API_URL);
    const data = await res.json();
    console.log(data);
    
    setTickets(data);
  }

  const renderTicket = ({ item }) => (
  <View style={styles.card}>
    <MaterialCommunityIcons name="file-document" size={40} color="#ff6600" style={{ marginRight: 15 }} />
    <View style={{ flex: 1 }}>
      <Text style={styles.claimId}>#{item._id}</Text>
      <TouchableOpacity
        onPress={() => navigation.navigate("TicketDetail", { ticket: item })}
      >
        <Text style={styles.link}>Farmer Information</Text>
      </TouchableOpacity>
    </View>
  </View>
);

  return (
    <FlatList
      data={tickets}
      renderItem={renderTicket}
      keyExtractor={(item) => item._id}
      contentContainerStyle={{ padding: 15 }}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    marginBottom: 15,
    borderRadius: 10,
    backgroundColor: "#fff",
    elevation: 3,
  },
  icon: { width: 40, height: 40, marginRight: 15 },
  claimId: { fontWeight: "bold", fontSize: 16, marginBottom: 5 },
  link: { color: "#ff6600", fontWeight: "600" },
});
