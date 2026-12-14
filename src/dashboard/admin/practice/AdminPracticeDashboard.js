// src/dashboard/admin/practice/AdminPracticeDashboard.js
import React from "react";
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { APG, apStyles as ps } from "./adminPracticeTheme";

const CARDS = [
  {
    title: "Upload Test & Assign",
    subtitle: "Create papers & manage student access",
    screen: "AdminPracticeUpload",
    icon: "cloud-upload",
    bg: APG.pill,
    color: APG.primary,
  },
  {
    title: "Live Monitoring",
    subtitle: "Track & manage active test sessions",
    screen: "AdminPracticeLive",
    icon: "sensors",
    bg: APG.dangerSoft,
    color: APG.danger,
  },
  {
    title: "Test Results",
    subtitle: "Review scores, accuracy & records",
    screen: "AdminPracticeResults",
    icon: "bar-chart",
    bg: APG.successSoft,
    color: APG.success,
  },
];

export default function AdminPracticeDashboard({ navigation }) {
  return (
    <ScrollView
      style={ps.transparentScroll}
      contentContainerStyle={ps.pageScroll}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={APG.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={ps.heroBanner}
      >
        <Text style={styles.heroKicker}>DRISHTEE PRACTICE ENGINE</Text>
        <Text style={styles.heroTitle}>Practice Management</Text>
        <Text style={styles.heroSub}>Papers, live sessions & student analytics</Text>
      </LinearGradient>

      <View style={styles.grid}>
        {CARDS.map((card) => (
          <TouchableOpacity
            key={card.screen}
            style={[ps.glassCard, styles.card]}
            onPress={() => navigation.navigate(card.screen)}
            activeOpacity={0.8}
          >
            <View style={[ps.iconBadge, { backgroundColor: card.bg }]}>
              <MaterialIcons name={card.icon} size={24} color={card.color} />
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.cardTitle}>{card.title}</Text>
              <Text style={styles.cardSub}>{card.subtitle}</Text>
            </View>
            <View style={styles.chevronPill}>
              <MaterialIcons name="chevron-right" size={20} color={APG.primary} />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  heroKicker: { fontSize: 10, fontWeight: "800", color: "rgba(255,255,255,0.82)", letterSpacing: 1 },
  heroTitle: { fontSize: 19, fontWeight: "900", color: APG.white, marginTop: 3 },
  heroSub: { fontSize: 11.5, color: "rgba(255,255,255,0.85)", fontWeight: "600", marginTop: 3 },
  grid: { gap: 12 },
  card: { flexDirection: "row", alignItems: "center" },
  textContainer: { flex: 1, marginHorizontal: 12 },
  cardTitle: { fontSize: 14, fontWeight: "900", color: APG.ink },
  cardSub: { fontSize: 11, color: APG.muted, fontWeight: "700", marginTop: 2 },
  chevronPill: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: APG.tint,
    justifyContent: "center",
    alignItems: "center",
  },
});