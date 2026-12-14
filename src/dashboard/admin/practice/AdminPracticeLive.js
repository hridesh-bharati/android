// src/dashboard/admin/practice/AdminPracticeLive.js
import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { db } from "../../../services/firebase";
import { collection, query, where, onSnapshot, doc, deleteDoc, getDoc } from "firebase/firestore";
import { APG, apStyles as ps } from "./adminPracticeTheme";

export default function AdminPracticeLive() {
  const [live, setLive] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "practiceResults"), where("status", "==", "Ongoing"));
    const unsub = onSnapshot(
      q,
      async (snap) => {
        const list = await Promise.all(
          snap.docs.map(async (d) => {
            const data = d.data();
            let photo = "";
            let regNo = "N/A";
            if (data.studentEmail) {
              const sSnap = await getDoc(
                doc(db, "admissions", data.studentEmail.toLowerCase().trim())
              );
              if (sSnap.exists()) {
                photo = sSnap.data().photoUrl || "";
                regNo = sSnap.data().regNo || "N/A";
              }
            }
            return {
              id: d.id,
              name: data.studentName || "Student",
              title: data.testTitle || "Test",
              photo,
              regNo,
            };
          })
        );
        setLive(list);
        setLoading(false);
      },
      () => setLoading(false)
    );

    return () => unsub();
  }, []);

  const handleKickStudent = (id) => {
    Alert.alert(
      "End Exam",
      "Are you sure you want to terminate this student's ongoing test session?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Terminate",
          style: "destructive",
          onPress: async () => {
            await deleteDoc(doc(db, "practiceResults", id));
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={ps.center}>
        <ActivityIndicator size="large" color={APG.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={ps.transparentScroll}
      contentContainerStyle={ps.pageScroll}
      showsVerticalScrollIndicator={false}
    >
      <View style={ps.rowBetween}>
        <Text style={styles.headerTitle}>Live Students</Text>
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveBadgeText}>{live.length} ACTIVE</Text>
        </View>
      </View>

      {live.length > 0 ? (
        <View style={styles.list}>
          {live.map((s) => (
            <View key={s.id} style={[ps.glassCard, styles.liveCard]}>
              <Image
                source={{
                  uri:
                    s.photo ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      s.name
                    )}&background=dbeafe&color=1d4ed8`,
                }}
                style={styles.avatar}
              />
              <View style={{ flex: 1, marginHorizontal: 10 }}>
                <Text style={styles.studentName} numberOfLines={1}>
                  {s.name}
                </Text>
                <Text style={styles.subText} numberOfLines={1}>
                  {s.regNo} • {s.title}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => handleKickStudent(s.id)}
                style={styles.terminateBtn}
                activeOpacity={0.75}
              >
                <MaterialIcons name="cancel" size={20} color={APG.danger} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ) : (
        <View style={[ps.glassCard, ps.emptyCard]}>
          <MaterialIcons
            name="personal-video"
            size={40}
            color={APG.sky}
            style={{ marginBottom: 8 }}
          />
          <Text style={ps.emptyTitle}>No Students Online</Text>
          <Text style={ps.emptySub}>No students are currently taking a live practice test.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  headerTitle: { fontSize: 16, fontWeight: "900", color: APG.ink, marginBottom: 14 },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: APG.dangerSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 14,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: APG.danger },
  liveBadgeText: { fontSize: 10, fontWeight: "900", color: APG.danger },
  list: { gap: 10 },
  liveCard: { flexDirection: "row", alignItems: "center", padding: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: APG.pill },
  studentName: { fontSize: 13, fontWeight: "900", color: APG.ink },
  subText: { fontSize: 10.5, fontWeight: "700", color: APG.muted, marginTop: 2 },
  terminateBtn: { backgroundColor: APG.dangerSoft, padding: 8, borderRadius: 999 },
});