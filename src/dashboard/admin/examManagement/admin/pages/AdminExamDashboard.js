// src/dashboard/admin/examManagement/admin/pages/AdminExamDashboard.js
import React, { useMemo, useState, useEffect } from "react";
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../../../../../services/firebase";
import { useExam } from "../../context/ExamProvider";
import { EG, es, normalizeExamCourse } from "../../context/examTheme";

export default function AdminExamDashboard({ navigation }) {
  const { exams, loading, toggleExamLive, deleteExam } = useExam();
  const [studentStats, setStudentStats] = useState({ ongoing: 0, ready: 0, totalRecords: 0 });

  useEffect(() => {
    const liveExamIds = exams.filter((e) => e.isLive).map((e) => e.id);
    const unsub = onSnapshot(collection(db, "studentExams"), (snap) => {
      const docs = snap.docs.map((d) => d.data());
      setStudentStats({
        ongoing: docs.filter((s) => s.status === "Ongoing" && liveExamIds.includes(s.examId)).length,
        ready: docs.filter((s) => s.status === "Pending" && liveExamIds.includes(s.examId)).length,
        totalRecords: docs.length,
      });
    });
    return unsub;
  }, [exams]);

  const stats = useMemo(
    () => [
      { label: "Testing", val: studentStats.ongoing, bg: EG.amberSoft, fg: EG.amber },
      { label: "Live", val: exams.filter((e) => e.isLive).length, bg: EG.dangerSoft, fg: EG.danger },
      { label: "Ready", val: studentStats.ready, bg: EG.successSoft, fg: EG.success },
      { label: "Total", val: studentStats.totalRecords, bg: EG.pill, fg: EG.primary },
    ],
    [exams, studentStats]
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
        <LinearGradient colors={EG.heroGradient} style={[es.hero, es.rowBetween]}>
          <View style={es.row}>
            <MaterialIcons name="security" size={20} color={EG.white} />
            <Text style={styles.heroTitle}>Exam Console</Text>
          </View>
          <TouchableOpacity
            style={styles.newBtn}
            onPress={() => navigation.navigate("AdminCreateExam")}
            activeOpacity={0.85}
          >
            <MaterialIcons name="add" size={16} color={EG.primary} />
            <Text style={styles.newBtnText}>New Exam</Text>
          </TouchableOpacity>
        </LinearGradient>

        <View style={styles.statsRow}>
          {stats.map((item) => (
            <View key={item.label} style={[es.card, styles.statCard, { backgroundColor: item.bg }]}>
              <Text style={[styles.statNum, { color: item.fg }]}>{item.val}</Text>
              <Text style={[styles.statLbl, { color: item.fg }]}>{item.label}</Text>
            </View>
          ))}
        </View>

        <View style={{ gap: 12 }}>
          {exams.length > 0 ? (
            exams.map((e) => (
              <View key={e.id} style={es.card}>
                <View style={[es.rowBetween, { marginBottom: 10 }]}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={es.title} numberOfLines={1}>
                      {e.title}
                    </Text>
                    <TouchableOpacity onPress={() => deleteExam(e.id)} activeOpacity={0.75}>
                      <Text style={styles.delText}>DELETE PERMANENTLY</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.coursePill}>
                    <Text style={styles.coursePillText}>{normalizeExamCourse(e.course)}</Text>
                  </View>
                </View>

                <View style={[es.rowBetween, styles.midBar]}>
                  <View style={es.row}>
                    <MaterialIcons name="schedule" size={14} color={EG.sky} />
                    <Text style={[es.sub, { marginLeft: 4 }]}>
                      {e.startTime} • {e.duration} Hrs
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.livePill, e.isLive && { backgroundColor: EG.dangerSoft }]}
                    onPress={() => toggleExamLive(e.id, e.isLive)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.liveText, { color: e.isLive ? EG.danger : EG.sub }]}>
                      {e.isLive ? "● LIVE NOW" : "GO LIVE"}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.actionRow}>
                  {[
                    { label: "Questions", icon: "edit", color: EG.primary, route: "AdminAddQuestions" },
                    { label: "Permit", icon: "person-add", color: EG.ink, route: "AdminAssignExam" },
                    { label: "Results", icon: "assessment", color: EG.success, route: "AdminCompletedExams" },
                  ].map((act) => (
                    <TouchableOpacity
                      key={act.label}
                      style={styles.miniBtn}
                      onPress={() => navigation.navigate(act.route, { examId: e.id })}
                      activeOpacity={0.8}
                    >
                      <MaterialIcons name={act.icon} size={15} color={act.color} />
                      <Text style={styles.miniBtnText}>{act.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))
          ) : (
            <Text style={es.empty}>No Exam Papers Found</Text>
          )}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  heroTitle: { fontSize: 16, fontWeight: "900", color: EG.white, marginLeft: 8 },
  newBtn: {
    backgroundColor: EG.white,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    gap: 2,
  },
  newBtnText: { color: EG.primary, fontSize: 11, fontWeight: "900" },
  statsRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  statCard: { flex: 1, paddingVertical: 10, paddingHorizontal: 6, alignItems: "center" },
  statNum: { fontSize: 16, fontWeight: "900" },
  statLbl: { fontSize: 8.5, fontWeight: "800", textTransform: "uppercase", marginTop: 1 },
  delText: { fontSize: 9, fontWeight: "800", color: EG.danger, marginTop: 2 },
  coursePill: { backgroundColor: EG.pill, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  coursePillText: { fontSize: 9.5, fontWeight: "900", color: EG.primary },
  midBar: { backgroundColor: EG.tint, borderRadius: 12, padding: 8, marginBottom: 10 },
  livePill: { backgroundColor: EG.white, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  liveText: { fontSize: 10, fontWeight: "900" },
  actionRow: { flexDirection: "row", gap: 8 },
  miniBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: EG.tint,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
  },
  miniBtnText: { fontSize: 10, fontWeight: "800", color: EG.ink },
});