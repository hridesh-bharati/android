// src/dashboard/admin/examManagement/admin/pages/AdminCreateExam.js
import React, { useState } from "react";
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { useExam } from "../../context/ExamProvider";
import { EG, es, normalizeExamCourse } from "../../context/examTheme";

export default function AdminCreateExam({ navigation }) {
  const { courses, createExam } = useExam();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    course: "",
    date: "",
    startTime: "",
    duration: "1",
    totalMarks: "100",
    passingMarks: "33",
  });

  const setField = (key, val) => setFormData((prev) => ({ ...prev, [key]: val }));

  const calculateEndTime = (start, durationHrs) => {
    if (!start) return "";
    const [hours, minutes] = start.split(":").map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0);
    date.setMinutes(date.getMinutes() + durationHrs * 60);
    return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.course || !formData.date || !formData.startTime) {
      alert("Please fill all required fields!");
      return;
    }

    setLoading(true);
    const normalizedCourse = normalizeExamCourse(formData.course);
    const endTime = calculateEndTime(formData.startTime, parseFloat(formData.duration));

    const examId = await createExam({
      ...formData,
      course: normalizedCourse,
      endTime,
      duration: parseFloat(formData.duration),
      totalMarks: Number(formData.totalMarks),
      passingMarks: Number(formData.passingMarks),
      totalQuestions: 0,
      status: "Draft",
    });

    setLoading(false);
    if (examId) navigation.replace("AdminAddQuestions", { examId });
  };

  return (
    <LinearGradient colors={EG.pageGradient} style={es.flex1}>
      <ScrollView contentContainerStyle={es.scroll} showsVerticalScrollIndicator={false}>
        <View style={[es.card, es.row, { gap: 10, marginBottom: 14 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backPill} activeOpacity={0.75}>
            <MaterialIcons name="arrow-back" size={20} color={EG.ink} />
          </TouchableOpacity>
          <Text style={es.title}>Create New Paper</Text>
        </View>

        <View style={es.card}>
          <Text style={styles.label}>Exam Title *</Text>
          <TextInput
            style={es.input}
            placeholder="Ex: Final ADCAIT Exam"
            placeholderTextColor={EG.placeholder}
            onChangeText={(v) => setField("title", v)}
          />

          <Text style={styles.label}>Select Course *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 4 }}>
            {courses?.map((rawC) => {
              const c = normalizeExamCourse(rawC);
              const active = normalizeExamCourse(formData.course) === c;
              return (
                <TouchableOpacity
                  key={c}
                  style={[styles.chip, active && { backgroundColor: EG.primary }]}
                  onPress={() => setField("course", c)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.chipText, active && { color: EG.white }]}>{c}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {[
            { label: "Date *", key: "date", ph: "YYYY-MM-DD" },
            { label: "Start Time *", key: "startTime", ph: "HH:MM (24 hr format)" },
            { label: "Duration (Hrs)", key: "duration", def: "1", num: true },
            { label: "Passing Marks", key: "passingMarks", def: "33", num: true },
          ].map((f) => (
            <View key={f.key}>
              <Text style={styles.label}>{f.label}</Text>
              <TextInput
                style={es.input}
                placeholder={f.ph}
                defaultValue={f.def}
                keyboardType={f.num ? "numeric" : "default"}
                placeholderTextColor={EG.placeholder}
                onChangeText={(v) => setField(f.key, v)}
              />
            </View>
          ))}

          <TouchableOpacity style={[es.btn, { marginTop: 20 }]} onPress={handleSubmit} disabled={loading} activeOpacity={0.85}>
            {loading ? (
              <ActivityIndicator color={EG.white} />
            ) : (
              <Text style={es.btnText}>NEXT: ADD QUESTIONS</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  backPill: { width: 34, height: 34, borderRadius: 17, backgroundColor: EG.tint, justifyContent: "center", alignItems: "center" },
  label: { fontSize: 10, fontWeight: "800", color: EG.muted, textTransform: "uppercase", marginBottom: 5, marginTop: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: EG.tint, marginRight: 8 },
  chipText: { fontSize: 11, fontWeight: "800", color: EG.sub },
});