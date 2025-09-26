import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, FlatList } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

const API_URL = "http://10.39.244.253:8000/api/v1/claims";

export default function ClaimListScreen({ navigation }) {
  const [claims, setClaims] = useState([]);

  useEffect(() => {
    fetchClaims();
  }, []);

  async function fetchClaims() {
    try {
      const res = await fetch(API_URL);
      const data = await res.json();
      console.log("Claims:", data);
      // If API returns { claims: [...] } adjust accordingly:
      setClaims(Array.isArray(data) ? data : data.claims ?? []);
    } catch (error) {
      console.error("Error fetching claims:", error);
    }
  }

  const renderClaim = ({ item }) => (
    <View style={styles.card}>
      <MaterialCommunityIcons
        name="file-document-check-outline"
        size={40}
        color="#0066cc"
        style={{ marginRight: 15 }}
      />
      <View style={{ flex: 1 }}>
        <Text style={styles.claimId}>#{item._id ?? item.id}</Text>

        {/* pass claimId (and ticketId if you want) */}
        <TouchableOpacity
          onPress={() =>
            navigation.navigate("ClaimInfo", {
              claimId: item._id ?? item.id,
              ticketId: item.ticket_id ?? item.ticketId ?? null,
            })
          }
        >
          <Text style={styles.link}>Claim Information</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <FlatList
      data={claims}
      renderItem={renderClaim}
      keyExtractor={(item) => (item._id ?? item.id ?? Math.random().toString())}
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
  claimId: { fontWeight: "bold", fontSize: 16, marginBottom: 5 },
  link: { color: "#0066cc", fontWeight: "600" },
});
