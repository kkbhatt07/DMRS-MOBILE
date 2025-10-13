// src/screens/UserTypeScreen.js
import React, { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";

export default function UserTypeScreen({ navigation }) {
  const [role, setRole] = useState("farmer");

  const roles = [
    { key: "farmer", label: "Farmer", icon: "leaf-outline" },
    { key: "sahayak", label: "State Assessor (Talathi/Patwari)", icon: "business-outline" },
    { key: "admin", label: "State Admin", icon: "shield-checkmark-outline" }, // ✅ New role
  ];

  const handleContinue = () => {
    if (role === "farmer") {
      navigation.navigate("FarmerLogin", { role });
    } else if (role === "sahayak") {
      navigation.navigate("StateLogin", { role });
    } else if (role === "admin") {
      navigation.navigate("AdminLogin", { role }); // ✅ Make sure "AdminLogin" screen exists
    }
  };

  return (
    <View style={{ flex: 1, padding: 24, backgroundColor: "#fff" }}>
      <Text
        style={{
          fontSize: 22,
          marginTop: 40,
          fontWeight: "800",
          marginBottom: 20,
        }}
      >
        Select User Type
      </Text>

      {roles.map((r) => (
        <TouchableOpacity
          key={r.key}
          onPress={() => setRole(r.key)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            borderWidth: 2,
            borderColor: r.key === role ? "#25C35A" : "#e5e5e5",
            padding: 18,
            borderRadius: 12,
            marginTop: 14,
          }}
        >
          <Ionicons
            name={r.icon}
            size={22}
            color={r.key === role ? "#25C35A" : "#666"}
            style={{ marginRight: 12 }}
          />
          <Text
            style={{
              fontSize: 16,
              color: r.key === role ? "#25C35A" : "#333",
              fontWeight: r.key === role ? "700" : "500",
            }}
          >
            {r.label}
          </Text>
        </TouchableOpacity>
      ))}

      <TouchableOpacity
        style={{
          backgroundColor: "#25C35A",
          padding: 16,
          borderRadius: 12,
          alignItems: "center",
          marginTop: 30,
          flexDirection: "row",
          justifyContent: "center",
        }}
        onPress={handleContinue}
      >
        <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>
          Save & Continue
        </Text>
        <Ionicons
          name="arrow-forward-circle"
          size={20}
          color="#fff"
          style={{ marginLeft: 8 }}
        />
      </TouchableOpacity>
    </View>
  );
}
