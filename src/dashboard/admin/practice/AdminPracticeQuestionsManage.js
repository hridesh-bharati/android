// src/dashboard/admin/practice/AdminPracticeQuestionsManage.js
import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { db } from "../../../services/firebase";
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  deleteDoc,
  doc,
  updateDoc,
  increment,
} from "firebase/firestore";
import { APG, apStyles as ps } from "./adminPracticeTheme";

export default function AdminPracticeQuestionsManage({ route }) {
  const { testId } = route.params;
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correct, setCorrect] = useState(0);
  const [qList, setQList] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadQ = useCallback(async () => {
    if (!testId) return;
    const q = query(collection(db, "practiceQuestions"), where("testId", "==", testId));
    const snap = await getDocs(q);
    setQList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setLoading(false);
  }, [testId]);

  useEffect(() => {
    loadQ();
  }, [loadQ]);

  const saveQ = async () => {
    if (!question || options.some((o) => !o)) {
      return Alert.alert("Error", "Fill all fields");
    }
    try {
      if (editingId) {
        await updateDoc(doc(db, "practiceQuestions", editingId), {
          question,
          options,
          correct: Number(correct),
        });
        Alert.alert("Success", "Question updated");
      } else {
        await addDoc(collection(db, "practiceQuestions"), {
          testId,
          question,
          options,
          correct: Number(correct),
        });
        await updateDoc(doc(db, "practiceTests", testId), { totalQuestions: increment(1) });
        Alert.alert("Success", "Question added");
      }
      setQuestion("");
      setOptions(["", "", "", ""]);
      setCorrect(0);
      setEditingId(null);
      loadQ();
    } catch {
      Alert.alert("Error", "Operation failed");
    }
  };

  const deleteQuestion = async (qId) => {
    Alert.alert("Delete Question", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteDoc(doc(db, "practiceQuestions", qId));
          await updateDoc(doc(db, "practiceTests", testId), { totalQuestions: increment(-1) });
          loadQ();
        },
      },
    ]);
  };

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
      <Text style={styles.headerTitle}>Manage Questions ({qList.length})</Text>

      <View style={[ps.glassCard, styles.formCard]}>
        <TextInput
          style={styles.textArea}
          placeholder="Type question here..."
          placeholderTextColor={APG.placeholder}
          multiline
          numberOfLines={3}
          value={question}
          onChangeText={setQuestion}
        />

        {options.map((o, i) => (
          <View key={i} style={styles.optionInputRow}>
            <View style={styles.optLetterBox}>
              <Text style={styles.optLetter}>{String.fromCharCode(65 + i)}</Text>
            </View>
            <TextInput
              style={styles.optionInput}
              placeholder={`Option ${String.fromCharCode(65 + i)}`}
              placeholderTextColor={APG.placeholder}
              value={o}
              onChangeText={(val) => {
                const next = [...options];
                next[i] = val;
                setOptions(next);
              }}
            />
          </View>
        ))}

        <Text style={styles.label}>Correct Option Index (0 = A, 1 = B, etc.):</Text>
        <TextInput
          style={ps.input}
          keyboardType="numeric"
          value={String(correct)}
          onChangeText={(val) => setCorrect(Number(val))}
        />

        <TouchableOpacity
          style={[ps.primaryBtn, editingId && { backgroundColor: APG.amber }]}
          onPress={saveQ}
          activeOpacity={0.82}
        >
          <Text style={ps.primaryBtnText}>
            {editingId ? "Update Question" : "Save Question"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.list}>
        {qList.map((q, i) => (
          <View key={q.id} style={[ps.glassCard, styles.qCard]}>
            <View style={styles.qTopRow}>
              <Text style={styles.qNum}>Q{i + 1}.</Text>
              <Text style={styles.qTitle} numberOfLines={2}>
                {q.question}
              </Text>
              <TouchableOpacity onPress={() => deleteQuestion(q.id)} activeOpacity={0.75}>
                <MaterialIcons name="delete-outline" size={19} color={APG.danger} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  headerTitle: { fontSize: 16, fontWeight: "900", color: APG.ink, marginBottom: 14 },
  formCard: { marginBottom: 16, gap: 10 },
  textArea: {
    backgroundColor: APG.tint,
    borderRadius: 14,
    padding: 12,
    fontSize: 12.5,
    fontWeight: "700",
    color: APG.ink,
    textAlignVertical: "top",
    minHeight: 76,
  },
  optionInputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  optLetterBox: {
    width: 34,
    height: 40,
    backgroundColor: APG.pill,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  optLetter: { fontSize: 12, fontWeight: "900", color: APG.primary },
  optionInput: {
    flex: 1,
    backgroundColor: APG.tint,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    fontSize: 12,
    fontWeight: "700",
    color: APG.ink,
  },
  label: { fontSize: 10.5, fontWeight: "800", color: APG.muted, marginTop: 2 },
  list: { gap: 10 },
  qCard: { padding: 13 },
  qTopRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  qNum: { fontSize: 12.5, fontWeight: "900", color: APG.primary },
  qTitle: { fontSize: 12.5, fontWeight: "800", color: APG.ink, flex: 1 },
});