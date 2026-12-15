import React, { useMemo } from "react";
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Image } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useAuth } from "../../context/AuthContext";
import Logout from "../../auth/Logout";

const SG = {
  primary: "#1d4ed8",
  sky: "#0284c7",
  ink: "#0f172a",
  muted: "#64748b",
  white: "#ffffff",
  danger: "#dc2626",
  dangerSoft: "rgba(254, 226, 226, 0.88)",
  success: "#059669",
  successSoft: "rgba(209, 250, 229, 0.88)",
  amber: "#d97706",
  amberSoft: "rgba(254, 243, 199, 0.88)",
  pageGradient: ["#dbeafe", "#eff6ff", "#f8fafc"],
  heroGradient: ["#1d4ed8", "#0284c7", "#38bdf8"],
  card: "rgba(255, 255, 255, 0.94)",
  pill: "rgba(219, 234, 254, 0.9)",
  tint: "rgba(224, 242, 254, 0.75)",
};

const safeStr = (val, fallback = "") => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string" || typeof val === "number") return String(val);
  try {
    return JSON.stringify(val);
  } catch {
    return fallback;
  }
};

const SECTIONS = [
  {
    title: "Admissions & Queries",
    rows: [
      {
        id: "new_adm",
        title: "New Admissions",
        subtitle: "Review and approve pending applications",
        icon: "account-plus-outline",
        color: SG.sky,
        bg: SG.pill,
      },
      {
        id: "queries",
        title: "Student Queries",
        subtitle: "View and reply to student messages",
        icon: "message-text-outline",
        color: SG.primary,
        bg: SG.pill,
      },
      {
        id: "exams",
        title: "Examinations",
        subtitle: "Manage exams, schedules and results",
        icon: "file-document-edit-outline",
        color: SG.danger,
        bg: SG.dangerSoft,
      },
      {
        id: "tests",
        title: "Practice Tests",
        subtitle: "Create and monitor mock practice tests",
        icon: "format-list-checks",
        color: SG.success,
        bg: SG.successSoft,
      },
    ],
  },
  {
    title: "Content & Offers",
    rows: [
      {
        id: "team_section",
        title: "Team Section",
        subtitle: "View and manage institute team members",
        icon: "account-group-outline",
        color: SG.primary,
        bg: SG.pill,
      },
      {
        id: "gallery",
        title: "Gallery",
        subtitle: "Manage institute photos and events",
        icon: "image-multiple-outline",
        color: SG.sky,
        bg: SG.pill,
      },
      {
        id: "notes_upload",
        title: "Upload Notes",
        subtitle: "Publish study materials and PDFs",
        icon: "file-pdf-box",
        color: SG.danger,
        bg: SG.dangerSoft,
      },
      {
        id: "create_offers",
        title: "Create Offers",
        subtitle: "Launch new fee discounts or promotions",
        icon: "tag-plus-outline",
        color: SG.success,
        bg: SG.successSoft,
      },
      {
        id: "delete_offers",
        title: "Delete Offers",
        subtitle: "Remove expired or inactive offers",
        icon: "tag-remove-outline",
        color: SG.amber,
        bg: SG.amberSoft,
      },
    ],
  },
  {
    title: "System & Account",
    rows: [
      {
        id: "admin_profile",
        title: "Admin Account",
        subtitle: "Update profile details and credentials",
        icon: "account-cog-outline",
        color: SG.sky,
        bg: SG.pill,
      },
    ],
  },
];

export default function AdminSettings({ onNavigate }) {
  const navigation = useNavigation();
  const { user, userProfile } = useAuth();

  const handleRowPress = (routeId) => {
    if (routeId === "team_section") {
      navigation.navigate("TeamScreen");
      return;
    }
    onNavigate?.(routeId);
  };

  const adminInfo = useMemo(() => {
    const p = userProfile || {};
    const name = safeStr(p.name || user?.displayName, "Admin").trim() || "Admin";
    const email = safeStr(p.email || user?.email, "Drishtee Institute of IT").trim() || "Drishtee Institute of IT";
    const rawAvatar = p.photoURL || p.photoUrl || user?.photoURL || user?.photoUrl;
    const avatar =
      typeof rawAvatar === "string" && rawAvatar.trim()
        ? rawAvatar.trim()
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1d4ed8&color=ffffff&size=120`;
    return { name, email, avatar };
  }, [user, userProfile]);

  return (
    <LinearGradient colors={SG.pageGradient} style={styles.flex1}>
      <ScrollView
        style={styles.transparent}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={SG.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <Text style={styles.heroKicker}>ADMIN CONSOLE</Text>
          <Text style={styles.screenTitle}>Settings</Text>
          <TouchableOpacity
            style={styles.quickPill}
            activeOpacity={0.85}
            onPress={() => handleRowPress("exam_dashboard")}
          >
            <MaterialCommunityIcons name="view-dashboard-outline" size={14} color={SG.primary} />
            <Text style={styles.quickPillText}>Open Exam Dashboard</Text>
          </TouchableOpacity>
        </LinearGradient>

        <TouchableOpacity
          style={[styles.glassCard, styles.accountCard]}
          activeOpacity={0.8}
          onPress={() => handleRowPress("admin_profile")}
        >
          <Image source={{ uri: adminInfo.avatar }} style={styles.accountAvatar} />
          <View style={styles.flex1}>
            <Text style={styles.accountName} numberOfLines={1}>
              {adminInfo.name}
            </Text>
            <Text style={styles.accountSub} numberOfLines={1}>
              {adminInfo.email}
            </Text>
          </View>
          <View style={styles.chevronCircle}>
            <MaterialCommunityIcons name="chevron-right" size={20} color={SG.primary} />
          </View>
        </TouchableOpacity>

        {SECTIONS.map((section) => (
          <View key={section.title} style={styles.groupBlock}>
            <Text style={styles.groupTitle}>{section.title}</Text>
            <View style={[styles.glassCard, styles.groupCard]}>
              {section.rows.map((row) => (
                <TouchableOpacity
                  key={row.id}
                  style={styles.settingRow}
                  activeOpacity={0.75}
                  onPress={() => handleRowPress(row.id)}
                >
                  <View style={[styles.rowIconWrap, { backgroundColor: row.bg }]}>
                    <MaterialCommunityIcons name={row.icon} size={20} color={row.color} />
                  </View>
                  <View style={styles.flex1}>
                    <Text style={styles.rowTitle}>{row.title}</Text>
                    <Text style={styles.rowSubtitle} numberOfLines={1}>
                      {row.subtitle}
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={SG.muted} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <View style={styles.logoutWrap}>
          <Logout />
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  transparent: { flex: 1, backgroundColor: "transparent" },
  scrollContent: { paddingTop: 60, paddingBottom: 110, paddingHorizontal: 14 },
  heroCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 4,
  },
  heroKicker: { fontSize: 10, fontWeight: "800", color: "rgba(255,255,255,0.85)", letterSpacing: 1 },
  screenTitle: { fontSize: 22, fontWeight: "900", color: SG.white, marginTop: 2 },
  quickPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: SG.white,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 10,
  },
  quickPillText: { fontSize: 11, fontWeight: "900", color: SG.primary },
  glassCard: {
    backgroundColor: SG.card,
    borderRadius: 20,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  accountCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
    marginBottom: 18,
  },
  accountAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: SG.pill },
  accountName: { fontSize: 15.5, fontWeight: "900", color: SG.ink },
  accountSub: { fontSize: 12, fontWeight: "600", color: SG.muted, marginTop: 2 },
  chevronCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: SG.tint,
    justifyContent: "center",
    alignItems: "center",
  },
  groupBlock: { marginBottom: 18 },
  groupTitle: {
    fontSize: 11.5,
    fontWeight: "800",
    color: SG.muted,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginLeft: 6,
    marginBottom: 8,
  },
  groupCard: { paddingVertical: 6, paddingHorizontal: 6, gap: 2 },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 14,
    gap: 12,
  },
  rowIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  rowTitle: { fontSize: 14, fontWeight: "800", color: SG.ink },
  rowSubtitle: { fontSize: 11, fontWeight: "600", color: SG.muted, marginTop: 2 },
  logoutWrap: { marginTop: 4, paddingHorizontal: 2 },
});