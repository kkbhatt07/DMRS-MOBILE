import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons"; // icons

export default function HeaderBar({
  title,
  navigation,
  icMenu = true,
  icBell = true,
  showBadge = false,
  onMenuPress,
  onNotificationsPress,
}) {
  return (
    <View style={s.topBar}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        {/* <TouchableOpacity
          style={s.iconBtn}
          onPress={() => (onMenuPress ? onMenuPress() : navigation?.openDrawer?.())}
          activeOpacity={0.8}
        >
          <Ionicons name="menu" size={22} color={icMenu ? "#000" : "#666"} />
        </TouchableOpacity> */}

        {/* Optional title next to menu */}
        {title ? <Text style={s.title}>{title}</Text> : null}
      </View>

      {/* <TouchableOpacity
        style={s.iconBtn}
        onPress={() =>
          onNotificationsPress ? onNotificationsPress() : navigation?.navigate?.("Notifications")
        }
        activeOpacity={0.8}
      >
        <View>
          <Ionicons name="notifications-outline" size={22} color={icBell ? "#000" : "#666"} />
          {showBadge ? <View style={s.badge} /> : null}
        </View>
      </TouchableOpacity> */}
    </View>
  );
}

const s = StyleSheet.create({
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    marginLeft: 12,
    fontSize: 16,
    fontWeight: "600",
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
    elevation: 2,
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 14,
    height: 14,
    backgroundColor: "#ff0000",
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#fff",
  },
});
