// src/dashboard/admin/studentManagement/fees/FeeSummaryCard.js
import React from "react";
import { StyleSheet, Text, View, Image } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { FEE_GLASS } from "./FeeServices";

export default function FeeSummaryCard({ student, summary, payments = [] }) {
  const coursePaymentsTotal = payments
    .filter((p) => p.note === "Monthly Fee" || p.note === "Admission Fee")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const otherPaymentsTotal = payments
    .filter((p) => p.note !== "Monthly Fee" && p.note !== "Admission Fee")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const actualCourseDue = (summary?.netFee || 0) - coursePaymentsTotal;
  const displayCourse =
    String(student?.course || "").toUpperCase() === "ADCA+" ? "ADCAIT" : student?.course || "Course";

  return (
    <View style={styles.card}>
      <LinearGradient
        colors={[FEE_GLASS.primary, FEE_GLASS.sky, "#38bdf8"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topAccent}
      />

      <View style={styles.cardBody}>
        <View style={styles.cardHeader}>
          <Image
            source={{
              uri:
                student?.photoUrl ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(
                  student?.name || "User"
                )}&background=dbeafe&color=1d4ed8`,
            }}
            style={styles.avatar}
          />
          <View style={styles.headerInfo}>
            <Text style={styles.name} numberOfLines={1}>
              {student?.name || "Loading..."}
            </Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{displayCourse}</Text>
            </View>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.metaText}>
            <MaterialIcons name="person-outline" size={12} color={FEE_GLASS.sky} /> Reg:{" "}
            {student?.regNo || "N/A"}
          </Text>
          <Text style={styles.metaText}>
            <MaterialIcons name="event" size={12} color={FEE_GLASS.sky} /> Adm:{" "}
            {student?.admissionDate || "N/A"}
          </Text>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>COURSE PAID</Text>
            <Text style={[styles.statVal, { color: FEE_GLASS.success }]}>
              ₹{coursePaymentsTotal}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>OTHER PAID</Text>
            <Text style={[styles.statVal, { color: FEE_GLASS.sky }]}>₹{otherPaymentsTotal}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>COURSE DUE</Text>
            <Text
              style={[
                styles.statVal,
                { color: actualCourseDue > 0 ? FEE_GLASS.amber : FEE_GLASS.success },
              ]}
            >
              ₹{actualCourseDue > 0 ? actualCourseDue : 0}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: FEE_GLASS.card,
    borderRadius: 20,
    marginBottom: 14,
    overflow: "hidden",
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  topAccent: { height: 4, width: "100%" },
  cardBody: { padding: 16 },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: FEE_GLASS.pill,
    marginRight: 12,
  },
  headerInfo: { flex: 1 },
  name: { fontSize: 16, fontWeight: "800", color: FEE_GLASS.ink, marginBottom: 4 },
  badge: {
    backgroundColor: FEE_GLASS.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  badgeText: { fontSize: 9.5, fontWeight: "800", color: FEE_GLASS.primary },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: FEE_GLASS.tint,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
  },
  metaText: { fontSize: 10.5, fontWeight: "700", color: FEE_GLASS.sub },
  statsGrid: { flexDirection: "row", gap: 8 },
  statBox: {
    flex: 1,
    backgroundColor: FEE_GLASS.tint,
    borderRadius: 14,
    padding: 10,
    alignItems: "center",
  },
  statLabel: { fontSize: 8.5, fontWeight: "800", color: FEE_GLASS.muted, marginBottom: 4 },
  statVal: { fontSize: 13.5, fontWeight: "800" },
});