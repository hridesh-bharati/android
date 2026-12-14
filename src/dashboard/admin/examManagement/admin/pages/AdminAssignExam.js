// src/dashboard/admin/examManagement/admin/pages/AdminAssignExam.js
import React, { useState, useEffect, useMemo } from "react";
import { Text, View, TextInput, ScrollView, Image, Switch, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { collection, getDocs, query, where, doc, deleteDoc, setDoc, serverTimestamp, onSnapshot } from "firebase/firestore";
import { db } from "../../../../../services/firebase";
import { useExam } from "../../context/ExamProvider";
import { sendEmailNotification, examPermitTemplate } from "../../../../../services/emailService";
import { EG, es, normalizeExamCourse } from "../../context/examTheme";

export default function AdminAssignExam({ route }) {
  const { examId } = route.params;
  const { exams } = useExam();
  const [students, setStudents] = useState([]);
  const [assignedData, setAssignedData] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  const exam = useMemo(() => exams.find((e) => e.id === examId), [exams, examId]);
  const examCourse = normalizeExamCourse(exam?.course);

  useEffect(() => {
    if (!exam) return;
    getDocs(query(collection(db, "admissions"))).then((snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter(
          (s) =>
            normalizeExamCourse(s.course) === examCourse &&
            s.regNo &&
            !s.issueDate &&
            s.status !== "canceled"
        );
      setStudents(list);
    });
  }, [exam, examCourse]);

  useEffect(() => {
    if (!examId) return;
    const unsub = onSnapshot(query(collection(db, "studentExams"), where("examId", "==", examId)), (snap) => {
      const mapping = {};
      snap.docs.forEach((d) => {
        const email = d.data().studentId?.toLowerCase().trim();
        if (email) mapping[email] = d.id;
      });
      setAssignedData(mapping);
      setLoading(false);
    });
    return unsub;
  }, [examId]);

  const handleToggle = async (student) => {
    const studentEmail = student.email?.toLowerCase().trim();
    if (!studentEmail) return alert("Student has no email address!");

    const docId = `${studentEmail}_${examId}`;
    try {
      if (assignedData[studentEmail]) {
        await deleteDoc(doc(db, "studentExams", docId));
      } else {
        await setDoc(doc(db, "studentExams", docId), {
          studentId: studentEmail,
          admissionId: student.id,
          examId,
          status: "Pending",
          score: 0,
          assignedAt: serverTimestamp(),
        });
        await sendEmailNotification(student.email, `Examination Permit: ${exam?.title}`, examPermitTemplate(student, exam));
      }
    } catch {
      alert("Database Error");
    }
  };

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return students.filter(
      (s) => s.name?.toLowerCase().includes(q) || s.regNo?.toLowerCase().includes(q)
    );
  }, [students, searchTerm]);

  if (loading && students.length === 0) {
    return (
      <LinearGradient colors={EG.pageGradient} style={es.center}>
        <ActivityIndicator size="large" color={EG.primary} />
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={EG.pageGradient} style={es.flex1}>
      <ScrollView contentContainerStyle={es.scroll} showsVerticalScrollIndicator={false}>
        <View style={[es.card, { marginBottom: 14, gap: 10 }]}>
          <Text style={es.title}>Permit Access • {examCourse}</Text>
          <TextInput
            style={es.input}
            placeholder="Search student..."
            placeholderTextColor={EG.placeholder}
            onChangeText={setSearchTerm}
          />
        </View>

        <View style={{ gap: 10 }}>
          {filtered.map((s) => {
            const isPermitted = !!assignedData[s.email?.toLowerCase().trim()];
            return (
              <View key={s.id} style={[es.card, es.row]}>
                <Image
                  source={{
                    uri: s.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(s.name || "User")}`,
                  }}
                  style={es.avatar}
                />
                <View style={{ flex: 1, marginHorizontal: 12 }}>
                  <Text style={es.title} numberOfLines={1}>
                    {s.name}
                  </Text>
                  <Text style={es.sub}>
                    {s.regNo} • {isPermitted ? "Permitted" : "No Access"}
                  </Text>
                </View>
                <Switch
                  value={isPermitted}
                  onValueChange={() => handleToggle(s)}
                  trackColor={{ false: EG.pill, true: EG.successSoft }}
                  thumbColor={isPermitted ? EG.success : EG.placeholder}
                />
              </View>
            );
          })}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}