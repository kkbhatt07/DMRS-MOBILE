// src/api/ticketsApi.js

// 🧪 Dummy mode – mirror how real endpoints would look later.
// const BASE_URL = "https://your-backend-url.com/api";

const makeDate = (y, m, d) =>
  `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

// ---- Dummy dataset, scoped by date ----
const DATES = [
  makeDate(2025, 9, 1),
  makeDate(2025, 9, 2),
  makeDate(2025, 9, 3),
  makeDate(2025, 9, 4),
];

const DAILY = {
  [DATES[0]]: {
    stats: { all: 11, completed: 6, pending: 4 },
    tickets: [
      { id: "TKT003", title: "Crop insurance query", status: "pending", date: DATES[0] },
      { id: "TKT004", title: "Soil test follow-up", status: "completed", date: DATES[0] },
      { id: "TKT005", title: "PM-KISAN eligibility", status: "completed", date: DATES[0] },
    ],
  },
  [DATES[1]]: {
    stats: { all: 8, completed: 5, pending: 3 },
    tickets: [
      { id: "TKT002", title: "Subsidy claim follow-up", status: "completed", date: DATES[1] },
      { id: "TKT006", title: "Land record mismatch", status: "pending", date: DATES[1] },
    ],
  },
  [DATES[2]]: {
    stats: { all: 12, completed: 9, pending: 3 },
    tickets: [
      { id: "TKT007", title: "Fertilizer outlet mapping", status: "completed", date: DATES[2] },
      { id: "TKT008", title: "Bank account seeding", status: "pending", date: DATES[2] },
    ],
  },
  [DATES[3]]: {
    stats: { all: 15, completed: 11, pending: 4 },
    tickets: [
      { id: "TKT001", title: "Farmer registration issue", status: "pending", date: DATES[3] },
      { id: "TKT009", title: "Irrigation entitlement", status: "completed", date: DATES[3] },
    ],
  },
};

// Fallback (when a date has no data)
const EMPTY = { stats: { all: 0, completed: 0, pending: 0 }, tickets: [] };

// Helper to merge stats if you ever want a range or “All time”
function combineStats(list) {
  return list.reduce(
    (acc, cur) => ({
      all: acc.all + (cur?.stats?.all || 0),
      completed: acc.completed + (cur?.stats?.completed || 0),
      pending: acc.pending + (cur?.stats?.pending || 0),
    }),
    { all: 0, completed: 0, pending: 0 }
  );
}

// 🔹 GET /tickets/available-dates/:sahayakId
export async function fetchAvailableDates(/* sahayakId */) {
  try {
    // Real: const res = await fetch(`${BASE_URL}/tickets/available-dates/${sahayakId}`);
    // return await res.json();
    return DATES.slice().sort(); // ISO date strings
  } catch (e) {
    console.warn("fetchAvailableDates failed:", e.message);
    return [];
  }
}

// 🔹 GET /tickets/stats/:sahayakId?date=YYYY-MM-DD
export async function fetchTicketStats(sahayakId, date) {
  try {
    console.log("fetchTicketStats dummy:", sahayakId, date);
    if (!date) {
      // pretend "all time" is the sum of all dummy days
      return combineStats(Object.values(DAILY));
    }
    return (DAILY[date] || EMPTY).stats;
  } catch (e) {
    console.warn("fetchTicketStats failed:", e.message);
    return { all: 0, completed: 0, pending: 0 };
  }
}

// 🔹 GET /tickets/:sahayakId?status=all|completed|pending&date=YYYY-MM-DD
export async function fetchTickets(sahayakId, status = "all", date) {
  try {
    console.log("fetchTickets dummy:", sahayakId, status, date);
    const pool = date ? (DAILY[date] || EMPTY).tickets : Object.values(DAILY).flatMap(d => d.tickets);
    if (status === "all") return pool;
    return pool.filter((t) => t.status === status);
  } catch (e) {
    console.warn("fetchTickets failed:", e.message);
    return [];
  }
}
