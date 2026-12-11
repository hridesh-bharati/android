// src/components/RecentStudents.js
import React, { useEffect, useState, useContext } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../services/firebase";
import { AuthContext } from "../context/AuthContext";
import { useNavigation } from "@react-navigation/native";
import { navigationRef } from "../services/NavigationService";

const THEME = {
  primary: "#0284c7",
  navy: "#0F172A",
  white: "#FFFFFF",
  softBg: "#F8FAFC",
  lightBorder: "#EEF2F6",
  textDark: "#0F172A",
  textMuted: "#64748B",
  blueLight: "#E0F2FE",
  green: "#10B981",
  greenLight: "#ECFDF5",
  red: "#EF4444",
  amber: "#F59E0B",
};

export default function RecentStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, role } = useContext(AuthContext);
  const navigation = useNavigation();

  const isAdmin =
    role === "admin" || user?.email?.toLowerCase() === "hridesh027@gmail.com";

  useEffect(() => {
    const q = query(
      collection(db, "admissions"),
      orderBy("createdAt", "desc"),
      limit(8)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setStudents(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      },
      (err) => {
        console.error("Recent Students Sync Error:", err);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  if (loading || students.length === 0) return null;

  const goTo = (route, params) => {
    if (navigationRef.isReady()) {
      navigationRef.navigate(route, params);
    } else {
      navigation.navigate(route, params);
    }
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <View style={styles.titleBox}>
          <Text style={styles.headerTitle}>
            <Text style={styles.headerAccent}>Our </Text>New Members
          </Text>
          <Text style={styles.headerSub}>Recently joined Drishtee family</Text>
        </View>

        <TouchableOpacity
          style={styles.admissionBtn}
          activeOpacity={0.85}
          onPress={() => goTo("Admission")}
        >
          <MaterialIcons name="add" size={13} color={THEME.white} />
          <Text style={styles.admissionBtnText}>New Admission</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollRow}
      >
        {students.map((s) => {
          const name = s.name || s.fullName || "";
          const isMain = s.branch === "DIIT124" || s.branch === "Main";
          const branch = isMain ? "Main" : s.branch || "";

          return (
            <View key={s.id} style={styles.card}>
              <View style={styles.imgBox}>
                {s.photoUrl ? (
                  <Image
                    source={{ uri: s.photoUrl }}
                    style={styles.img}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.placeholder}>
                    <MaterialIcons name="person" size={34} color={THEME.textMuted} />
                  </View>
                )}

                {branch ? (
                  <View
                    style={[
                      styles.branchTag,
                      { backgroundColor: isMain ? THEME.primary : THEME.amber },
                    ]}
                  >
                    <Text style={styles.branchText}>{branch}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.body}>
                {name ? (
                  <View style={styles.nameRow}>
                    <MaterialIcons name="verified" size={12} color={THEME.primary} />
                    <Text style={styles.name} numberOfLines={1}>
                      {name}
                    </Text>
                  </View>
                ) : null}

                {s.course ? (
                  <View style={styles.courseTag}>
                    <Text style={styles.courseText} numberOfLines={1}>
                      {s.course}
                    </Text>
                  </View>
                ) : null}

                {isAdmin ? (
                  <TouchableOpacity
                    style={styles.profileBtn}
                    activeOpacity={0.85}
                    onPress={() => s.email && goTo("StudentProfile", { email: s.email })}
                  >
                    <Text style={styles.profileText}>View Profile</Text>
                    <MaterialIcons name="arrow-forward" size={11} color={THEME.white} />
                  </TouchableOpacity>
                ) : (
                  <View style={styles.verifiedPill}>
                    <MaterialCommunityIcons
                      name="shield-check"
                      size={11}
                      color={THEME.green}
                    />
                    <Text style={styles.verifiedText}>Verified Student</Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 18,
    paddingVertical: 8,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  titleBox: {
    flex: 1,
    paddingRight: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: THEME.navy,
  },
  headerAccent: {
    color: THEME.red,
  },
  headerSub: {
    fontSize: 11,
    color: THEME.textMuted,
    fontWeight: "600",
    marginTop: 2,
  },
  admissionBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.primary,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
    gap: 3,
  },
  admissionBtnText: {
    color: THEME.white,
    fontSize: 11,
    fontWeight: "800",
  },
  scrollRow: {
    paddingHorizontal: 16,
    gap: 12,
  },
  card: {
    width: 146,
    backgroundColor: THEME.softBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.lightBorder,
    overflow: "hidden",
  },
  imgBox: {
    height: 134,
    backgroundColor: "#EEF2F6",
    position: "relative",
  },
  img: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  branchTag: {
    position: "absolute",
    top: 8,
    right: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
  },
  branchText: {
    fontSize: 8.5,
    fontWeight: "900",
    color: THEME.white,
    textTransform: "uppercase",
  },
  body: {
    padding: 10,
    alignItems: "center",
    backgroundColor: THEME.white,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginBottom: 5,
  },
  name: {
    fontSize: 11.5,
    fontWeight: "800",
    color: THEME.textDark,
    flexShrink: 1,
  },
  courseTag: {
    backgroundColor: THEME.blueLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    marginBottom: 8,
    maxWidth: "100%",
  },
  courseText: {
    fontSize: 9.5,
    fontWeight: "700",
    color: THEME.primary,
  },
  profileBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    backgroundColor: THEME.primary,
    paddingVertical: 6,
    borderRadius: 9,
    gap: 4,
  },
  profileText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: THEME.white,
  },
  verifiedPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: THEME.greenLight,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 9,
    width: "100%",
  },
  verifiedText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: THEME.green,
  },
});