// src/dashboard/admin/examManagement/context/examTheme.js
import { StyleSheet } from "react-native";

export const EG = {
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
  tint: "rgba(224, 242, 254, 0.75)",
  pill: "rgba(219, 234, 254, 0.9)",
};

export const normalizeExamCourse = (course) => {
  const key = String(course || "").toUpperCase().trim();
  return key === "ADCA+" ? "ADCAIT" : key;
};

export const toSafeText = (val, fallback = "") => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string" || typeof val === "number") return String(val);
  if (typeof val === "object") {
    if (typeof val.code === "string") return val.code;
    if (typeof val.question === "string") return val.question;
    if (typeof val.text === "string") return val.text;
    try {
      return JSON.stringify(val);
    } catch {
      return fallback;
    }
  }
  return String(val);
};

export const es = StyleSheet.create({
  flex1: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 14, paddingTop: 55, paddingBottom: 105 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  row: { flexDirection: "row", alignItems: "center" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  card: {
    backgroundColor: EG.card,
    borderRadius: 18,
    padding: 14,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  hero: {
    borderRadius: 18,
    padding: 15,
    marginBottom: 14,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.15,
    shadowRadius: 14,
    elevation: 4,
  },
  input: {
    backgroundColor: EG.tint,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 12.5,
    fontWeight: "700",
    color: EG.ink,
  },
  btn: {
    backgroundColor: EG.primary,
    height: 44,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
  },
  btnText: { color: EG.white, fontSize: 12, fontWeight: "800" },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: EG.pill },
  title: { fontSize: 13.5, fontWeight: "900", color: EG.ink },
  sub: { fontSize: 11, fontWeight: "700", color: EG.muted },
  empty: { textAlign: "center", color: EG.muted, marginTop: 32, fontSize: 12, fontWeight: "700" },
});