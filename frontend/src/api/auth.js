import client from "./client";

export const login = (role, user_id, password) =>
  client.post("/auth/login", { role, user_id, password });

export const sendOtp = (phone, role) =>
  client.post("/auth/send-otp", { phone, role });

export const verifyOtp = (phone, otp) =>
  client.post("/auth/verify-otp", { phone, otp });

export const fetchIncidents = () => client.get("/incidents");
