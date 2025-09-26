import { Linking } from "react-native";

const API_BASE = "http://10.0.2.2:8000/api/v1/tickets"; 
// ⚠️ For Android Emulator use 10.0.2.2 instead of localhost
// If running on iOS simulator: use http://localhost:8000

// Fetch all tickets
export async function fetchTickets() {
  try {
    const res = await fetch(API_BASE + "/");
    if (!res.ok) {
      console.error("Failed to fetch tickets:", res.status);
      return [];
    }
    const data = await res.json();
    console.log("Tickets fetched:", data); // ✅ Debug
    return data;
  } catch (err) {
    console.error("Error fetching tickets:", err);
    return [];
  }
}

// Download PDF for ticket
export function downloadTicketPDF(ticketId) {
  const url = `${API_BASE}/${ticketId}/pdf`;
  console.log("Opening PDF:", url);
  Linking.openURL(url);
}
