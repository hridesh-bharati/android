// src/dashboard/student/practice/practiceTheme.js
import { StyleSheet } from "react-native";

export const PG = {
  primary: "#1d4ed8",
  sky: "#0284c7",
  ink: "#0f172a",
  sub: "#475569",
  muted: "#64748b",
  placeholder: "#94a3b8",
  white: "#ffffff",
  success: "#059669",
  successSoft: "rgba(209, 250, 229, 0.88)",
  danger: "#dc2626",
  dangerSoft: "rgba(254, 226, 226, 0.88)",
  amber: "#d97706",
  amberSoft: "rgba(254, 243, 199, 0.88)",
  pageGradient: ["#dbeafe", "#eff6ff", "#f8fafc"],
  heroGradient: ["#1d4ed8", "#0284c7", "#38bdf8"],
  card: "rgba(255, 255, 255, 0.94)",
  tint: "rgba(224, 242, 254, 0.72)",
  pill: "rgba(219, 234, 254, 0.88)",
  tab: "rgba(241, 245, 249, 0.92)",
};

export const practiceStyles = StyleSheet.create({
  flex1: { flex: 1 },
  transparentScroll: { flex: 1, backgroundColor: "transparent" },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    padding: 24,
    gap: 8,
  },
  centerText: { fontSize: 12.5, fontWeight: "700", color: PG.muted, textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  glassCard: {
    backgroundColor: PG.card,
    borderRadius: 20,
    padding: 15,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: PG.pill,
    justifyContent: "center",
    alignItems: "center",
  },
});