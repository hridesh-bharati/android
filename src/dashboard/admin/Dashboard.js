// src/dashboard/admin/Dashboard.js
import React, { useState, useEffect, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { collection, doc, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "../../services/firebase";
import { useAuth } from "../../context/AuthContext";

const toDateObj = (val) => {
  if (!val) return null;
  const d = val?.toDate ? val.toDate() : new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
};

const formatShortDate = (val) => {
  const d = toDateObj(val);
  if (!d) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
};

const Pie3DRatioChart = ({ admittedPct, pendingPct, totalCount, branches }) => {
  const safeAdmitted = Math.max(0, Math.min(100, admittedPct));
  const safePending = Math.max(0, Math.min(100, pendingPct));
  const topBranch = branches[0];
  const topBranchPct =
    totalCount > 0 && topBranch ? Math.round((topBranch[1] / totalCount) * 100) : 0;

  return (
    <View style={styles.pieCardBody}>
      <View style={styles.pie3DWrap}>
        {/* 3D extruded base layers */}
        <View style={[styles.pieBaseLayer, { backgroundColor: "#1e40af" }]} />
        <View style={[styles.pieBaseLayer, { top: 5, backgroundColor: "#0369a1" }]} />

        {/* Top 3D pie disc */}
        <LinearGradient
          colors={["#2563eb", "#0284c7", "#38bdf8"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.pieTopDisc}
        >
          <View style={styles.pieSplitAccent} />
          <View style={styles.pieCenterBadge}>
            <Text style={styles.pieCenterPct}>{safeAdmitted}%</Text>
            <Text style={styles.pieCenterSub}>Admitted</Text>
          </View>
        </LinearGradient>
      </View>

      {/* Ratios */}
      <View style={styles.ratioStack}>
        <View style={styles.ratioPill}>
          <View style={styles.ratioLeft}>
            <View style={[styles.ratioDot, { backgroundColor: "#1d4ed8" }]} />
            <Text style={styles.ratioLabel} numberOfLines={1}>
              Admitted Ratio
            </Text>
          </View>
          <Text style={styles.ratioNum}>{safeAdmitted}%</Text>
        </View>

        <View style={styles.ratioPill}>
          <View style={styles.ratioLeft}>
            <View style={[styles.ratioDot, { backgroundColor: "#0284c7" }]} />
            <Text style={styles.ratioLabel} numberOfLines={1}>
              Pending Ratio
            </Text>
          </View>
          <Text style={styles.ratioNum}>{safePending}%</Text>
        </View>

        <View style={styles.ratioPill}>
          <View style={styles.ratioLeft}>
            <View style={[styles.ratioDot, { backgroundColor: "#38bdf8" }]} />
            <Text style={styles.ratioLabel} numberOfLines={1}>
              {topBranch ? `${topBranch[0]} Share` : "Branch Share"}
            </Text>
          </View>
          <Text style={styles.ratioNum}>{topBranchPct}%</Text>
        </View>
      </View>
    </View>
  );
};

export default function AdminDashboardMain({ onNavigate }) {
  const { width } = useWindowDimensions();
  const isWide = width >= 820;
  const { user, userProfile } = useAuth();

  const [adminDoc, setAdminDoc] = useState(null);
  const [admissions, setAdmissions] = useState([]);
  const [queries, setQueries] = useState([]);
  const [galleryCount, setGalleryCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubUser = () => {};
    if (user?.uid) {
      unsubUser = onSnapshot(
        doc(db, "users", user.uid),
        (snap) => {
          if (snap.exists()) setAdminDoc(snap.data());
        },
        () => {}
      );
    }

    const qAdmissions = query(collection(db, "admissions"), orderBy("createdAt", "desc"));
    const unsubAdmissions = onSnapshot(
      qAdmissions,
      (snap) => {
        setAdmissions(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );

    const unsubQueries = onSnapshot(
      query(collection(db, "studentQueries")),
      (snap) => setQueries(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {}
    );

    const unsubGallery = onSnapshot(
      collection(db, "gallery"),
      (snap) => setGalleryCount(snap.size),
      () => setGalleryCount(0)
    );

    return () => {
      unsubUser();
      unsubAdmissions();
      unsubQueries();
      unsubGallery();
    };
  }, [user?.uid]);

  const adminInfo = useMemo(() => {
    const p = adminDoc || userProfile || {};
    const name = p.name || user?.displayName || "Admin";
    const avatar =
      p.photoURL ||
      p.photoUrl ||
      user?.photoURL ||
      user?.photoUrl ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0284c7&color=ffffff&size=96`;
    return { name, avatar };
  }, [adminDoc, userProfile, user]);

  const summary = useMemo(() => {
    const todayStr = new Date().toISOString().split("T")[0];
    let newToday = 0;
    let admittedCount = 0;
    let pendingCount = 0;
    const branchMap = {};

    admissions.forEach((item) => {
      const dt = toDateObj(item.createdAt || item.admissionDate);
      if (dt && dt.toISOString().split("T")[0] === todayStr) {
        newToday += 1;
      }

      const st = String(item.status || "admitted").toLowerCase();
      if (st === "pending" || st === "processing") {
        pendingCount += 1;
      } else {
        admittedCount += 1;
      }

      const branchName = (item.branch || "Main").trim();
      branchMap[branchName] = (branchMap[branchName] || 0) + 1;
    });

    const pendingEnquiries = queries.filter((q) => q.status !== "reviewed");
    const branches = Object.entries(branchMap).sort((a, b) => b[1] - a[1]);
    const totalStudents = admissions.length;
    const statusTotal = Math.max(1, admittedCount + pendingCount);

    return {
      totalStudents,
      newToday,
      enquiriesCount: pendingEnquiries.length,
      galleryTotal: galleryCount,
      admittedCount,
      pendingCount,
      admittedPct: totalStudents > 0 ? Math.round((admittedCount / statusTotal) * 100) : 0,
      pendingPct: totalStudents > 0 ? Math.round((pendingCount / statusTotal) * 100) : 0,
      branches,
      recentAdmissions: admissions.slice(0, 5),
      latestEnquiries: queries.slice(0, 4),
    };
  }, [admissions, queries, galleryCount]);

  const kpiCards = [
    {
      key: "students",
      value: summary.totalStudents.toLocaleString("en-IN"),
      label: "Total Students",
      icon: "account-group",
      colors: ["#4f46e5", "#7c3aed"],
      onPress: () => onNavigate?.("admitted"),
    },
    {
      key: "today",
      value: String(summary.newToday),
      label: "New Today",
      icon: "lightning-bolt",
      colors: ["#059669", "#0284c7"],
      onPress: () => onNavigate?.("attendance"),
    },
    {
      key: "enquiries",
      value: String(summary.enquiriesCount),
      label: "Enquiries",
      icon: "message-text",
      colors: ["#ea580c", "#f59e0b"],
      onPress: () => onNavigate?.("queries"),
    },
    {
      key: "analytics",
      value: String(summary.galleryTotal),
      label: "Analytics",
      icon: "chart-bar",
      colors: ["#db2777", "#9333ea"],
      onPress: () => onNavigate?.("analytics"),
    },
  ];

  const handleOpenStudent = (student) => {
    if (!onNavigate || !student) return;
    onNavigate("StudentProfile", {
      email: student.email || "",
      studentId: student.id || "",
      student,
    });
  };

  const maxBranchVal = Math.max(1, ...summary.branches.map(([, cnt]) => cnt));

  return (
    <LinearGradient
      colors={["#ffffff", "#f8fafc", "#ffffff"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.pageWrap}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={["#93c5fd", "#bfdbfe", "#eff6ff", "#ffffff"]}
          locations={[0, 0.45, 0.78, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.glassHeader}
        >
          <View style={styles.orbTopLeft} />
          <View style={styles.orbTopRight} />

          <View style={styles.headerTopRow}>
            <View style={styles.titleRow}>
              <MaterialCommunityIcons name="speedometer" size={24} color="#1d4ed8" />
              <Text style={styles.headerTitle} numberOfLines={1}>
                Admin Console
              </Text>
            </View>

            <View style={styles.headerRightGroup}>
              <TouchableOpacity
                style={styles.headerIconBtn}
                activeOpacity={0.8}
                onPress={() => onNavigate?.("queries")}
              >
                <MaterialCommunityIcons name="bell-outline" size={22} color="#0f172a" />
                {summary.enquiriesCount > 0 && <View style={styles.bellDot} />}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.picOnlyBtn}
                activeOpacity={0.8}
                onPress={() => onNavigate?.("settings")}
              >
                <Image source={{ uri: adminInfo.avatar }} style={styles.cleanAvatar} />
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>

        <View style={[styles.kpiGrid, isWide ? styles.kpiRowWide : styles.kpiRowMobile]}>
          {kpiCards.map((card) => (
            <TouchableOpacity
              key={card.key}
              style={[styles.kpiCardWrap, !isWide && styles.kpiHalf]}
              activeOpacity={0.82}
              onPress={card.onPress}
            >
              <LinearGradient
                colors={card.colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.kpiBox}
              >
                <View style={styles.kpiTopRow}>
                  <View style={styles.kpiIconCircle}>
                    <MaterialCommunityIcons name={card.icon} size={20} color="#ffffff" />
                  </View>
                  <Text style={styles.kpiValue} numberOfLines={1}>
                    {card.value}
                  </Text>
                </View>
                <Text style={styles.kpiLabel} numberOfLines={1}>
                  {card.label}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </View>

        {/* Left: 3D Pie Chart | Right: Branch & Admission Overview */}
        <View style={styles.overviewSplitRow}>
          <View style={[styles.cardPanel, styles.piePanel]}>
            <LinearGradient
              colors={["#1d4ed8", "#0284c7"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.panelBanner}
            >
              <MaterialCommunityIcons name="chart-pie" size={16} color="#ffffff" />
              <Text style={styles.panelBannerText} numberOfLines={1}>
                3D Ratio Pie
              </Text>
            </LinearGradient>

            {loading ? (
              <View style={styles.loaderBox}>
                <ActivityIndicator size="small" color="#2563eb" />
              </View>
            ) : (
              <Pie3DRatioChart
                admittedPct={summary.admittedPct}
                pendingPct={summary.pendingPct}
                totalCount={summary.totalStudents}
                branches={summary.branches}
              />
            )}
          </View>

          <View style={[styles.cardPanel, styles.overviewPanel]}>
            <LinearGradient
              colors={["#1d4ed8", "#0284c7"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.panelBanner}
            >
              <MaterialCommunityIcons name="office-building-marker" size={16} color="#ffffff" />
              <Text style={styles.panelBannerText} numberOfLines={1}>
                Branch & Adm. Overview
              </Text>
            </LinearGradient>

            <View style={styles.statusSummaryRow}>
              <View style={[styles.miniStatBox, { backgroundColor: "#eff6ff" }]}>
                <Text style={[styles.miniStatNum, { color: "#1d4ed8" }]}>
                  {summary.admittedCount}
                </Text>
                <Text style={styles.miniStatLabel} numberOfLines={1}>
                  Active / Admitted
                </Text>
              </View>
              <View style={[styles.miniStatBox, { backgroundColor: "#f0f9ff" }]}>
                <Text style={[styles.miniStatNum, { color: "#0284c7" }]}>
                  {summary.pendingCount}
                </Text>
                <Text style={styles.miniStatLabel} numberOfLines={1}>
                  Pending Review
                </Text>
              </View>
            </View>

            {loading ? (
              <View style={styles.loaderBox}>
                <ActivityIndicator size="small" color="#2563eb" />
              </View>
            ) : summary.branches.length > 0 ? (
              <View style={styles.branchListWrap}>
                {summary.branches.map(([branch, count]) => {
                  const pct = Math.max(12, Math.round((count / maxBranchVal) * 100));
                  return (
                    <View key={branch} style={styles.branchRow}>
                      <View style={styles.branchTextRow}>
                        <Text style={styles.branchName} numberOfLines={1}>
                          {branch}
                        </Text>
                        <Text style={styles.branchCount}>{count}</Text>
                      </View>
                      <View style={styles.progressTrack}>
                        <LinearGradient
                          colors={["#2563eb", "#0ea5e9"]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={[styles.progressFill, { width: `${pct}%` }]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.mutedText}>No branch records found.</Text>
            )}
          </View>
        </View>

        <View style={[styles.bottomGrid, isWide && styles.rowWide]}>
          <View style={[styles.cardPanel, styles.bottomCard, isWide && { flex: 1.25 }]}>
            <View style={styles.sectionHead}>
              <View style={styles.sectionHeadLeft}>
                <LinearGradient colors={["#2563eb", "#0284c7"]} style={styles.headIcon}>
                  <MaterialCommunityIcons name="account-group" size={15} color="#ffffff" />
                </LinearGradient>
                <Text style={styles.sectionTitle}>Recent Admissions</Text>
              </View>
              <TouchableOpacity
                style={styles.viewAllBtn}
                activeOpacity={0.75}
                onPress={() => onNavigate?.("admitted")}
              >
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>

            {summary.recentAdmissions.length > 0 ? (
              summary.recentAdmissions.map((stu, idx) => {
                const name = stu.name || stu.fullName || "Student";
                const course = stu.course || "Course";
                const dateText = formatShortDate(stu.createdAt || stu.admissionDate);
                const isPending = String(stu.status || "").toLowerCase() === "pending";
                const avatar =
                  stu.photoUrl ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=dbeafe&color=1e3a8a&size=80`;

                return (
                  <TouchableOpacity
                    key={stu.id || idx}
                    style={[
                      styles.admissionRow,
                      { backgroundColor: isPending ? "#f0f9ff" : "#eff6ff" },
                    ]}
                    activeOpacity={0.8}
                    onPress={() => handleOpenStudent(stu)}
                  >
                    <Image source={{ uri: avatar }} style={styles.studentAvatar} />
                    <View style={styles.studentInfo}>
                      <Text style={styles.studentName} numberOfLines={1}>
                        {name}
                      </Text>
                      <Text style={styles.studentCourse} numberOfLines={1}>
                        {course}
                      </Text>
                    </View>
                    <View style={styles.studentMeta}>
                      <Text style={styles.studentDate}>{dateText}</Text>
                      <View
                        style={[
                          styles.statusTag,
                          { backgroundColor: isPending ? "#e0f2fe" : "#dbeafe" },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusTagText,
                            { color: isPending ? "#0369a1" : "#1d4ed8" },
                          ]}
                        >
                          {(stu.status || "ADMITTED").toUpperCase()}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            ) : (
              <Text style={styles.mutedText}>No recent admissions found.</Text>
            )}
          </View>

          <View style={[styles.cardPanel, styles.bottomCard, isWide && { flex: 1 }]}>
            <View style={styles.sectionHead}>
              <View style={styles.sectionHeadLeft}>
                <LinearGradient colors={["#0284c7", "#2563eb"]} style={styles.headIcon}>
                  <MaterialCommunityIcons name="message-text" size={15} color="#ffffff" />
                </LinearGradient>
                <Text style={styles.sectionTitle}>Latest Enquiries</Text>
              </View>
              <TouchableOpacity
                style={styles.viewAllBtn}
                activeOpacity={0.75}
                onPress={() => onNavigate?.("queries")}
              >
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>

            {summary.latestEnquiries.length > 0 ? (
              summary.latestEnquiries.map((qItem, idx) => (
                <TouchableOpacity
                  key={qItem.id || idx}
                  style={styles.enquiryRow}
                  activeOpacity={0.8}
                  onPress={() => onNavigate?.("queries")}
                >
                  <View style={styles.enquiryDot} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.enquiryName} numberOfLines={1}>
                      {qItem.studentName || qItem.name || "Enquiry"}
                    </Text>
                    <Text style={styles.enquiryText} numberOfLines={1}>
                      {qItem.message || qItem.query || "New inquiry"}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            ) : (
              <Text style={styles.mutedText}>No recent enquiries.</Text>
            )}
          </View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  pageWrap: { flex: 1 },
  scroll: { flex: 1, backgroundColor: "transparent" },
  scrollContent: { paddingBottom: 105 },
  glassHeader: {
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 56,
    overflow: "hidden",
    position: "relative",
  },
  orbTopLeft: {
    position: "absolute",
    top: -30,
    left: -20,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(255, 255, 255, 0.45)",
  },
  orbTopRight: {
    position: "absolute",
    top: 10,
    right: -30,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: "rgba(125, 211, 252, 0.35)",
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  headerTitle: { fontSize: 22, fontWeight: "800", color: "#0f172a" },
  headerRightGroup: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerIconBtn: {
    width: 38,
    height: 38,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  bellDot: {
    position: "absolute",
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ef4444",
  },
  picOnlyBtn: {
    justifyContent: "center",
    alignItems: "center",
  },
  cleanAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  kpiGrid: { paddingHorizontal: 12, marginTop: -24, gap: 10 },
  kpiRowWide: { flexDirection: "row" },
  kpiRowMobile: { flexDirection: "row", flexWrap: "wrap" },
  kpiCardWrap: { flex: 1 },
  kpiHalf: { flex: 0, width: "48.5%" },
  kpiBox: {
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 14,
  },
  kpiTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  kpiIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.22)",
    justifyContent: "center",
    alignItems: "center",
  },
  kpiValue: { fontSize: 22, fontWeight: "800", color: "#ffffff" },
  kpiLabel: { fontSize: 12, fontWeight: "700", color: "#ffffff", marginTop: 10 },

  overviewSplitRow: {
    flexDirection: "row",
    alignItems: "stretch",
    paddingHorizontal: 12,
    marginTop: 14,
    gap: 10,
  },
  piePanel: {
    flex: 0.92,
    marginHorizontal: 0,
    marginTop: 0,
    justifyContent: "space-between",
  },
  overviewPanel: {
    flex: 1.15,
    marginHorizontal: 0,
    marginTop: 0,
    justifyContent: "space-between",
  },
  pieCardBody: {
    alignItems: "center",
    flex: 1,
    justifyContent: "space-between",
  },
  pie3DWrap: {
    width: 104,
    height: 92,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 4,
    transform: [{ scaleY: 0.84 }],
  },
  pieBaseLayer: {
    position: "absolute",
    width: 96,
    height: 96,
    borderRadius: 48,
    top: 9,
  },
  pieTopDisc: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  pieSplitAccent: {
    position: "absolute",
    right: -12,
    top: -12,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
  },
  pieCenterBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  pieCenterPct: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1d4ed8",
  },
  pieCenterSub: {
    fontSize: 8.5,
    fontWeight: "700",
    color: "#64748b",
  },
  ratioStack: {
    width: "100%",
    gap: 6,
    marginTop: 6,
  },
  ratioPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f0f9ff",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  ratioLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flex: 1,
  },
  ratioDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  ratioLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#1e293b",
    flex: 1,
  },
  ratioNum: {
    fontSize: 10,
    fontWeight: "800",
    color: "#1d4ed8",
  },

  cardPanel: {
    backgroundColor: "#ffffff",
    marginHorizontal: 12,
    marginTop: 14,
    borderRadius: 16,
    padding: 12,
  },
  bottomCard: {
    marginHorizontal: 0,
    marginTop: 0,
  },
  panelBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  panelBannerText: { fontSize: 12, fontWeight: "700", color: "#ffffff", flex: 1 },
  statusSummaryRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  miniStatBox: { flex: 1, borderRadius: 12, padding: 9 },
  miniStatNum: { fontSize: 17, fontWeight: "800" },
  miniStatLabel: { fontSize: 10, fontWeight: "600", color: "#475569", marginTop: 2 },
  branchListWrap: { gap: 10 },
  branchRow: { gap: 5 },
  branchTextRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  branchName: { fontSize: 12, fontWeight: "700", color: "#1e293b", flex: 1 },
  branchCount: { fontSize: 12, fontWeight: "800", color: "#1d4ed8" },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: "#e2e8f0",
    overflow: "hidden",
  },
  progressFill: { height: 8, borderRadius: 999 },
  loaderBox: { paddingVertical: 20, alignItems: "center" },
  bottomGrid: { paddingHorizontal: 12, marginTop: 14, gap: 12 },
  rowWide: { flexDirection: "row", alignItems: "stretch", paddingHorizontal: 12 },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionHeadLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  headIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  sectionTitle: { fontSize: 14, fontWeight: "800", color: "#0f172a" },
  viewAllBtn: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  viewAllText: { fontSize: 11, fontWeight: "700", color: "#1d4ed8" },
  admissionRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 12,
    marginBottom: 8,
    gap: 10,
  },
  studentAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#dbeafe" },
  studentInfo: { flex: 1 },
  studentName: { fontSize: 13, fontWeight: "700", color: "#0f172a" },
  studentCourse: { fontSize: 11, fontWeight: "600", color: "#475569", marginTop: 2 },
  studentMeta: { alignItems: "flex-end", gap: 4 },
  studentDate: { fontSize: 10, fontWeight: "700", color: "#475569" },
  statusTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  statusTagText: { fontSize: 9, fontWeight: "800" },
  enquiryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: "#f8fafc",
    marginBottom: 8,
  },
  enquiryDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#0284c7" },
  enquiryName: { fontSize: 12, fontWeight: "700", color: "#0f172a" },
  enquiryText: { fontSize: 11, color: "#64748b", marginTop: 2 },
  mutedText: { fontSize: 12, color: "#64748b", textAlign: "center", paddingVertical: 14 },
});