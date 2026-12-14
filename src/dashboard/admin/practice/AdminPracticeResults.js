// src/dashboard/admin/practice/AdminPracticeResults.js
import React, { useEffect, useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { db } from "../../../services/firebase";
import { collection, query, onSnapshot, doc, deleteDoc } from "firebase/firestore";
import { APG, apStyles as ps } from "./adminPracticeTheme";

const NAV_TABS = [
  { label: "Dashboard", screen: "AdminPracticeDashboard", icon: "dashboard", color: APG.primary },
  { label: "Upload", screen: "AdminPracticeUpload", icon: "cloud-upload", color: APG.sky },
  { label: "Live", screen: "AdminPracticeLive", icon: "sensors", color: APG.danger },
];

export default function AdminPracticeResults({ route, navigation }) {
  const preSelectedEmail = route?.params?.email || "";
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => {
    const q = query(collection(db, "practiceResults"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const finished = list.filter(
          (r) => ["Completed", "Submitted"].includes(r.status) || !r.status
        );
        setResults(
          finished.sort((a, b) => (b.submittedAt?.seconds || 0) - (a.submittedAt?.seconds || 0))
        );
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, []);

  const confirmDelete = async () => {
    if (!deleteId) return;
    const targetId = deleteId;
    setDeleteId(null);
    try {
      await deleteDoc(doc(db, "practiceResults", targetId));
    } catch {}
  };

  const filtered = useMemo(() => {
    return results.filter((r) => {
      const matchesEmail = preSelectedEmail
        ? r.studentEmail?.toLowerCase() === preSelectedEmail.toLowerCase()
        : true;
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        r.testTitle?.toLowerCase().includes(q) ||
        r.studentName?.toLowerCase().includes(q) ||
        r.studentEmail?.toLowerCase().includes(q);
      return matchesEmail && matchesSearch;
    });
  }, [results, searchTerm, preSelectedEmail]);

  if (loading) {
    return (
      <View style={ps.center}>
        <ActivityIndicator size="large" color={APG.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={ps.transparentScroll}
      contentContainerStyle={ps.pageScroll}
      showsVerticalScrollIndicator={false}
    >
      <View style={[ps.glassCard, styles.topActionBar]}>
        {NAV_TABS.map((tab) => (
          <TouchableOpacity
            key={tab.screen}
            style={styles.actionTab}
            onPress={() => navigation?.navigate(tab.screen)}
            activeOpacity={0.75}
          >
            <MaterialIcons name={tab.icon} size={17} color={tab.color} />
            <Text style={styles.actionTabText}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.headerTitle}>Exam Records ({filtered.length})</Text>

      <View style={[ps.glassCard, styles.searchWrap]}>
        <TextInput
          style={ps.input}
          placeholder="Search student or test..."
          placeholderTextColor={APG.placeholder}
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      <View style={styles.list}>
        {filtered.map((r) => {
          const percent = parseFloat(r.percentage || 0);
          const passed = percent >= 40;
          return (
            <View key={r.id} style={ps.glassCard}>
              <View style={styles.resultTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.testTitle} numberOfLines={1}>
                    {r.testTitle || "Practice Test"}
                  </Text>
                  <Text style={styles.studentName} numberOfLines={1}>
                    {r.studentName || r.studentEmail || "No Name"}
                  </Text>
                  {r.submitReason && <Text style={styles.reasonText}>Type: {r.submitReason}</Text>}
                </View>
                <TouchableOpacity
                  onPress={() => setDeleteId(r.id)}
                  style={styles.deleteBtn}
                  activeOpacity={0.75}
                >
                  <MaterialIcons name="delete-outline" size={19} color={APG.danger} />
                </TouchableOpacity>
              </View>

              <View style={styles.scoreRow}>
                <Text style={styles.scoreText}>
                  Score: {r.score ?? 0}/{r.totalQuestions ?? 0}
                </Text>
                <View
                  style={[
                    styles.pctPill,
                    { backgroundColor: passed ? APG.successSoft : APG.dangerSoft },
                  ]}
                >
                  <Text
                    style={[
                      styles.pctText,
                      { color: passed ? APG.success : APG.danger },
                    ]}
                  >
                    {percent}%
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
        {filtered.length === 0 && <Text style={styles.noRecordText}>No exam records found.</Text>}
      </View>

      <Modal visible={!!deleteId} transparent animationType="fade" statusBarTranslucent>
        <View style={ps.modalOverlay}>
          <View style={ps.modalCard}>
            <MaterialIcons
              name="warning-amber"
              size={30}
              color={APG.amber}
              style={{ marginBottom: 6 }}
            />
            <Text style={ps.modalTitle}>Delete Test Record</Text>
            <Text style={ps.modalSub}>Are you sure you want to delete this test result?</Text>
            <View style={ps.modalBtnRow}>
              <TouchableOpacity
                style={ps.cancelBtn}
                onPress={() => setDeleteId(null)}
                activeOpacity={0.8}
              >
                <Text style={ps.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={ps.confirmBtn}
                onPress={confirmDelete}
                activeOpacity={0.8}
              >
                <Text style={ps.confirmBtnText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  topActionBar: { flexDirection: "row", padding: 8, marginBottom: 14, gap: 6 },
  actionTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    backgroundColor: APG.tint,
    borderRadius: 999,
    gap: 4,
  },
  actionTabText: { fontSize: 11, fontWeight: "800", color: APG.ink },
  headerTitle: { fontSize: 16, fontWeight: "900", color: APG.ink, marginBottom: 12 },
  searchWrap: { padding: 8, marginBottom: 14 },
  list: { gap: 12 },
  resultTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  testTitle: { fontSize: 14, fontWeight: "900", color: APG.ink },
  studentName: { fontSize: 12, fontWeight: "700", color: APG.primary, marginTop: 2 },
  reasonText: { fontSize: 10, fontWeight: "700", color: APG.muted, marginTop: 2 },
  deleteBtn: { backgroundColor: APG.dangerSoft, padding: 6, borderRadius: 10 },
  scoreRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: APG.tint,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  scoreText: { fontSize: 12, fontWeight: "800", color: APG.ink },
  pctPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  pctText: { fontSize: 11.5, fontWeight: "900" },
  noRecordText: {
    textAlign: "center",
    color: APG.muted,
    marginTop: 20,
    fontSize: 12,
    fontWeight: "700",
  },
});