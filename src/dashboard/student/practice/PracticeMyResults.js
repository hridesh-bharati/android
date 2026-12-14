// src/dashboard/student/practice/PracticeMyResults.js
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View, ScrollView, ActivityIndicator } from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { auth, db } from "../../../services/firebase";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { PG, practiceStyles as ps } from "./practiceTheme";

export default function PracticeMyResults({ route }) {
  const selectedTestId = route?.params?.testId;
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const user = auth.currentUser;

  useEffect(() => {
    if (!user?.email) {
      setLoading(false);
      return undefined;
    }
    const q = query(
      collection(db, "practiceResults"),
      where("studentEmail", "==", user.email.toLowerCase()),
      where("status", "==", "Completed")
    );

    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const sorted = data.sort(
        (a, b) => (b.submittedAt?.seconds || 0) - (a.submittedAt?.seconds || 0)
      );

      setResults(
        selectedTestId ? sorted.filter((item) => item.testId === selectedTestId) : sorted
      );
      setLoading(false);
    });

    return () => unsub();
  }, [selectedTestId, user?.email]);

  if (loading) {
    return (
      <View style={ps.center}>
        <ActivityIndicator size="large" color={PG.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={ps.transparentScroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={[ps.glassCard, styles.headerBar]}>
        <Text style={styles.headerTitle}>Practice Test Results</Text>
      </View>

      <View style={styles.list}>
        {results.length > 0 ? (
          results.map((r) => {
            const passed = parseFloat(r.percentage) >= 40;
            return (
              <View key={r.id} style={ps.glassCard}>
                <View style={styles.resultTop}>
                  <Text style={styles.testTitle} numberOfLines={1}>
                    {r.testTitle}
                  </Text>
                  <View
                    style={[
                      styles.pctBadge,
                      { backgroundColor: passed ? PG.successSoft : PG.dangerSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pctText,
                        { color: passed ? PG.success : PG.danger },
                      ]}
                    >
                      {r.percentage}%
                    </Text>
                  </View>
                </View>

                <Text style={styles.scoreText}>
                  Score: {r.score} / {r.totalQuestions}
                </Text>

                <View style={styles.breakdownBox}>
                  {r.fullDetails?.map((item, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.itemReview,
                        {
                          backgroundColor: item.isCorrect ? PG.successSoft : PG.dangerSoft,
                        },
                      ]}
                    >
                      <Text style={styles.reviewQ}>
                        {idx + 1}. {item.question}
                      </Text>
                      <Text style={styles.reviewAns}>
                        Your Choice:{" "}
                        <Text
                          style={{
                            fontWeight: "900",
                            color: item.isCorrect ? PG.success : PG.danger,
                          }}
                        >
                          {item.selectedOption !== null
                            ? item.options[item.selectedOption]
                            : "Not Answered"}
                        </Text>
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            );
          })
        ) : (
          <View style={[ps.glassCard, styles.emptyBox]}>
            <MaterialIcons name="assessment" size={40} color={PG.sky} style={{ marginBottom: 8 }} />
            <Text style={styles.emptyTitle}>No Practice Results Found</Text>
            <Text style={styles.emptySub}>
              Complete your assigned practice tests to view detailed performance analytics here.
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: 14, paddingTop: 60, paddingBottom: 105 },
  headerBar: { padding: 14, marginBottom: 14 },
  headerTitle: { fontSize: 14, fontWeight: "900", color: PG.ink, textTransform: "uppercase" },
  list: { gap: 12 },
  resultTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  testTitle: { fontSize: 13.5, fontWeight: "900", color: PG.ink, flex: 1, marginRight: 8 },
  pctBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  pctText: { fontSize: 10.5, fontWeight: "900" },
  scoreText: { fontSize: 11.5, fontWeight: "800", color: PG.primary, marginBottom: 10 },
  breakdownBox: { gap: 8, marginTop: 4 },
  itemReview: { padding: 10, borderRadius: 12 },
  reviewQ: { fontSize: 11.5, fontWeight: "800", color: PG.ink, marginBottom: 4 },
  reviewAns: { fontSize: 10.5, color: PG.sub, fontWeight: "700" },
  emptyBox: { padding: 36, alignItems: "center" },
  emptyTitle: { fontSize: 13.5, fontWeight: "900", color: PG.ink, marginBottom: 3 },
  emptySub: { fontSize: 11, color: PG.muted, textAlign: "center", fontWeight: "600" },
});