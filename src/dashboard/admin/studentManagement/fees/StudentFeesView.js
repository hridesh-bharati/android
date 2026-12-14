// src/dashboard/admin/studentManagement/fees/StudentFeesView.js
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View, ActivityIndicator } from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "../../../../services/firebase";
import { FEE_GLASS } from "./FeeServices";

export default function StudentFeesView({ studentId }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!studentId) {
      setLoading(false);
      return;
    }
    const targetId = studentId.toLowerCase().trim();
    let fallbackUnsub = null;

    const q = query(collection(db, "admissions", targetId, "payments"), orderBy("date", "desc"));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setPayments(list);
        setLoading(false);
      },
      () => {
        const fallbackQuery = query(collection(db, "admissions", targetId, "payments"));
        fallbackUnsub = onSnapshot(fallbackQuery, (fallbackSnap) => {
          const list = fallbackSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
          list.reverse();
          setPayments(list);
          setLoading(false);
        });
      }
    );

    return () => {
      unsub();
      if (fallbackUnsub) fallbackUnsub();
    };
  }, [studentId]);

  const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" color={FEE_GLASS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.alertBox}>
        <MaterialIcons name="verified" size={18} color={FEE_GLASS.success} style={{ marginRight: 6 }} />
        <Text style={styles.alertText}>Total Paid : ₹{totalPaid}</Text>
      </View>

      <View style={styles.tableCard}>
        <View style={styles.tableHeaderRow}>
          <Text style={[styles.th, { flex: 1.2 }]}>Date</Text>
          <Text style={[styles.th, { flex: 1.5 }]}>Type</Text>
          <Text style={[styles.th, { flex: 1, textAlign: "right" }]}>Amount</Text>
          <Text style={[styles.th, { flex: 1, textAlign: "right" }]}>Mode</Text>
        </View>

        {payments.length > 0 ? (
          payments.map((p) => {
            const dateStr = p.date?.seconds
              ? new Date(p.date.seconds * 1000).toLocaleDateString()
              : p.date || p.depositDate || "—";

            return (
              <View key={p.id} style={styles.tableRow}>
                <Text style={[styles.td, { flex: 1.2, color: FEE_GLASS.muted }]}>{dateStr}</Text>
                <Text
                  style={[styles.td, { flex: 1.5, fontWeight: "700", color: FEE_GLASS.ink }]}
                  numberOfLines={1}
                >
                  {p.type || p.note || "Fee"}
                </Text>
                <Text
                  style={[
                    styles.td,
                    { flex: 1, textAlign: "right", fontWeight: "800", color: FEE_GLASS.success },
                  ]}
                >
                  ₹{p.amount}
                </Text>
                <Text
                  style={[
                    styles.td,
                    { flex: 1, textAlign: "right", color: FEE_GLASS.sub, fontWeight: "600" },
                  ]}
                  numberOfLines={1}
                >
                  {p.mode || p.method || "Cash"}
                </Text>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No financial records found.</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 12 },
  center: { padding: 20, alignItems: "center" },
  alertBox: {
    backgroundColor: FEE_GLASS.successSoft,
    borderRadius: 16,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  alertText: { fontSize: 13, fontWeight: "800", color: FEE_GLASS.success },
  tableCard: {
    backgroundColor: FEE_GLASS.card,
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: FEE_GLASS.tint,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  th: { fontSize: 10, fontWeight: "800", color: FEE_GLASS.primary, textTransform: "uppercase" },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  td: { fontSize: 12 },
  emptyBox: { padding: 20, alignItems: "center" },
  emptyText: { fontSize: 12, color: FEE_GLASS.placeholder, fontWeight: "600" },
});