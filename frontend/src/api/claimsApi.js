// src/api/claimsApi.js
export async function fetchClaimsDashboard() {
  // pretend network
  await new Promise(r => setTimeout(r, 250));

  // chart: counts per severity for last 10 days
  const days = [
    { dow: "Fri", d: 29, severe: 0, moderate: 0, low: 0 },
    { dow: "Sat", d: 30, severe: 0, moderate: 0, low: 0 },
    { dow: "Sun", d: 31, severe: 1, moderate: 1, low: 1 },
    { dow: "Mon", d: 1, severe: 0, moderate: 0, low: 0 },
    { dow: "Tue", d: 2, severe: 2, moderate: 0, low: 0 },
    { dow: "Wed", d: 3, severe: 1, moderate: 1, low: 1 },
    { dow: "Thu", d: 4, severe: 0, moderate: 4, low: 0, today: true },
    { dow: "Fri", d: 17, severe: 0, moderate: 0, low: 0, future: true },
    { dow: "Sat", d: 18, severe: 0, moderate: 0, low: 0, future: true },
    { dow: "Sun", d: 19, severe: 0, moderate: 0, low: 0, future: true },
  ];

  // ticket summary
  const tickets = {
    all: 7,
    completed: 0,
    pending: 7,
  };

  // activities
  const activities = [
    { id: "dash", title: "Dashboard", badge: "My Activity" },
  ];

  return { days, tickets, activities, notifications: 0 };
}
