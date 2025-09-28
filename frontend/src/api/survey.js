// src/api/survey.js
import axios from "axios";

const API_URL = "http://10.128.115.253:8000/api/v1/survey"; // adjust to your server

export async function submitSurvey({ farmerId, district, village, notes, photo }) {
  const formData = new FormData();
  formData.append("farmerId", farmerId);
  formData.append("district", district);
  formData.append("village", village);
  formData.append("notes", notes);
  if (photo) {
    formData.append("photo", {
      uri: photo,
      name: "photo.jpg",
      type: "image/jpeg",
    });
  }

  const res = await axios.post(`${API_URL}/submit`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}

export async function fetchSurveyByFarmer(farmerId) {
  const res = await axios.get(`${API_URL}/farmer/${farmerId}`);
  return res.data;
}
