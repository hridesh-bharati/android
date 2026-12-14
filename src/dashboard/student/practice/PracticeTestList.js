// src/dashboard/student/practice/PracticeTestList.js
import React, { useEffect, useState, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { auth, db } from "../../../services/firebase";
import { collection, doc, getDoc, onSnapshot, query, where } from "firebase/firestore";
import { PG, practiceStyles as ps } from "./practiceTheme";

export default function PracticeTestList({ navigation }) {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const user = auth.currentUser;

  useEffect(() => {
    const email = user?.email?.toLowerCase().trim();
    if (!email) {
      setLoading(false);
      return undefined;
    }

    const q = query(collection(db, "practiceAssigned"), where("studentId", "==", email));
    const unsub = onSnapshot(q, async (snap) => {
      setLoading(true);
      try {
        const list = await Promise.all(
          snap.docs.map(async (d) => {
            const tId = d.data().testId;
            if (!tId) return null;
            const [resSnap, tDoc] = await Promise.all([
              getDoc(doc(db, "practiceResults", `${email}_${tId}`)),
              getDoc(doc(db, "practiceTests", tId)),
            ]);
            const completed = resSnap.exists() && resSnap.data().status === "Completed";
            if (!tDoc.exists()) {
              return completed
                ? {
                    id: tId,
                    title: resSnap.data().testTitle || "Practice Test",
                    duration: "-",
                    completed: true,
                  }
                : null;
            }
            return { id: tId, ...tDoc.data(), completed };
          })
        );
        setTests(list.filter(Boolean));
      } catch {
        setTests([]);
      } finally {
        setLoading(false);
      }
    });
    return unsub;
  }, [user]);

  const completedCount = useMemo(() => tests.filter((t) => t.completed).length, [tests]);

  if (loading) {
    return (
      <View style={ps.center}>
        <ActivityIndicator size="large" color={PG.primary} />
        <Text style={ps.centerText}>Loading practice tests...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={ps.transparentScroll}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scroll}
    >
      <View style={ps.rowBetween}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Text style={styles.kicker}>STUDENT PORTAL</Text>
          <Text style={styles.h1}>Practice Tests</Text>
          <Text style={styles.sub}>Improve your score with regular practice.</Text>
        </View>
        <View style={ps.iconBadge}>
          <MaterialIcons name="quiz" size={24} color={PG.primary} />
        </View>
      </View>

      <LinearGradient
        colors={PG.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.summaryCard}
      >
        <View style={ps.rowBetween}>
          <View>
            <Text style={styles.sumLabel}>TOTAL ASSIGNED</Text>
            <Text style={styles.sumNum}>{tests.length}</Text>
            <Text style={styles.sumSub}>Practice tests available</Text>
          </View>
          <View style={styles.sumIcon}>
            <MaterialIcons name="assignment" size={24} color={PG.white} />
          </View>
        </View>

        <View style={styles.divider} />

        <View style={ps.rowBetween}>
          <View style={ps.row}>
            <View style={[styles.dot, { backgroundColor: "#fde047" }]} />
            <Text style={styles.sumStat}>Pending: {tests.length - completedCount}</Text>
          </View>
          <View style={ps.row}>
            <View style={[styles.dot, { backgroundColor: "#6ee7b7" }]} />
            <Text style={styles.sumStat}>Completed: {completedCount}</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={[ps.rowBetween, { marginBottom: 12 }]}>
        <View>
          <Text style={styles.h2}>Your Practice Tests</Text>
          <Text style={styles.sub}>Select a test to get started</Text>
        </View>
        <View style={styles.countPill}>
          <Text style={styles.countPillText}>{tests.length} TESTS</Text>
        </View>
      </View>

      {tests.length ? (
        <View style={{ gap: 12 }}>
          {tests.map((t, i) => {
            const done = Boolean(t.completed);
            return (
              <View key={t.id} style={ps.glassCard}>
                <View style={ps.row}>
                  <View
                    style={[
                      styles.testIcon,
                      { backgroundColor: done ? PG.successSoft : PG.pill },
                    ]}
                  >
                    <MaterialIcons
                      name={done ? "task-alt" : "quiz"}
                      size={22}
                      color={done ? PG.success : PG.primary}
                    />
                  </View>

                  <View style={{ flex: 1, marginHorizontal: 10 }}>
                    <Text style={styles.idx}>TEST {String(i + 1).padStart(2, "0")}</Text>
                    <Text style={styles.title} numberOfLines={2}>
                      {t.title || "Untitled Practice Test"}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: done ? PG.successSoft : PG.amberSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        { color: done ? PG.success : PG.amber },
                      ]}
                    >
                      {done ? "DONE" : "NEW"}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardDivider} />

                <View style={[ps.rowBetween, { marginBottom: 12 }]}>
                  <View style={ps.row}>
                    <MaterialIcons name="schedule" size={15} color={PG.muted} />
                    <Text style={styles.meta}> {t.duration || 15} Minutes</Text>
                  </View>
                  <View style={ps.row}>
                    <MaterialIcons
                      name="verified-user"
                      size={15}
                      color={done ? PG.success : PG.amber}
                    />
                    <Text
                      style={[
                        styles.meta,
                        { color: done ? PG.success : PG.amber },
                      ]}
                    >
                      {" "}
                      {done ? "Completed" : "Not Attempted"}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[
                    styles.actionBtn,
                    { backgroundColor: done ? PG.success : PG.primary },
                  ]}
                  onPress={() =>
                    navigation.navigate(done ? "PracticeMyResults" : "PracticeAttemptPage", {
                      testId: t.id,
                    })
                  }
                >
                  <MaterialIcons
                    name={done ? "visibility" : "play-circle-filled"}
                    size={18}
                    color={PG.white}
                  />
                  <Text style={styles.actionBtnText}>
                    {done ? "Review Practice Result" : "Start Practice Test"}
                  </Text>
                  <MaterialIcons name="arrow-forward" size={17} color={PG.white} />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={[ps.glassCard, styles.emptyCard]}>
          <View style={[ps.iconBadge, styles.emptyIcon]}>
            <MaterialIcons name="assignment-late" size={30} color={PG.primary} />
          </View>
          <Text style={styles.h2}>No Practice Tests Yet</Text>
          <Text style={[styles.sub, { textAlign: "center", marginTop: 6 }]}>
            Assigned tests will appear here once published by your instructor.
          </Text>
        </View>
      )}

      <View style={[ps.row, { justifyContent: "center", marginTop: 18, gap: 5 }]}>
        <MaterialIcons name="lightbulb-outline" size={15} color={PG.muted} />
        <Text style={styles.sub}>Practice regularly to improve your performance.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 14, paddingTop: 60, paddingBottom: 105 },
  kicker: { fontSize: 10, fontWeight: "800", color: PG.primary, letterSpacing: 1 },
  h1: { fontSize: 22, fontWeight: "900", color: PG.ink, marginTop: 2 },
  h2: { fontSize: 15, fontWeight: "800", color: PG.ink },
  sub: { fontSize: 11, color: PG.muted, marginTop: 2 },
  summaryCard: {
    borderRadius: 20,
    padding: 16,
    marginVertical: 16,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 4,
  },
  sumLabel: { color: "rgba(255,255,255,0.8)", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  sumNum: { fontSize: 32, fontWeight: "900", color: PG.white, marginTop: 2 },
  sumSub: { color: "rgba(255,255,255,0.82)", fontSize: 11 },
  sumIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  divider: { height: 1, backgroundColor: "rgba(255,255,255,0.22)", marginVertical: 14 },
  dot: { width: 7, height: 7, borderRadius: 4, marginRight: 6 },
  sumStat: { color: PG.white, fontSize: 11, fontWeight: "700" },
  countPill: {
    backgroundColor: PG.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  countPillText: { fontSize: 9.5, color: PG.primary, fontWeight: "900", letterSpacing: 0.5 },
  testIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
  },
  idx: { fontSize: 9, color: PG.sky, fontWeight: "900", letterSpacing: 0.8 },
  title: { fontSize: 13.5, fontWeight: "800", color: PG.ink, marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  statusBadgeText: { fontSize: 8.5, fontWeight: "900", letterSpacing: 0.5 },
  cardDivider: { height: 1, backgroundColor: PG.tint, marginVertical: 12 },
  meta: { color: PG.muted, fontSize: 10.5, fontWeight: "700" },
  actionBtn: {
    height: 42,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 14,
  },
  actionBtnText: { color: PG.white, fontSize: 11.5, fontWeight: "800", flex: 1, textAlign: "center" },
  emptyCard: { alignItems: "center", padding: 24 },
  emptyIcon: { width: 60, height: 60, borderRadius: 18, marginBottom: 12 },
});