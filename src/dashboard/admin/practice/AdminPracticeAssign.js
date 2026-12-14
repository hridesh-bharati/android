// src/dashboard/admin/practice/AdminPracticeAssign.js
import React, { useEffect, useState, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Image,
  Switch,
  ActivityIndicator,
} from "react-native";
import { db } from "../../../services/firebase";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  query,
  where,
} from "firebase/firestore";
import { APG, apStyles as ps } from "./adminPracticeTheme";

export default function AdminPracticeAssign({ route }) {
  const { testId } = route.params;
  const [students, setStudents] = useState([]);
  const [assignedMap, setAssignedMap] = useState({});
  const [testTitle, setTestTitle] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDoc(doc(db, "practiceTests", testId))
      .then((s) => s.exists() && setTestTitle(s.data().title))
      .catch(() => {});

    getDocs(collection(db, "admissions"))
      .then((snap) => {
        setStudents(
          snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((s) => s.email && s.status !== "pending")
        );
        setLoading(false);
      })
      .catch(() => setLoading(false));

    const unsub = onSnapshot(
      query(collection(db, "practiceAssigned"), where("testId", "==", testId)),
      (snap) => {
        const map = {};
        snap.forEach((d) => {
          const email = d.data().studentId?.toLowerCase().trim();
          if (email) map[email] = true;
        });
        setAssignedMap(map);
      }
    );

    return () => unsub();
  }, [testId]);

  const toggleAccess = async (s) => {
    const email = s.email?.toLowerCase().trim();
    if (!email) return;
    const docId = `${email}_${testId}`;
    try {
      if (assignedMap[email]) {
        await deleteDoc(doc(db, "practiceAssigned", docId));
        await deleteDoc(doc(db, "practiceResults", docId));
      } else {
        await setDoc(doc(db, "practiceAssigned", docId), {
          studentId: email,
          testId,
          name: s.name || "",
          regNo: s.regNo || "",
          assignedAt: serverTimestamp(),
        });
      }
    } catch {}
  };

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.regNo?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q)
    );
  }, [students, searchTerm]);

  if (loading) {
    return (
      <View style={ps.center}>
        <ActivityIndicator size="large" color={APG.primary} />
      </View>
    );
  }

  return (
    <View style={ps.flex1}>
      <ScrollView
        style={ps.transparentScroll}
        contentContainerStyle={ps.pageScroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={[ps.glassCard, styles.headerCard]}>
          <Text style={styles.testTitleHeader} numberOfLines={1}>
            {testTitle || "Assign Practice Test"}
          </Text>
          <Text style={styles.testSubHeader}>Toggle student test access below</Text>
          <TextInput
            style={ps.input}
            placeholder="Search by name, reg no or email..."
            placeholderTextColor={APG.placeholder}
            value={searchTerm}
            onChangeText={setSearchTerm}
          />
        </View>

        <View style={styles.list}>
          {filtered.map((s) => {
            const emailKey = s.email?.toLowerCase().trim();
            const isOn = !!assignedMap[emailKey];
            return (
              <View key={s.id} style={[ps.glassCard, styles.studentItem]}>
                <Image
                  source={{
                    uri:
                      s.photoUrl ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(
                        s.name || "S"
                      )}&background=dbeafe&color=1d4ed8`,
                  }}
                  style={styles.avatar}
                />
                <View style={{ flex: 1, marginHorizontal: 10 }}>
                  <Text style={styles.studentName} numberOfLines={1}>
                    {s.name}
                  </Text>
                  <Text style={styles.regText} numberOfLines={1}>
                    {s.regNo || "N/A"} • {s.email}
                  </Text>
                </View>
                <Switch
                  value={isOn}
                  onValueChange={() => toggleAccess(s)}
                  trackColor={{ false: APG.tab, true: APG.pill }}
                  thumbColor={isOn ? APG.primary : APG.placeholder}
                />
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerCard: { marginBottom: 14 },
  testTitleHeader: { fontSize: 15.5, fontWeight: "900", color: APG.primary, textAlign: "center" },
  testSubHeader: {
    fontSize: 11,
    fontWeight: "700",
    color: APG.muted,
    textAlign: "center",
    marginTop: 2,
    marginBottom: 12,
  },
  list: { gap: 10 },
  studentItem: { flexDirection: "row", alignItems: "center", padding: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: APG.pill },
  studentName: { fontSize: 13, fontWeight: "900", color: APG.ink },
  regText: { fontSize: 10.5, fontWeight: "700", color: APG.muted, marginTop: 2 },
});