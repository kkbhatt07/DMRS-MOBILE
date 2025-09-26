import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Button,
} from "react-native";
import { fetchTickets, downloadTicketPDF } from "../api/tickets";

export default function TicketInfoScreen() {
  const [tickets, setTickets] = useState([]);

  useEffect(() => {
    fetchTickets().then((data) => setTickets(data));
  }, []);

  if (!tickets || tickets.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.header}>Farmer Information</Text>
        <Text>No tickets available.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>Farmer Information</Text>

      {tickets.map((ticket) => (
        <View key={ticket.id} style={styles.card}>
          <Text style={styles.title}>Ticket ID: {ticket.id}</Text>
          <Text>Crop: {ticket.crop}</Text>
          <Text>Extremity: {ticket.extremity}</Text>
          <Text>Support: {ticket.support}</Text>
          <Text>Survey: {ticket.survey}</Text>
          <Text>
            Created At: {new Date(ticket.created_at).toLocaleString()}
          </Text>

          <Text style={styles.subHeader}>Farmer Photos</Text>
          <ScrollView horizontal>
            {ticket.farmers_photos.map((img, i) => (
              <Image
                key={i}
                source={{ uri: `http://10.0.2.2:8000/${img}` }}
                style={styles.image}
              />
            ))}
          </ScrollView>

          <Text style={styles.subHeader}>Farm Photos</Text>
          <ScrollView horizontal>
            {ticket.farm_photos.map((img, i) => (
              <Image
                key={i}
                source={{ uri: `http://10.0.2.2:8000/${img}` }}
                style={styles.image}
              />
            ))}
          </ScrollView>

          <Button
            title="Download PDF"
            onPress={() => downloadTicketPDF(ticket.id)}
          />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fff" },
  header: { fontSize: 22, fontWeight: "bold", marginBottom: 10 },
  card: {
    padding: 12,
    marginBottom: 16,
    backgroundColor: "#f2f2f2",
    borderRadius: 8,
  },
  title: { fontSize: 16, fontWeight: "bold", marginBottom: 6 },
  subHeader: { fontSize: 14, fontWeight: "600", marginTop: 8, marginBottom: 4 },
  image: {
    width: 100,
    height: 100,
    marginRight: 10,
    borderRadius: 8,
    backgroundColor: "#ddd",
  },
});
