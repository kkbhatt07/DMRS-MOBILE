import { Linking } from "react-native";

const API_BASE = "http://10.128.115.253:8000/api/v1/claims";
// ⚠️ Android Emulator → 10.0.2.2
// ⚠️ iOS Simulator → http://localhost:8000
// ⚠️ Physical device → use your machine LAN IP (e.g. http://192.168.x.x:8000)


// Fetch all claims
export async function fetchClaims() {
  try {
    const res = await fetch(API_BASE + "/");
    if (!res.ok) {
      console.error("Failed to fetch claims:", res.status);
      return [];
    }
    const data = await res.json();
    console.log("Claims fetched:", data); // ✅ Debug
    return data;
  } catch (err) {
    console.error("Error fetching claims:", err);
    return [];
  }
}

// Download PDF for claim
export function downloadClaimPDF(claimId) {
  const url = `${API_BASE}/${claimId}/pdf`;
  console.log("Opening Claim PDF:", url);
  Linking.openURL(url);
}
