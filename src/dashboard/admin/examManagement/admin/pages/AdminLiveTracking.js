// src/dashboard/admin/examManagement/admin/pages/AdminLiveTracking.js
import React, { useState, useEffect } from "react";
import { StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Image, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { collection, query, where, onSnapshot, getDoc, doc, deleteDoc } from "firebase/firestore";
import { db } from "../../../../../services/firebase";
import { EG, es, normalizeExamCourse } from "../../context/examTheme";

export default function AdminLiveTracking() {
  const [liveStudents, setLiveStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "studentExams"), where("status", "==", "Ongoing"));
    const unsub = onSnapshot(q, async (snap) => {
      if (snap.empty) {
        setLiveStudents([]);
        setLoading(false);
        return;
      }
      try {
        const items = await Promise.all(
          snap.docs.map(async (examDoc) => {
            const data = examDoc.data();
            if (!data.examId || !data.studentId) return null;

            const [examSnap, studentSnap] = await Promise.all([
              getDoc(doc(db, "exams", data.examId)),
              getDoc(doc(db, "admissions", data.studentId.toLowerCase().trim())),
            ]);

            if (!examSnap.exists() || !examSnap.data().isLive || !studentSnap.exists()) return null;

            return {
              id: examDoc.id,
              ...data,
              studentInfo: studentSnap.data(),
              examName: examSnap.data().title,
            };
          })
        );
        setLiveStudents(items.filter(Boolean));
      } finally {
        setLoading(false);
      }
    });
    return unsub;
  }, []);

  const handleTerminate = (id, name) => {
    Alert.alert("Force Terminate", `Are you sure you want to kick ${name} out?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Terminate",
        style: "destructive",
        onPress: () => deleteDoc(doc(db, "studentExams", id)).catch(() => alert("Failed to terminate session.")),
      },
    ]);
  };

  const filtered = liveStudents.filter((s) => {
    const q = searchTerm.toLowerCase();
    return s.studentInfo?.name?.toLowerCase().includes(q) || s.studentInfo?.regNo?.toLowerCase().includes(q);
  });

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
        <View style={[es.card, es.rowBetween, { marginBottom: 12 }]}>
          <View>
            <Text style={es.title}>Live Exam Monitor</Text>
            <Text style={es.sub}>Active students in LIVE exams</Text>
          </View>
          <View style={styles.liveBadge}>
            <Text style={styles.liveBadgeTxt}>{liveStudents.length} ACTIVE</Text>
          </View>
        </View>

        <TextInput
          style={[es.input, { backgroundColor: EG.card, marginBottom: 14 }]}
          placeholder="Search name or Reg..."
          placeholderTextColor={EG.placeholder}
          onChangeText={setSearchTerm}
        />

        <View style={{ gap: 12 }}>
          {filtered.length > 0 ? (
            filtered.map((s) => (
              <View key={s.id} style={es.card}>
                <View style={[es.rowBetween, { marginBottom: 10 }]}>
                  <View style={[es.row, { flex: 1 }]}>
                    <Image
                      source={{ uri: s.studentInfo?.photoUrl || "https://ui-avatars.com/api/?name=User" }}
                      style={[es.avatar, { width: 46, height: 46, borderRadius: 23 }]}
                    />
                    <View style={{ flex: 1, marginHorizontal: 10 }}>
                      <Text style={es.title} numberOfLines={1}>
                        {s.studentInfo?.name}
                      </Text>
                      <Text style={[es.sub, { color: EG.danger }]}>{s.studentInfo?.regNo}</Text>
                      <Text style={es.sub}>{normalizeExamCourse(s.studentInfo?.course)}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.kickBtn}
                    onPress={() => handleTerminate(s.id, s.studentInfo?.name)}
                    activeOpacity={0.8}
                  >
                    <MaterialIcons name="delete-outline" size={18} color={EG.danger} />
                  </TouchableOpacity>
                </View>

                <View style={styles.paperBox}>
                  <Text style={styles.paperLbl}>EXAM PAPER</Text>
                  <Text style={styles.paperName} numberOfLines={1}>
                    {s.examName}
                  </Text>
                </View>

                <Text style={styles.onlineTxt}>● ONLINE</Text>
              </View>
            ))
          ) : (
            <Text style={es.empty}>No Active Exam Sessions</Text>
          )}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  liveBadge: { backgroundColor: EG.dangerSoft, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  liveBadgeTxt: { fontSize: 10, fontWeight: "900", color: EG.danger },
  kickBtn: { backgroundColor: EG.dangerSoft, padding: 8, borderRadius: 999 },
  paperBox: { backgroundColor: EG.tint, borderRadius: 12, padding: 10, marginBottom: 8 },
  paperLbl: { fontSize: 8.5, fontWeight: "800", color: EG.muted },
  paperName: { fontSize: 12, fontWeight: "900", color: EG.ink, marginTop: 1 },
  onlineTxt: { fontSize: 10, fontWeight: "900", color: EG.success, textAlign: "right" },
});