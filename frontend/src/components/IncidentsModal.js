// src/components/IncidentsModal.js
import React, { useEffect, useRef } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  FlatList,
  Animated,
  Platform,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";

/**
 * Props:
 *  - visible: boolean
 *  - onClose: () => void
 *  - incidents: Array<{ id: string | number, tag?: string }>
 *  - onItemPress?: (item) => void
 *  - title?: string
 */
export default function IncidentsModal({
  visible,
  onClose,
  incidents = [],
  onItemPress,
  title = "Incidents Raised",
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, speed: 16, bounciness: 6, useNativeDriver: true }),
      ]).start();
    } else {
      opacity.setValue(0);
      scale.setValue(0.95);
    }
  }, [visible, opacity, scale]);

  const renderItem = ({ item }) => (
    <Pressable
      onPress={() => navigate("TicketInfo")}
      style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          <MaterialCommunityIcons name="file-document" size={28} />
        </View>
        <View style={styles.tagWrap}>
          <Text style={styles.tagText}>{item.tag ?? "Farmer Information"}</Text>
        </View>
      </View>
      <Text style={styles.ticketId}>#{item.id}</Text>
    </Pressable>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Animated.View style={[styles.sheet, { opacity, transform: [{ scale }] }]}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <MaterialCommunityIcons name="close" size={22} />
            </TouchableOpacity>
          </View>

          <FlatList
            data={incidents}
            keyExtractor={(i, idx) => String(i.id ?? idx)}
            contentContainerStyle={{ paddingVertical: 8 }}
            ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
            renderItem={renderItem}
            ListEmptyComponent={<Text style={styles.empty}>No incidents to show.</Text>}
            showsVerticalScrollIndicator={false}
          />
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const CARD_BG = "#ffffff";
const TAG_BG = "#F6D7B6";
const TEXT = "#1C1C1C";
const SHADOW =
  Platform.OS === "ios"
    ? { shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } }
    : { elevation: 12 };

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    padding: 20,
    justifyContent: "center",
  },
  sheet: {
    backgroundColor: CARD_BG,
    borderRadius: 20,
    padding: 18,
    maxHeight: "80%",
    ...SHADOW,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: "700", color: TEXT },
  row: { flexDirection: "row", alignItems: "center", gap: 16 },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#FFF2CC",
    alignItems: "center",
    justifyContent: "center",
  },
  tagWrap: { paddingHorizontal: 14, paddingVertical: 10, backgroundColor: TAG_BG, borderRadius: 10 },
  tagText: { fontSize: 14, fontWeight: "600", color: TEXT },
  ticketId: { marginTop: 6, marginLeft: 4, fontSize: 13, color: "#444" },
  empty: { textAlign: "center", color: "#777", paddingVertical: 24 },
});
