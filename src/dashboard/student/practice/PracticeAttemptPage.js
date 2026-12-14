// src/dashboard/student/practice/PracticeAttemptPage.js
import React, { useEffect, useState, useCallback, useRef, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  AppState,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import Svg, { Circle } from "react-native-svg";
import { db, auth } from "../../../services/firebase";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  onSnapshot,
} from "firebase/firestore";
import { PG, practiceStyles as ps } from "./practiceTheme";

const QuestionProgressPie = ({ current, total }) => {
  const size = 28;
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.max(0, Math.min(1, current / total)) : 0;
  const dashOffset = circumference * (1 - ratio);

  return (
    <Svg width={size} height={size}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={PG.pill}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={PG.primary}
        strokeWidth={strokeWidth}
        strokeDasharray={`${circumference} ${circumference}`}
        strokeDashoffset={dashOffset}
        strokeLinecap="round"
        fill="none"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </Svg>
  );
};

export default function PracticeAttemptPage({ route, navigation }) {
  const { testId } = route.params;
  const [questions, setQuestions] = useState([]);
  const [testInfo, setTestInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);

  const timerRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);
  const isSubmittingRef = useRef(false);
  const startedRef = useRef(false);

  const submitTest = useCallback(
    async (reason = "Manual") => {
      if (isSubmittingRef.current) return;
      isSubmittingRef.current = true;
      setIsSubmitting(true);
      if (timerRef.current) clearInterval(timerRef.current);

      try {
        let score = 0;
        const details = questions.map((q) => {
          const isCorrect = answers[q.id] === q.correct;
          if (isCorrect) score++;
          return {
            question: q.question,
            options: q.options,
            correctOption: q.correct,
            selectedOption: answers[q.id] ?? null,
            isCorrect,
          };
        });

        const user = auth.currentUser;
        if (!user?.email) return;
        const email = user.email.toLowerCase().trim();

        await setDoc(
          doc(db, "practiceResults", `${email}_${testId}`),
          {
            testTitle: testInfo?.title || "Practice Test",
            score,
            totalQuestions: questions.length,
            status: "Completed",
            percentage:
              questions.length > 0
                ? Number(((score / questions.length) * 100).toFixed(2))
                : 0,
            submittedAt: serverTimestamp(),
            fullDetails: details,
            submitReason: reason,
          },
          { merge: true }
        );

        if (reason === "Cheating") {
          Alert.alert(
            "Test Submitted",
            "Leaving or minimizing the app triggered automatic submission."
          );
        } else if (reason === "Timeout") {
          Alert.alert("Time Over", "Your test was submitted automatically.");
        }

        navigation.replace("PracticeMyResults", { testId });
      } catch {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        Alert.alert("Error", "Could not submit test. Please try again.");
      }
    },
    [answers, questions, testId, navigation, testInfo]
  );

  const totalCount = questions.length;
  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);

  const confirmSubmit = () => {
    const unanswered = totalCount - answeredCount;
    Alert.alert(
      "Finish & Submit Test?",
      unanswered > 0
        ? `${unanswered} question(s) are still unanswered. Submit now?`
        : "All questions reviewed. Ready to submit?",
      [
        { text: "Keep Reviewing", style: "cancel" },
        { text: "Submit Now", onPress: () => submitTest("Manual") },
      ]
    );
  };

  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      if (
        startedRef.current &&
        !isSubmittingRef.current &&
        appStateRef.current === "active" &&
        (nextState === "background" || nextState === "inactive")
      ) {
        submitTest("Cheating");
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, [submitTest]);

  useEffect(() => {
    if (timeLeft === null || isSubmitting) return;
    if (timeLeft <= 0) {
      submitTest("Timeout");
      return;
    }
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [timeLeft, isSubmitting, submitTest]);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user?.email) {
      navigation.replace("PracticeTestList");
      return undefined;
    }

    const email = user.email.toLowerCase().trim();
    const assignRef = doc(db, "practiceAssigned", `${email}_${testId}`);
    const resultRef = doc(db, "practiceResults", `${email}_${testId}`);

    const unsubAssign = onSnapshot(assignRef, (snap) => {
      if (!snap.exists() && !isSubmittingRef.current && startedRef.current) {
        Alert.alert("Access Revoked", "Your test access was disabled.");
        navigation.replace("PracticeTestList");
      }
    });

    const initTest = async () => {
      try {
        const rSnap = await getDoc(resultRef);
        if (rSnap.exists() && ["Completed", "Submitted"].includes(rSnap.data().status)) {
          Alert.alert("Already Submitted", "You have already completed this test.");
          navigation.replace("PracticeMyResults", { testId });
          return;
        }

        const [tDoc, sSnap] = await Promise.all([
          getDoc(doc(db, "practiceTests", testId)),
          getDoc(doc(db, "admissions", email)),
        ]);

        if (!tDoc.exists()) throw new Error("Test not found");
        const data = tDoc.data();
        setTestInfo(data);
        if (data.duration) setTimeLeft(Number(data.duration) * 60);

        const realName = sSnap.exists()
          ? sSnap.data().name
          : user.displayName || email.split("@")[0];

        await setDoc(
          resultRef,
          {
            testId,
            testTitle: data?.title || "Practice",
            studentEmail: email,
            studentName: realName,
            status: "Ongoing",
            startedAt: serverTimestamp(),
          },
          { merge: true }
        );

        const qSnap = await getDocs(
          query(collection(db, "practiceQuestions"), where("testId", "==", testId))
        );
        const shuffled = qSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort(() => Math.random() - 0.5);

        setQuestions(shuffled);
        startedRef.current = true;
      } catch {
        navigation.replace("PracticeTestList");
      } finally {
        setLoading(false);
      }
    };

    initTest();
    return () => unsubAssign();
  }, [testId, navigation]);

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  };

  if (loading || isSubmitting) {
    return (
      <View style={ps.center}>
        <ActivityIndicator size="large" color={PG.primary} />
        <Text style={ps.centerText}>
          {isSubmitting ? "Submitting your test..." : "Loading test paper..."}
        </Text>
      </View>
    );
  }

  const currentQ = questions[currentIndex];
  if (!currentQ) {
    return (
      <View style={ps.center}>
        <MaterialIcons name="error-outline" size={32} color={PG.muted} />
        <Text style={ps.centerText}>No questions available in this test.</Text>
      </View>
    );
  }

  const stepNumber = currentIndex + 1;
  const counterLabel = `${stepNumber}/${totalCount}`;
  const isLast = currentIndex === totalCount - 1;
  const urgentTime = timeLeft !== null && timeLeft <= 60;
  const selectedOpt = answers[currentQ.id];

  const goToIndex = (nextIdx) =>
    setCurrentIndex(Math.max(0, Math.min(totalCount - 1, nextIdx)));

  const toggleAnswer = (optIdx) => {
    setAnswers((prev) => {
      if (prev[currentQ.id] === optIdx) {
        const copy = { ...prev };
        delete copy[currentQ.id];
        return copy;
      }
      return { ...prev, [currentQ.id]: optIdx };
    });
  };

  return (
    <View style={ps.flex1}>
      <View style={styles.header}>
        <View style={ps.rowBetween}>
          <View style={styles.titleBlock}>
            <Text style={styles.title} numberOfLines={2}>
              {testInfo?.title || "Practice Test"}
            </Text>
            <View style={styles.metaRow}>
              <View style={styles.doneDot} />
              <Text style={styles.meta}>
                {answeredCount}/{totalCount} answered
              </Text>
              {timeLeft !== null && (
                <Text style={[styles.timeInline, urgentTime && { color: PG.danger }]}>
                  • {formatTime(timeLeft)}
                </Text>
              )}
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => goToIndex(currentIndex + 1)}
            style={styles.stepPieBtn}
          >
            <QuestionProgressPie current={stepNumber} total={totalCount} />
            <Text style={styles.stepPieText}>{counterLabel}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={ps.transparentScroll}
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
      >
        <View style={ps.glassCard}>
          <View style={styles.qPill}>
            <Text style={styles.qTag}>QUESTION {counterLabel}</Text>
          </View>
          <Text style={styles.question}>{currentQ.question}</Text>
        </View>

        <View style={styles.options}>
          {(currentQ.options || []).map((opt, idx) => {
            const active = selectedOpt === idx;
            return (
              <TouchableOpacity
                key={idx}
                activeOpacity={0.82}
                onPress={() => toggleAnswer(idx)}
                style={[styles.option, active && styles.optionSelected]}
              >
                <View style={[styles.circleBadge, active && styles.circleSelected]}>
                  <Text style={[styles.circleLetter, active && { color: PG.white }]}>
                    {String.fromCharCode(65 + idx)}
                  </Text>
                </View>
                <Text style={styles.optionLabel}>{opt}</Text>
                {active && <MaterialIcons name="check-circle" size={19} color={PG.success} />}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          activeOpacity={0.8}
          disabled={currentIndex === 0}
          onPress={() => goToIndex(currentIndex - 1)}
          style={[styles.btn, styles.btnGhost, currentIndex === 0 && styles.btnDisabled]}
        >
          <MaterialIcons name="chevron-left" size={20} color={PG.primary} />
          <Text style={styles.btnGhostText}>Prev</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={isLast ? confirmSubmit : () => goToIndex(currentIndex + 1)}
          style={[styles.btn, { backgroundColor: isLast ? PG.success : PG.primary }]}
        >
          <Text style={styles.btnSolidText}>{isLast ? "Submit Test" : "Next"}</Text>
          <MaterialIcons
            name={isLast ? "check-circle-outline" : "chevron-right"}
            size={18}
            color={PG.white}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: PG.card,
    paddingTop: 60,
    paddingBottom: 14,
    paddingHorizontal: 14,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  titleBlock: { flex: 1, marginRight: 12 },
  title: { fontSize: 17.5, fontWeight: "900", color: PG.ink, lineHeight: 22 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4 },
  doneDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: PG.success },
  meta: { fontSize: 11.5, fontWeight: "700", color: PG.sub },
  timeInline: { fontSize: 11.5, fontWeight: "800", color: PG.primary },
  stepPieBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: PG.tint,
    paddingLeft: 6,
    paddingRight: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  stepPieText: { fontSize: 12, fontWeight: "800", color: PG.primary },
  body: { padding: 14, paddingBottom: 105, gap: 12 },
  qPill: {
    alignSelf: "flex-start",
    backgroundColor: PG.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  qTag: { fontSize: 10, fontWeight: "800", color: PG.primary, letterSpacing: 0.7 },
  question: { fontSize: 15.5, fontWeight: "700", color: PG.ink, lineHeight: 23 },
  options: { gap: 10 },
  option: {
    backgroundColor: PG.card,
    borderRadius: 16,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  optionSelected: { backgroundColor: PG.successSoft },
  circleBadge: {
    width: 30,
    height: 30,
    borderRadius: 999,
    backgroundColor: PG.pill,
    justifyContent: "center",
    alignItems: "center",
  },
  circleSelected: { backgroundColor: PG.success },
  circleLetter: { fontSize: 12, fontWeight: "800", color: PG.primary },
  optionLabel: { flex: 1, fontSize: 13.5, fontWeight: "700", color: PG.ink, lineHeight: 19 },
  footer: {
    backgroundColor: PG.card,
    flexDirection: "row",
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 24,
    gap: 10,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 4,
  },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  btnGhost: { backgroundColor: PG.pill },
  btnDisabled: { opacity: 0.45 },
  btnGhostText: { fontSize: 12.5, fontWeight: "800", color: PG.primary },
  btnSolidText: { fontSize: 12.5, fontWeight: "800", color: PG.white },
});