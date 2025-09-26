// src/api/mockIncidentsApi.js

// simulate small network delay
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Mock: get incidents for a sahayak/user
 * @param {string|number} sahayakId
 * @returns {Promise<Array<{id:string, tag:string}>>}
 */
export async function fetchIncidentsBySahayak(sahayakId) {
  await sleep(400); // simulate latency
  return [
    { id: "3987612", tag: "Farmer Information" },
    { id: "3987623", tag: "Farmer Information" },
    { id: "3987701", tag: "Farmer Information" },
  ];
}
