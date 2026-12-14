// src/dashboard/admin/Analytics.js
import React, { useState, useEffect, useMemo } from "react";
import { StyleSheet, Text, View, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../../services/firebase";

export default function Analytics() {
  const [admissions, setAdmissions] = useState([]);
  const [queries, setQueries] = useState([]);

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "admissions"), (s) =>
      setAdmissions(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    const u2 = onSnapshot(collection(db, "studentQueries"), (s) =>
      setQueries(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    return () => {
      u1();
      u2();
    };
  }, []);

  const stats = useMemo(() => {
    const byBranch = {};
    admissions.forEach((a) => {
      const b = (a.branch || "Main").trim();
      byBranch[b] = (byBranch[b] || 0) + 1;
    });
    return {
      total: admissions.length,
      openQueries: queries.filter((q) => q.status !== "reviewed").length,
      branches: Object.entries(byBranch),
    };
  }, [admissions, queries]);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pad}>
      <Text style={styles.title}>Analytics</Text>
      <View style={styles.topRow}>
        <LinearGradient colors={["#2563eb", "#0284c7"]} style={styles.card}>
          <Text style={styles.num}>{stats.total}</Text>
          <Text style={styles.lbl}>Total Admissions</Text>
        </LinearGradient>
        <LinearGradient colors={["#0284c7", "#0ea5e9"]} style={styles.card}>
          <Text style={styles.num}>{stats.openQueries}</Text>
          <Text style={styles.lbl}>Open Queries</Text>
        </LinearGradient>
      </View>

      <View style={styles.box}>
        <Text style={styles.secTitle}>Branch Distribution</Text>
        {stats.branches.map(([branch, cnt]) => (
          <View key={branch} style={styles.barItem}>
            <Text style={styles.bName}>{branch}</Text>
            <Text style={styles.bVal}>{cnt}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#ffffff" },
  pad: { paddingTop: 50, paddingHorizontal: 14, paddingBottom: 110 },
  title: { fontSize: 22, fontWeight: "800", color: "#0f172a", marginBottom: 14, paddingHorizontal: 2 },
  topRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  card: { flex: 1, borderRadius: 16, padding: 16 },
  num: { fontSize: 24, fontWeight: "800", color: "#ffffff" },
  lbl: { fontSize: 12, fontWeight: "700", color: "#ffffff", marginTop: 6 },
  box: { backgroundColor: "#f8fafc", borderRadius: 16, padding: 14, gap: 10 },
  secTitle: { fontSize: 15, fontWeight: "800", color: "#0f172a" },
  barItem: { flexDirection: "row", justifyContent: "space-between", backgroundColor: "#ffffff", padding: 12, borderRadius: 12 },
  bName: { fontSize: 13, fontWeight: "700", color: "#1e293b" },
  bVal: { fontSize: 13, fontWeight: "800", color: "#1d4ed8" },
});