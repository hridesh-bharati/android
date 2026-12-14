// src\dashboard\admin\studentManagement\AttendanceConsol\Attendance.js
import React, { useState, useEffect } from "react";
import { StyleSheet, Text, View, FlatList, TouchableOpacity } from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "../../../../services/firebase";

export default function Attendance() {
  const [students, setStudents] = useState([]);
  const [statusMap, setStatusMap] = useState({});

  useEffect(() => {
    const q = query(collection(db, "admissions"), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snap) => {
      setStudents(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, []);

  const toggleStatus = (id) => {
    setStatusMap((prev) => ({
      ...prev,
      [id]: prev[id] === "Absent" ? "Present" : "Absent",
    }));
  };

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Attendance</Text>
      <FlatList
        data={students}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listPad}
        renderItem={({ item }) => {
          const current = statusMap[item.id] || "Present";
          const isPresent = current === "Present";
          return (
            <TouchableOpacity style={styles.row} onPress={() => toggleStatus(item.id)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name || item.fullName || "Student"}</Text>
                <Text style={styles.sub}>{item.course || "Course"}</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: isPresent ? "#dbeafe" : "#fee2e2" }]}>
                <MaterialCommunityIcons
                  name={isPresent ? "check-circle" : "close-circle"}
                  size={16}
                  color={isPresent ? "#1d4ed8" : "#dc2626"}
                />
                <Text style={[styles.badgeText, { color: isPresent ? "#1d4ed8" : "#dc2626" }]}>
                  {current}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#ffffff", paddingTop: 50 },
  title: { fontSize: 22, fontWeight: "800", color: "#0f172a", paddingHorizontal: 16, marginBottom: 12 },
  listPad: { paddingHorizontal: 14, paddingBottom: 110, gap: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    padding: 12,
    borderRadius: 14,
  },
  name: { fontSize: 14, fontWeight: "700", color: "#0f172a" },
  sub: { fontSize: 12, color: "#64748b", marginTop: 2 },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: "700" },
});