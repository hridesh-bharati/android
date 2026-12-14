// src/dashboard/admin/examManagement/admin/pages/AdminCompletedExams.js
import React, { useState, useEffect, useMemo } from "react";
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Image } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { collection, query, where, onSnapshot, getDoc, doc, deleteDoc, updateDoc } from "firebase/firestore";
import { db } from "../../../../../services/firebase";
import { EG, es } from "../../context/examTheme";

export default function AdminCompletedExams({ route, navigation }) {
  const filterExamId = route?.params?.examId;
  const [completed, setCompleted] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterDate, setFilterDate] = useState("");

  const normId = (id) => id?.toLowerCase().trim();
  const getTime = (t) => t?.toMillis() || 0;

  useEffect(() => {
    const q = query(collection(db, "studentExams"), where("status", "==", "Completed"));
    const unsub = onSnapshot(q, async (snap) => {
      const studentCache = {};
      const examCache = {};

      const enriched = await Promise.all(
        snap.docs.map(async (d) => {
          const data = { id: d.id, ...d.data() };
          const sKey = normId(data.studentId);
          const eKey = data.examId;

          if (!studentCache[sKey]) studentCache[sKey] = getDoc(doc(db, "admissions", sKey)).then((s) => s.data() || {});
          if (!examCache[eKey]) examCache[eKey] = getDoc(doc(db, "exams", eKey)).then((s) => s.data() || { totalMarks: 70 });

          const [student, exam] = await Promise.all([studentCache[sKey], examCache[eKey]]);
          return { ...data, student, exam };
        })
      );

      const grouped = {};
      enriched.forEach((item) => {
        const key = item.student?.regNo || item.studentId || "UNKNOWN";
        (grouped[key] ||= []).push(item);
      });

      const final = Object.values(grouped)
        .flatMap((arr) =>
          arr.sort((a, b) => getTime(a.completedAt) - getTime(b.completedAt)).map((item, i) => ({ ...item, uiAttempt: i + 1 }))
        )
        .sort((a, b) => getTime(b.completedAt) - getTime(a.completedAt));

      setCompleted(final);
      setLoading(false);
    });
    return unsub;
  }, []);

  const formatDate = (t) => t?.toDate().toISOString().split("T")[0];

  const list = useMemo(
    () =>
      completed
        .filter(
          (i) => (!filterDate || formatDate(i.completedAt) === filterDate) && (!filterExamId || i.examId === filterExamId)
        )
        .map((i) => {
          const total = (Number(i.score) || 0) + (Number(i.attendanceMarks) || 0) + (Number(i.notesMarks) || 0);
          const grand = (Number(i.exam?.totalMarks) || 70) + 30;
          return { ...i, total, grand, pct: ((total / (grand || 1)) * 100).toFixed(1) };
        }),
    [completed, filterDate, filterExamId]
  );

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
        <View style={[es.card, es.rowBetween, { marginBottom: 14 }]}>
          <Text style={es.title}>Results ({list.length})</Text>
          <TextInput
            style={[es.input, { width: 124, height: 36, fontSize: 11 }]}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={EG.placeholder}
            value={filterDate}
            onChangeText={setFilterDate}
          />
        </View>

        <View style={{ gap: 10 }}>
          {list.length > 0 ? (
            list.map((item) => (
              <View key={item.id} style={es.card}>
                <View style={[es.row, { marginBottom: 10 }]}>
                  <Image
                    source={{ uri: item.student?.photoUrl || "https://ui-avatars.com/api/?name=User" }}
                    style={es.avatar}
                  />
                  <View style={{ flex: 1, marginHorizontal: 10 }}>
                    <Text style={es.title} numberOfLines={1}>
                      {item.student?.name}
                    </Text>
                    <Text style={es.sub}>REG: {item.student?.regNo}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={styles.scoreTxt}>
                      {item.total}/{item.grand}
                    </Text>
                    <Text style={es.sub}>{item.pct}%</Text>
                  </View>
                </View>

                <View style={[es.rowBetween, styles.foot]}>
                  <Text style={styles.examLbl} numberOfLines={1}>
                    {item.exam?.title || "Exam"}
                  </Text>
                  <View style={[es.row, { gap: 12 }]}>
                    <TouchableOpacity
                      onPress={() => updateDoc(doc(db, "studentExams", item.id), { isAdminViewed: !item.isAdminViewed })}
                    >
                      <MaterialIcons
                        name={item.isAdminViewed ? "check-circle" : "radio-button-unchecked"}
                        size={20}
                        color={item.isAdminViewed ? EG.success : EG.placeholder}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => navigation.navigate("AdminExamResultView", { studentExamId: item.id })}
                    >
                      <MaterialIcons name="visibility" size={20} color={EG.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => deleteDoc(doc(db, "studentExams", item.id)).catch(() => alert("Error deleting record"))}>
                      <MaterialIcons name="delete-outline" size={20} color={EG.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))
          ) : (
            <Text style={es.empty}>No Results Found</Text>
          )}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  scoreTxt: { fontSize: 12, fontWeight: "900", color: EG.success },
  foot: { backgroundColor: EG.tint, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  examLbl: { fontSize: 11, fontWeight: "800", color: EG.primary, flex: 1, marginRight: 8 },
});