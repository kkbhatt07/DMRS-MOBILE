import axios from "axios";

// 👇 Replace with your machine IP seen by your phone/emulator
// Example if backend runs on same PC: http://192.168.1.5:8000
export const BASE_URL = "http://10.128.115.253:8000";

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
});

export default client;
