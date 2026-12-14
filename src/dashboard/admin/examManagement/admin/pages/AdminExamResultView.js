// src/dashboard/admin/examManagement/admin/pages/AdminExamResultView.js
import React, { useState, useEffect, useCallback } from "react";
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Image } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { doc, getDoc, collection, query, where, getDocs, updateDoc } from "firebase/firestore";
import { db } from "../../../../../services/firebase";
import { EG, es, normalizeExamCourse, toSafeText } from "../../context/examTheme";

export default function AdminExamResultView({ route }) {
  const { studentExamId } = route.params;
  const [data, setData] = useState({ result: null, student: null, exam: null, questions: [] });
  const [loading, setLoading] = useState(true);
  const [extraMarks, setExtraMarks] = useState({ attendance: 0, notes: 0 });

  const fetchData = useCallback(async () => {
    try {
      const resSnap = await getDoc(doc(db, "studentExams", studentExamId));
      if (!resSnap.exists()) return alert("Record not found");
      const res = resSnap.data();

      setExtraMarks({ attendance: res.attendanceMarks || 0, notes: res.notesMarks || 0 });

      const [sS, eS, qS] = await Promise.all([
        getDoc(doc(db, "admissions", res.studentId)),
        getDoc(doc(db, "exams", res.examId)),
        getDocs(query(collection(db, "examQuestions"), where("examId", "==", res.examId))),
      ]);

      setData({
        result: res,
        student: sS.data(),
        exam: eS.data(),
        questions: qS.docs.map((d) => ({ id: d.id, ...d.data() })),
      });
    } finally {
      setLoading(false);
    }
  }, [studentExamId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const updateExtraMarks = async () => {
    try {
      await updateDoc(doc(db, "studentExams", studentExamId), {
        attendanceMarks: Number(extraMarks.attendance),
        notesMarks: Number(extraMarks.notes),
      });
      alert("Marks synced successfully!");
      fetchData();
    } catch {
      alert("Update failed");
    }
  };

  if (loading) {
    return (
      <LinearGradient colors={EG.pageGradient} style={es.center}>
        <ActivityIndicator size="large" color={EG.primary} />
      </LinearGradient>
    );
  }

  const { result, student, exam, questions } = data;
  const totalObtained = (result?.score || 0) + Number(extraMarks.attendance) + Number(extraMarks.notes);
  const grandTotalMarks = (exam?.totalMarks || 0) + 30;
  const percentage = ((totalObtained / (grandTotalMarks || 1)) * 100).toFixed(1);

  return (
    <LinearGradient colors={EG.pageGradient} style={es.flex1}>
      <ScrollView contentContainerStyle={es.scroll} showsVerticalScrollIndicator={false}>
        <View style={[es.card, es.row, { marginBottom: 12 }]}>
          <Image
            source={{ uri: student?.photoUrl || "https://ui-avatars.com/api/?name=User" }}
            style={[es.avatar, { width: 48, height: 48, borderRadius: 24 }]}
          />
          <View style={{ flex: 1, marginHorizontal: 12 }}>
            <Text style={es.title}>{toSafeText(student?.name).toUpperCase()}</Text>
            <Text style={es.sub}>
              {normalizeExamCourse(student?.course)} • REG: {toSafeText(student?.regNo)}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.bigScore}>{totalObtained}</Text>
            <Text style={styles.pctTxt}>{percentage}%</Text>
          </View>
        </View>

        <View style={[es.card, es.row, { gap: 10, marginBottom: 16 }]}>
          {[
            { label: "Attendance (10)", key: "attendance", max: 10 },
            { label: "Notes (20)", key: "notes", max: 20 },
          ].map((m) => (
            <View key={m.key} style={{ flex: 1 }}>
              <Text style={styles.markLbl}>{m.label}</Text>
              <TextInput
                style={[es.input, { height: 38, textAlign: "center" }]}
                keyboardType="numeric"
                value={String(extraMarks[m.key])}
                onChangeText={(v) => setExtraMarks((prev) => ({ ...prev, [m.key]: Math.min(m.max, Number(v)) }))}
              />
            </View>
          ))}
          <TouchableOpacity style={styles.syncPill} onPress={updateExtraMarks} activeOpacity={0.85}>
            <Text style={es.btnText}>SYNC</Text>
          </TouchableOpacity>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={styles.secHdr}>Assessment Breakdown</Text>
          {questions.map((q, i) => {
            const rawAns = result?.answers?.[q.id];
            const ansText = toSafeText(rawAns, "N/A");
            const correctText = toSafeText(q.correctAnswer, "N/A");
            const isCorrect =
              typeof rawAns === "string" && typeof q.correctAnswer === "string"
                ? rawAns === q.correctAnswer
                : ansText === correctText;

            return (
              <View
                key={q.id}
                style={[es.card, { backgroundColor: isCorrect ? EG.successSoft : EG.dangerSoft }]}
              >
                <Text style={[es.title, { fontSize: 12.5, marginBottom: 6 }]}>
                  Q{i + 1}. {toSafeText(q.question)}
                </Text>
                <View style={es.rowBetween}>
                  <Text style={es.sub}>
                    Student:{" "}
                    <Text style={{ fontWeight: "900", color: isCorrect ? EG.success : EG.danger }}>
                      {ansText}
                    </Text>
                  </Text>
                  <Text style={es.sub}>
                    Correct: <Text style={{ fontWeight: "900", color: EG.ink }}>{correctText}</Text>
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  bigScore: { fontSize: 18, fontWeight: "900", color: EG.primary },
  pctTxt: { fontSize: 11, fontWeight: "800", color: EG.success },
  markLbl: { fontSize: 9.5, fontWeight: "800", color: EG.muted, textTransform: "uppercase", marginBottom: 4 },
  syncPill: { backgroundColor: EG.primary, height: 38, paddingHorizontal: 16, borderRadius: 999, justifyContent: "center", alignItems: "center", marginTop: 18 },
  secHdr: { fontSize: 11.5, fontWeight: "900", color: EG.muted, textTransform: "uppercase", marginBottom: 2 },
});