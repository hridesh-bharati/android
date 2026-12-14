// src/dashboard/admin/studentManagement/fees/FeePage.js
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { doc, getDoc, collection, query, onSnapshot, orderBy } from "firebase/firestore";
import { db } from "../../../../services/firebase";
import { getFeeLogic, FEE_GLASS } from "./FeeServices";
import FeeSummaryCard from "./FeeSummaryCard";
import PaymentTable from "./PaymentTable";
import AddPaymentModal from "./AddPaymentModal";
import { goBack } from "../../../../services/NavigationService";

export default function FeePage({ route }) {
  const { email } = route?.params || {};
  const [payments, setPayments] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!email) {
      setLoading(false);
      return;
    }

    const emailId = String(email).toLowerCase().trim();
    let fallbackUnsub = null;

    const fetchStudent = async () => {
      try {
        const sDoc = await getDoc(doc(db, "admissions", emailId));
        if (sDoc.exists()) {
          setStudent({ id: sDoc.id, ...sDoc.data() });
        } else {
          setStudent(null);
        }
      } catch {
        setStudent(null);
      }
    };

    const paymentsRef = collection(db, "admissions", emailId, "payments");
    const orderedQuery = query(paymentsRef, orderBy("createdAt", "desc"));

    const unsub = onSnapshot(
      orderedQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setPayments(list);
        setLoading(false);
      },
      () => {
        const fallbackQuery = query(paymentsRef);
        fallbackUnsub = onSnapshot(
          fallbackQuery,
          (fallbackSnap) => {
            const list = fallbackSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
            list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
            setPayments(list);
            setLoading(false);
          },
          () => setLoading(false)
        );
      }
    );

    fetchStudent();

    return () => {
      unsub();
      if (fallbackUnsub) fallbackUnsub();
    };
  }, [email]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={FEE_GLASS.primary} />
      </View>
    );
  }

  if (!email) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>No student email provided</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => goBack()} activeOpacity={0.8}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const summary = getFeeLogic(student?.course, payments);

  return (
    <LinearGradient
      colors={FEE_GLASS.pageGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.flex1}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ padding: 16, paddingTop: 50, paddingBottom: 105 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => goBack()} style={styles.iconBtn} activeOpacity={0.75}>
            <MaterialIcons name="arrow-back" size={20} color={FEE_GLASS.ink} />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Fee Management</Text>
          <AddPaymentModal student={student} summary={summary} payments={payments} />
        </View>

        <FeeSummaryCard student={student} summary={summary} payments={payments} />
        <PaymentTable payments={payments} student={student} summary={summary} />
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  container: { flex: 1, backgroundColor: "transparent" },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    padding: 20,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  topBarTitle: { fontSize: 17, fontWeight: "800", color: FEE_GLASS.ink },
  iconBtn: {
    padding: 8,
    backgroundColor: FEE_GLASS.card,
    borderRadius: 999,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  errorText: { fontSize: 15, color: FEE_GLASS.danger, fontWeight: "700" },
  backButton: {
    marginTop: 14,
    backgroundColor: FEE_GLASS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
  },
  backButtonText: { color: FEE_GLASS.white, fontWeight: "700" },
});