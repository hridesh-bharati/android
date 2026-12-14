// src/dashboard/admin/examManagement/admin/pages/AdminAddQuestions.js
import React, { useState, useEffect } from "react";
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { collection, query, where, getDocs, doc, writeBatch, serverTimestamp } from "firebase/firestore";
import { db } from "../../../../../services/firebase";
import { useExam } from "../../context/ExamProvider";
import { EG, es, normalizeExamCourse, toSafeText } from "../../context/examTheme";

const EMPTY_Q = {
  question: "",
  type: "mcq",
  language: "javascript",
  optionA: "",
  optionB: "",
  optionC: "",
  optionD: "",
  correctAnswer: "A",
  marks: 1,
  sampleCode: "",
};

export default function AdminAddQuestions({ route, navigation }) {
  const { examId } = route.params;
  const { exams } = useExam();
  const [list, setList] = useState([]);
  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [q, setQ] = useState(EMPTY_Q);

  useEffect(() => {
    setExam(exams.find((e) => e.id === examId));
    getDocs(query(collection(db, "examQuestions"), where("examId", "==", examId)))
      .then((snap) => setList(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .finally(() => setLoading(false));
  }, [examId, exams]);

  const courseKey = normalizeExamCourse(exam?.course);

  const fetchFromMasterBank = async () => {
    if (!courseKey) return alert("Course not found!");
    setFetching(true);
    try {
      const snap = await getDocs(query(collection(db, "masterQuestions"), where("course", "==", courseKey)));
      const masterData = snap.docs.map((d) => {
        const { id, ...rest } = d.data();
        return rest;
      });
      if (!masterData.length) {
        Alert.alert("Notice", `No questions found in Master Bank for: ${courseKey}`);
      } else {
        setList(masterData);
        Alert.alert("Success", `${masterData.length} Questions imported! Save to apply changes.`);
      }
    } catch (err) {
      Alert.alert("Fetch Error", err.message);
    } finally {
      setFetching(false);
    }
  };

  const handleAddOrUpdate = () => {
    const qText = toSafeText(q.question).trim();
    if (!qText) return alert("Question is required!");
    if (q.type === "mcq" && (!toSafeText(q.optionA).trim() || !toSafeText(q.optionB).trim())) {
      return alert("MCQ needs at least 2 options!");
    }
    const normalizedItem = {
      ...q,
      question: qText,
      optionA: toSafeText(q.optionA),
      optionB: toSafeText(q.optionB),
      optionC: toSafeText(q.optionC),
      optionD: toSafeText(q.optionD),
      correctAnswer: toSafeText(q.correctAnswer, "A").toUpperCase(),
      marks: q.type === "programming" && Number(q.marks) <= 1 ? 10 : Number(q.marks) || 1,
    };

    setList(
      editingId !== null
        ? list.map((item, i) => (i === editingId ? normalizedItem : item))
        : [...list, normalizedItem]
    );
    setQ(EMPTY_Q);
    setEditingId(null);
  };

  const handleFinalSave = async () => {
    Alert.alert(
      "Confirm Save",
      "CAUTION: This will override existing exam questions and master bank definitions. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Save",
          onPress: async () => {
            setLoading(true);
            try {
              let batch = writeBatch(db);
              const [oldExamQs, oldMasterQs] = await Promise.all([
                getDocs(query(collection(db, "examQuestions"), where("examId", "==", examId))),
                getDocs(query(collection(db, "masterQuestions"), where("course", "==", courseKey))),
              ]);
              oldExamQs.forEach((d) => batch.delete(d.ref));
              oldMasterQs.forEach((d) => batch.delete(d.ref));
              await batch.commit();

              batch = writeBatch(db);
              list.forEach((item) => {
                batch.set(doc(collection(db, "examQuestions")), { ...item, examId, updatedAt: serverTimestamp() });
                batch.set(doc(collection(db, "masterQuestions")), { ...item, course: courseKey, updatedAt: serverTimestamp() });
              });
              await batch.commit();

              Alert.alert("Success", "Exam and Master Bank Updated!");
              navigation.goBack();
            } catch (err) {
              Alert.alert("Save Error", err.message);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <LinearGradient colors={EG.pageGradient} style={es.center}>
        <ActivityIndicator size="large" color={EG.primary} />
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={EG.pageGradient} style={es.flex1}>
      <ScrollView contentContainerStyle={es.scroll} showsVerticalScrollIndicator={false}>
        <View style={[es.rowBetween, { marginBottom: 14 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconPill} activeOpacity={0.75}>
            <MaterialIcons name="arrow-back" size={20} color={EG.ink} />
          </TouchableOpacity>
          <Text style={[es.title, { flex: 1, marginHorizontal: 10 }]} numberOfLines={1}>
            Builder: {toSafeText(exam?.title)}
          </Text>
          <TouchableOpacity style={styles.importPill} onPress={fetchFromMasterBank} disabled={fetching} activeOpacity={0.8}>
            <Text style={styles.importText}>{fetching ? "..." : "IMPORT"}</Text>
          </TouchableOpacity>
        </View>

        <View style={[es.card, { marginBottom: 16, gap: 10 }]}>
          <Text style={styles.secLbl}>{editingId !== null ? "Edit Question" : "New Question"}</Text>

          <View style={{ flexDirection: "row", gap: 8 }}>
            {[
              { id: "mcq", label: "MCQ", marks: 1 },
              { id: "programming", label: "Programming", marks: 10 },
            ].map((t) => {
              const active = q.type === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.typePill, active && { backgroundColor: EG.primary }]}
                  onPress={() => setQ({ ...q, type: t.id, marks: t.marks })}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.typeText, active && { color: EG.white }]}>{t.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TextInput
            style={[es.input, styles.area]}
            placeholder="Enter Question Statement..."
            placeholderTextColor={EG.placeholder}
            value={toSafeText(q.question)}
            onChangeText={(v) => setQ({ ...q, question: v })}
            multiline
          />

          {q.type === "mcq" && (
            <View style={styles.mcqGrid}>
              {["A", "B", "C", "D"].map((opt) => (
                <TextInput
                  key={opt}
                  style={[es.input, { width: "48.5%", height: 38 }]}
                  placeholder={`Option ${opt}`}
                  placeholderTextColor={EG.placeholder}
                  value={toSafeText(q[`option${opt}`])}
                  onChangeText={(v) => setQ({ ...q, [`option${opt}`]: v })}
                />
              ))}
            </View>
          )}

          <View style={{ flexDirection: "row", gap: 10 }}>
            {q.type === "mcq" && (
              <View style={{ flex: 1 }}>
                <Text style={styles.miniLbl}>Correct Ans</Text>
                <TextInput
                  style={[es.input, { height: 38, textAlign: "center" }]}
                  value={toSafeText(q.correctAnswer)}
                  onChangeText={(v) => setQ({ ...q, correctAnswer: v.toUpperCase() })}
                  maxLength={1}
                />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.miniLbl}>Marks</Text>
              <TextInput
                style={[es.input, { height: 38, textAlign: "center" }]}
                value={toSafeText(q.marks)}
                keyboardType="numeric"
                onChangeText={(v) => setQ({ ...q, marks: Number(v) })}
              />
            </View>
          </View>

          <TouchableOpacity style={es.btn} onPress={handleAddOrUpdate} activeOpacity={0.85}>
            <Text style={es.btnText}>{editingId !== null ? "UPDATE IN LIST" : "ADD TO LIST"}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ gap: 10 }}>
          <View style={es.rowBetween}>
            <Text style={es.title}>Question Bank ({list.length})</Text>
            {list.length > 0 && (
              <TouchableOpacity style={styles.savePill} onPress={handleFinalSave} activeOpacity={0.85}>
                <Text style={styles.savePillText}>FINAL SAVE</Text>
              </TouchableOpacity>
            )}
          </View>

          {list.map((item, i) => (
            <View key={item.id || i} style={es.card}>
              <View style={[es.rowBetween, { marginBottom: 6 }]}>
                <Text style={styles.qBadge}>
                  {toSafeText(item.type, "MCQ").toUpperCase()} • {toSafeText(item.marks, 1)}M
                </Text>
                <View style={[es.row, { gap: 12 }]}>
                  <TouchableOpacity
                    onPress={() => {
                      setEditingId(i);
                      setQ({
                        ...EMPTY_Q,
                        ...item,
                        question: toSafeText(item.question),
                        optionA: toSafeText(item.optionA),
                        optionB: toSafeText(item.optionB),
                        optionC: toSafeText(item.optionC),
                        optionD: toSafeText(item.optionD),
                        correctAnswer: toSafeText(item.correctAnswer, "A"),
                      });
                    }}
                  >
                    <MaterialIcons name="edit" size={17} color={EG.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setList(list.filter((_, idx) => idx !== i))}>
                    <MaterialIcons name="delete-outline" size={18} color={EG.danger} />
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={styles.qBody}>
                {i + 1}. {toSafeText(item.question)}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  iconPill: { width: 34, height: 34, borderRadius: 17, backgroundColor: EG.card, justifyContent: "center", alignItems: "center" },
  importPill: { backgroundColor: EG.amberSoft, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  importText: { color: EG.amber, fontSize: 10, fontWeight: "900" },
  secLbl: { fontSize: 11, fontWeight: "900", color: EG.muted, textTransform: "uppercase" },
  typePill: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: 999, backgroundColor: EG.tint },
  typeText: { fontSize: 11, fontWeight: "800", color: EG.sub },
  area: { height: 78, paddingTop: 10, textAlignVertical: "top" },
  mcqGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 8 },
  miniLbl: { fontSize: 9.5, fontWeight: "800", color: EG.muted, marginBottom: 4, textTransform: "uppercase" },
  savePill: { backgroundColor: EG.primary, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
  savePillText: { color: EG.white, fontSize: 10, fontWeight: "900" },
  qBadge: { fontSize: 9.5, fontWeight: "900", color: EG.primary, backgroundColor: EG.pill, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  qBody: { fontSize: 12.5, fontWeight: "800", color: EG.ink },
});