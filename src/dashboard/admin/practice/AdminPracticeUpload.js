// src/dashboard/admin/practice/AdminPracticeUpload.js
import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Modal,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { db } from "../../../services/firebase";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore";
import { APG, apStyles as ps } from "./adminPracticeTheme";

export default function AdminPracticeUpload({ navigation }) {
  const [tests, setTests] = useState([]);
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const [deleteId, setDeleteId] = useState(null);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: "",
    message: "",
    isSuccess: false,
  });

  const showAlert = (alertTitle, message, isSuccess = false) => {
    setAlertConfig({ visible: true, title: alertTitle, message, isSuccess });
  };

  useEffect(() => {
    const q = query(collection(db, "practiceTests"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setTests(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setFetching(false);
      },
      () => setFetching(false)
    );
    return unsub;
  }, []);

  const createTest = async () => {
    if (!title.trim() || !duration.trim()) {
      return showAlert("Error", "Please fill all fields");
    }
    setLoading(true);
    try {
      await addDoc(collection(db, "practiceTests"), {
        title: title.trim(),
        duration: Number(duration),
        totalQuestions: 0,
        createdAt: serverTimestamp(),
      });
      setTitle("");
      setDuration("");
      showAlert("Success", "Practice paper created successfully", true);
    } catch {
      showAlert("Error", "Failed to create paper");
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    const targetId = deleteId;
    setDeleteId(null);
    try {
      await deleteDoc(doc(db, "practiceTests", targetId));
      showAlert("Deleted", "Practice test removed successfully", true);
    } catch {
      showAlert("Error", "Failed to delete paper");
    }
  };

  return (
    <ScrollView
      style={ps.transparentScroll}
      contentContainerStyle={ps.pageScroll}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topPill}>
        <MaterialIcons name="bolt" size={13} color={APG.primary} />
        <Text style={styles.topPillText}>Drishtee Console</Text>
      </View>
      <Text style={styles.headerTitle}>Manage Practice Tests</Text>

      <View style={[ps.glassCard, styles.formCard]}>
        <TextInput
          style={ps.input}
          placeholder="Paper Title (e.g., Tally Prime Test 1)"
          placeholderTextColor={APG.placeholder}
          value={title}
          onChangeText={setTitle}
        />
        <TextInput
          style={ps.input}
          placeholder="Duration (in minutes)"
          placeholderTextColor={APG.placeholder}
          keyboardType="numeric"
          value={duration}
          onChangeText={setDuration}
        />
        <TouchableOpacity
          style={ps.primaryBtn}
          onPress={createTest}
          disabled={loading}
          activeOpacity={0.82}
        >
          {loading ? (
            <ActivityIndicator color={APG.white} />
          ) : (
            <Text style={ps.primaryBtnText}>Create Paper</Text>
          )}
        </TouchableOpacity>
      </View>

      {fetching ? (
        <ActivityIndicator size="large" color={APG.primary} style={{ marginTop: 24 }} />
      ) : (
        <View style={styles.list}>
          {tests.map((test) => (
            <View key={test.id} style={ps.glassCard}>
              <View style={styles.testTopRow}>
                <Text style={styles.testTitle} numberOfLines={1}>
                  {test.title}
                </Text>
                <TouchableOpacity
                  onPress={() => setDeleteId(test.id)}
                  style={styles.delBtn}
                  activeOpacity={0.75}
                >
                  <MaterialIcons name="delete-outline" size={18} color={APG.danger} />
                </TouchableOpacity>
              </View>

              <Text style={styles.testSub}>
                {test.duration} Mins • {test.totalQuestions || 0} Questions
              </Text>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.actionBtnSolid}
                  onPress={() => navigation.navigate("AdminPracticeAssign", { testId: test.id })}
                  activeOpacity={0.82}
                >
                  <Text style={styles.actionBtnSolidText}>Assign</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionBtnSoft}
                  onPress={() =>
                    navigation.navigate("AdminPracticeQuestionsManage", { testId: test.id })
                  }
                  activeOpacity={0.82}
                >
                  <Text style={styles.actionBtnSoftText}>Questions</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      <Modal visible={!!deleteId} transparent animationType="fade" statusBarTranslucent>
        <View style={ps.modalOverlay}>
          <View style={ps.modalCard}>
            <MaterialIcons
              name="warning-amber"
              size={28}
              color={APG.amber}
              style={{ marginBottom: 6 }}
            />
            <Text style={ps.modalTitle}>Confirm Delete</Text>
            <Text style={ps.modalSub}>Are you sure you want to delete this test?</Text>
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

      <Modal visible={alertConfig.visible} transparent animationType="fade" statusBarTranslucent>
        <View style={ps.modalOverlay}>
          <View style={ps.modalCard}>
            <MaterialIcons
              name={alertConfig.isSuccess ? "check-circle" : "error-outline"}
              size={28}
              color={alertConfig.isSuccess ? APG.success : APG.danger}
              style={{ marginBottom: 6 }}
            />
            <Text style={ps.modalTitle}>{alertConfig.title}</Text>
            <Text style={ps.modalSub}>{alertConfig.message}</Text>
            <TouchableOpacity
              style={ps.singleBtn}
              onPress={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
              activeOpacity={0.8}
            >
              <Text style={ps.confirmBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  topPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: APG.pill,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 6,
  },
  topPillText: { fontSize: 10, fontWeight: "900", color: APG.primary, marginLeft: 4, textTransform: "uppercase" },
  headerTitle: { fontSize: 16, fontWeight: "900", color: APG.ink, marginBottom: 14 },
  formCard: { marginBottom: 14, gap: 10 },
  list: { gap: 12 },
  testTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  testTitle: { fontSize: 13.5, fontWeight: "900", color: APG.ink, flex: 1, marginRight: 8 },
  delBtn: { backgroundColor: APG.dangerSoft, padding: 6, borderRadius: 10 },
  testSub: { fontSize: 11, fontWeight: "700", color: APG.muted, marginBottom: 12 },
  actionRow: { flexDirection: "row", gap: 8 },
  actionBtnSolid: {
    flex: 1,
    backgroundColor: APG.primary,
    height: 38,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
  },
  actionBtnSolidText: { color: APG.white, fontSize: 11.5, fontWeight: "800" },
  actionBtnSoft: {
    flex: 1,
    backgroundColor: APG.pill,
    height: 38,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
  },
  actionBtnSoftText: { color: APG.primary, fontSize: 11.5, fontWeight: "800" },
});