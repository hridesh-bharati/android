// src/dashboard/student/certificate/CertificateScreen.js
import React, { useEffect, useState, useMemo } from "react";
import { StyleSheet, Text, View, ScrollView, ActivityIndicator } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { auth, db } from "../../../services/firebase";
import { doc, onSnapshot, collection, query, orderBy } from "firebase/firestore";
import { getFeeLogic } from "../../admin/studentManagement/fees/FeeServices";
import StudentCertificate from "./StudentCertificate";

const NoticeBox = ({ icon, color, bg, title, body, note, noteColor = "#64748b" }) => (
  <View style={styles.container}>
    <View style={styles.card}>
      <View style={[styles.iconCircle, { backgroundColor: bg }]}>
        <MaterialIcons name={icon} size={34} color={color} />
      </View>
      <Text style={[styles.title, { color }]}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {note ? <Text style={[styles.note, { color: noteColor }]}>{note}</Text> : null}
    </View>
  </View>
);

export default function CertificateScreen({ route, navigation }) {
  const [student, setStudent] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const user = auth.currentUser;
    if (!user || !user.email) {
      setError("User session not found. Please login again.");
      setLoading(false);
      return;
    }

    const emailId = String(user.email).toLowerCase().trim();
    let gotStudent = false;
    let gotPayments = false;

    const finishInitialLoad = () => {
      if (gotStudent && gotPayments) setLoading(false);
    };

    const unsubStudent = onSnapshot(
      doc(db, "admissions", emailId),
      (snap) => {
        gotStudent = true;
        if (snap.exists()) {
          setStudent({ id: snap.id, ...snap.data() });
          setError("");
        } else {
          setStudent(null);
          setError("No admission record found.");
        }
        finishInitialLoad();
      },
      (err) => {
        gotStudent = true;
        setError(err?.message || "Unable to verify student details.");
        finishInitialLoad();
      }
    );

    const unsubPayments = onSnapshot(
      query(collection(db, "admissions", emailId, "payments"), orderBy("date", "desc")),
      (snap) => {
        gotPayments = true;
        setPayments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        finishInitialLoad();
      },
      () => {
        gotPayments = true;
        setPayments([]);
        finishInitialLoad();
      }
    );

    return () => {
      unsubStudent();
      unsubPayments();
    };
  }, []);

  const balance = useMemo(() => {
    if (!student) return 0;
    try {
      const summary = getFeeLogic(student.course, payments) || { balance: 0 };
      return Number(summary.balance || 0);
    } catch (_) {
      return 0;
    }
  }, [student, payments]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text style={styles.loadingText}>Verifying Records...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{String(error)}</Text>
      </View>
    );
  }

  if (!student) return null;

  if (student.certificateDisabled) {
    return (
      <NoticeBox
        icon="lock"
        color="#ef4444"
        bg="#fef2f2"
        title="ACCESS RESTRICTED"
        body={`Certificate access for ${String(student.name || "Student")} is disabled by admin.`}
      />
    );
  }

  const status = String(student.status || "").trim().toLowerCase();

  if (balance > 0 && status !== "done") {
    return (
      <NoticeBox
        icon="warning"
        color="#ef4444"
        bg="#fef2f2"
        title="FEE DUES PENDING"
        body={`Access for ${String(student.name || "Student")} is locked due to pending balance.`}
        note={`Pending Amount: ₹${balance}`}
        noteColor="#dc2626"
      />
    );
  }

  if (status !== "done") {
    return (
      <NoticeBox
        icon="schedule"
        color="#d97706"
        bg="#fffbeb"
        title="VERIFICATION PENDING"
        body={`Final certification for ${String(student.name || "Student")} is under review.`}
      />
    );
  }

  if (typeof StudentCertificate !== "function") {
    return (
      <NoticeBox
        icon="error-outline"
        color="#ef4444"
        bg="#fef2f2"
        title="Certificate Component Error"
        body="StudentCertificate is not exported properly for React Native."
      />
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <StudentCertificate student={student} navigation={navigation} route={route} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", padding: 16, backgroundColor: "#f8fafc" },
  scroll: { flexGrow: 1, padding: 16, backgroundColor: "#f8fafc" },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#f8fafc", padding: 16 },
  loadingText: { marginTop: 10, fontSize: 12, fontWeight: "700", color: "#64748b" },
  errorText: { fontSize: 13, fontWeight: "800", color: "#ef4444", textAlign: "center" },
  card: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  iconCircle: { width: 64, height: 64, borderRadius: 32, justifyContent: "center", alignItems: "center", marginBottom: 12 },
  title: { fontSize: 17, fontWeight: "900", textAlign: "center", marginBottom: 6 },
  body: { fontSize: 12, color: "#64748b", textAlign: "center", fontWeight: "600", lineHeight: 18 },
  note: { fontSize: 13, fontWeight: "900", textAlign: "center", marginTop: 10 },
});