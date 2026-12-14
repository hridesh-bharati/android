// src/dashboard/admin/studentManagement/studentTheme.js
import { StyleSheet, Dimensions } from "react-native";

const { width } = Dimensions.get("window");
export const IS_TABLET = width > 768;

export const BRANCH_MAP = { Main: "DIIT124", East: "DIIT125" };
export const BRANCH_DISPLAY = { DIIT124: "Main Branch", DIIT125: "East Branch" };
export const safe = (val) => (val && val !== "undefined" && val !== "" ? val : "—");

export const GLASS = {
  primary: "#1d4ed8",
  sky: "#0284c7",
  ink: "#0f172a",
  sub: "#475569",
  muted: "#64748b",
  placeholder: "#94a3b8",
  white: "#ffffff",
  danger: "#dc2626",
  amber: "#d97706",
  pageGradient: ["#dbeafe", "#eff6ff", "#f8fafc"],
  profileGradient: ["#93c5fd", "#eff6ff", "#f8fafc"],
  card: "rgba(255, 255, 255, 0.94)",
  cardGlass: "rgba(255, 255, 255, 0.94)",
  tint: "rgba(224, 242, 254, 0.72)",
  pill: "rgba(219, 234, 254, 0.88)",
  tab: "rgba(241, 245, 249, 0.92)",
  dangerSoft: "rgba(254, 226, 226, 0.88)",
};

export const GLASS_COLORS = GLASS;

export const sharedStyles = StyleSheet.create({
  flex1: { flex: 1 },
  transparentScroll: { flex: 1, backgroundColor: "transparent" },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    padding: 20,
  },
  loadingText: {
    color: GLASS.muted,
    marginTop: 8,
    fontSize: 12,
    fontWeight: "600",
  },
  glassCard: {
    backgroundColor: GLASS.card,
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  titleText: {
    fontSize: 15,
    fontWeight: "800",
    color: GLASS.ink,
    marginBottom: 10,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: GLASS.tint,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    color: GLASS.ink,
    paddingVertical: 0,
  },
  branchTabsRow: { flexDirection: "row", gap: 6 },
  branchTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: GLASS.tab,
    alignItems: "center",
  },
  activeBranchTab: { backgroundColor: GLASS.primary },
  branchTabText: { fontSize: 10, fontWeight: "700", color: GLASS.sub },
  activeBranchTabText: { color: GLASS.white, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4 },
  cardWrapper: { width: IS_TABLET ? "50%" : "100%", paddingHorizontal: 4 },
  emptyBox: { padding: 40, alignItems: "center", width: "100%" },
  emptyText: { color: GLASS.muted, fontWeight: "600", fontSize: 12.5 },
  inputField: {
    backgroundColor: GLASS.tint,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 38,
    fontSize: 12.5,
    color: GLASS.ink,
  },
  pillBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
    flex: 1,
  },
  btnPrimary: { backgroundColor: GLASS.primary },
  btnDangerSoft: { backgroundColor: GLASS.dangerSoft },
  btnDanger: { backgroundColor: GLASS.danger },
  textWhite: { color: GLASS.white, fontSize: 11, fontWeight: "800" },
  textDanger: { color: GLASS.danger, fontSize: 11, fontWeight: "800" },
});