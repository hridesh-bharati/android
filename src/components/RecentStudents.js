// src/components/RecentStudents.js
import React, { useEffect, useState, useContext } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import Toast from "react-native-toast-message";
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  where,
  or,
  serverTimestamp,
} from "firebase/firestore";
import { db, auth } from "../services/firebase";
import { AuthContext } from "../context/AuthContext";
import { useNavigation } from "@react-navigation/native";
import { navigationRef } from "../services/NavigationService";

const C = {
  primary: "#4f46e5",
  primarySoft: "#eef2ff",
  shadowBlue: "#818cf8",
  sky: "#0284c7",
  navy: "#0f172a",
  white: "#ffffff",
  surface: "#f1f5f9",
  muted: "#64748b",
  red: "#ef4444",
  amber: "#f59e0b",
};

const notify = (type, text1, text2) => {
  Toast.show({
    type,
    text1,
    text2,
    position: "top",
    topOffset: (StatusBar.currentHeight || 24) + 8,
    visibilityTime: 2200,
  });
};

const pickName = (s = {}) =>
  [s.fullName, s.name, s.studentName, s.displayName]
    .find(
      (x) =>
        typeof x === "string" &&
        x.trim() &&
        x.trim().toLowerCase() !== "undefined"
    )
    ?.trim() || "Member";

const pickPhoto = (s = {}) =>
  [s.photoUrl, s.photoURL, s.photo, s.avatar, s.image]
    .find((x) => typeof x === "string" && x.trim())
    ?.trim() || "";

const getAvatar = (photo, name) =>
  photo ||
  `https://ui-avatars.com/api/?name=${encodeURIComponent(
    name || "U"
  )}&background=4f46e5&color=fff`;

const isPendingStatus = (s = {}) =>
  String(s.status || "")
    .trim()
    .toLowerCase() === "pending";

export default function RecentStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resolvedUids, setResolvedUids] = useState({});
  const [requestedUids, setRequestedUids] = useState({});
  const [followingUids, setFollowingUids] = useState({});
  const [busyKey, setBusyKey] = useState("");

  const { user, fullName, displayName, photoURL, userProfile } =
    useContext(AuthContext) || {};
  const navigation = useNavigation();

  const me = user || auth.currentUser;
  const myUid = me?.uid || "";
  const myEmail = (me?.email || "").trim().toLowerCase();
  const myName = pickName({
    fullName: userProfile?.fullName || fullName,
    name: userProfile?.name,
    displayName: displayName || me?.displayName,
  });
  const myPhoto = getAvatar(
    pickPhoto({
      photoURL,
      photoUrl:
        userProfile?.photoUrl || userProfile?.photoURL || me?.photoURL,
    }),
    myName
  );

  useEffect(() => {
    const q = query(
      collection(db, "admissions"),
      orderBy("createdAt", "desc"),
      limit(8)
    );
    return onSnapshot(
      q,
      (snap) => {
        setStudents(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, []);

  useEffect(() => {
    if (!myUid || students.length === 0) {
      setResolvedUids({});
      return;
    }

    let active = true;
    const map = {};

    students.forEach((s) => {
      const directUid = String(s.uid || s.userId || "").trim();
      if (directUid && directUid !== "—") {
        map[s.id] = directUid;
      }
    });

    const missing = students.filter((s) => !map[s.id]);
    if (!missing.length) {
      setResolvedUids(map);
      return;
    }

    Promise.all(
      missing.map(async (s) => {
        const em = String(s.email || s.studentEmail || "")
          .trim()
          .toLowerCase();
        const conds = [
          ...(em ? [where("email", "==", em)] : []),
          where("studentId", "==", s.id),
        ];
        try {
          const snap = await getDocs(
            query(collection(db, "users"), or(...conds))
          );
          if (!snap.empty) {
            const docSnap = snap.docs[0];
            map[s.id] = String(docSnap.data()?.uid || docSnap.id).trim();
          }
        } catch (_) {}
      })
    ).then(() => {
      if (active) setResolvedUids({ ...map });
    });

    return () => {
      active = false;
    };
  }, [myUid, students]);

  useEffect(() => {
    if (!myUid) {
      setFollowingUids({});
      return;
    }
    return onSnapshot(
      collection(db, "users", myUid, "following"),
      (snap) => {
        const next = {};
        snap.docs.forEach((d) => {
          const uid = String(d.data()?.uid || d.id || "").trim();
          if (uid) next[uid] = true;
        });
        setFollowingUids(next);
      },
      () => {}
    );
  }, [myUid]);

  const getTargetUid = (s) =>
    String(resolvedUids[s.id] || s.uid || s.userId || "").trim();

  useEffect(() => {
    if (!myUid || students.length === 0) {
      setRequestedUids({});
      return undefined;
    }

    const targetUids = Array.from(
      new Set(
        students
          .map((s) => getTargetUid(s))
          .filter((uid) => uid && uid !== myUid)
      )
    );

    if (!targetUids.length) {
      setRequestedUids({});
      return undefined;
    }

    const statusMap = {};
    const unsubs = targetUids.map((tUid) =>
      onSnapshot(
        doc(db, "users", tUid, "followRequests", myUid),
        (snap) => {
          if (snap.exists()) statusMap[tUid] = true;
          else delete statusMap[tUid];
          setRequestedUids({ ...statusMap });
        },
        () => {}
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [myUid, students, resolvedUids]);

  if (loading || students.length === 0) return null;

  const goTo = (route, params) => {
    if (navigationRef.isReady()) navigationRef.navigate(route, params);
    else navigation?.navigate?.(route, params);
  };

  const openProfile = (s) => {
    const tUid = getTargetUid(s);
    goTo("Profile", {
      email: s.email || s.studentEmail || "",
      studentId: s.id,
      ...(tUid ? { uid: tUid, userId: tUid } : {}),
    });
  };

  const isSameUser = (s) => {
    if (!me) return false;
    const tUid = getTargetUid(s);
    if (myUid && tUid && myUid === tUid) return true;
    const sEmail = String(s.email || s.studentEmail || "")
      .trim()
      .toLowerCase();
    return Boolean(myEmail && sEmail && myEmail === sEmail);
  };

  const handleToggleFollow = async (student) => {
    const name = pickName(student);
    const targetUid = getTargetUid(student);

    if (!myUid) {
      notify(
        "info",
        "Register / Login Required",
        "Please register or login to send follow request"
      );
      return;
    }

    if (!targetUid) {
      notify(
        "info",
        "Account Not Linked",
        `${name} has not linked account yet`
      );
      return;
    }

    if (targetUid === myUid || busyKey === student.id) return;

    const isFing = !!followingUids[targetUid];
    if (isFing) {
      openProfile(student);
      return;
    }

    const reqRef = doc(db, "users", targetUid, "followRequests", myUid);
    const isReq = !!requestedUids[targetUid];

    setBusyKey(student.id);
    setRequestedUids((prev) => {
      const next = { ...prev };
      if (isReq) delete next[targetUid];
      else next[targetUid] = true;
      return next;
    });

    try {
      if (isReq) {
        await deleteDoc(reqRef);
        notify(
          "error",
          "Request Cancelled",
          `Follow request cancelled for ${name}`
        );
      } else {
        await setDoc(reqRef, {
          uid: myUid,
          fromUid: myUid,
          fromEmail: me?.email || "",
          name: myName,
          fullName: myName,
          photoUrl: myPhoto,
          toStudentId: student.id,
          toUid: targetUid,
          toEmail: student.email || student.studentEmail || "",
          toName: name,
          status: "pending",
          createdAt: serverTimestamp(),
        });
        notify(
          "success",
          "Request Sent",
          `Follow request sent to ${name}`
        );
      }
    } catch (e) {
      setRequestedUids((prev) => {
        const next = { ...prev };
        if (isReq) next[targetUid] = true;
        else delete next[targetUid];
        return next;
      });
      notify(
        "error",
        "Action Failed",
        e?.message || "Could not update follow request"
      );
    } finally {
      setBusyKey("");
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.row, styles.headerRow]}>
        <View style={styles.titleBox}>
          <Text style={styles.headerTitle}>
            <Text style={{ color: C.red }}>Our </Text>New Members
          </Text>
          <Text style={styles.headerSub}>Recently joined Drishtee family</Text>
        </View>

        <TouchableOpacity
          style={[styles.center, styles.headerBtn]}
          activeOpacity={0.85}
          onPress={() => goTo("Admission")}
        >
          <MaterialIcons name="add" size={14} color={C.white} />
          <Text style={styles.btnText}>New Admission</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollRow}
      >
        {students.map((s) => {
          const name = pickName(s);
          const targetUid = getTargetUid(s);
          const isMain = s.branch === "DIIT124" || s.branch === "Main";
          const branch = isMain ? "Main" : s.branch || "";
          const pending = isPendingStatus(s);
          const isFing = !pending && !!(targetUid && followingUids[targetUid]);
          const isReq = !pending && !isFing && !!(targetUid && requestedUids[targetUid]);
          const isActiveState = isFing || isReq;
          const btnLabel = isFing
            ? "Following"
            : isReq
            ? "Requested"
            : "Follow";

          return (
            <View key={s.id} style={styles.card}>
              <TouchableOpacity
                style={styles.imgBox}
                activeOpacity={0.92}
                onPress={() => openProfile(s)}
              >
                {s.photoUrl ? (
                  <Image
                    source={{ uri: s.photoUrl }}
                    style={styles.img}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={[styles.center, styles.placeholder]}>
                    <MaterialIcons name="person" size={38} color={C.muted} />
                  </View>
                )}

                {branch ? (
                  <View
                    style={[
                      styles.pill,
                      styles.branchTag,
                      { backgroundColor: isMain ? C.sky : C.amber },
                    ]}
                  >
                    <Text style={styles.branchText}>{branch}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>

              <View style={[styles.center, styles.body]}>
                <TouchableOpacity
                  style={styles.profileArea}
                  activeOpacity={0.85}
                  onPress={() => openProfile(s)}
                >
                  <View style={[styles.center, styles.nameRow]}>
                    {pending ? (
                      <MaterialIcons name="verified" size={13} color={C.primary} />
                    ) : null}
                    <Text style={styles.name} numberOfLines={1}>
                      {name}
                    </Text>
                  </View>

                  {s.course ? (
                    <View style={[styles.pill, styles.courseTag]}>
                      <Text style={styles.courseText} numberOfLines={1}>
                        {s.course}
                      </Text>
                    </View>
                  ) : null}
                </TouchableOpacity>

                {!isSameUser(s) && (
                  pending ? (
                    <TouchableOpacity
                      style={[styles.center, styles.followBtn, styles.notVerifiedBtn]}
                      activeOpacity={0.85}
                      onPress={() => openProfile(s)}
                    >
                      <MaterialIcons name="info-outline" size={14} color={C.muted} />
                      <Text style={[styles.btnText, styles.notVerifiedTxt]}>
                        Not verified
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={[
                        styles.center,
                        styles.followBtn,
                        {
                          backgroundColor: isActiveState ? C.primarySoft : C.primary,
                          borderWidth: isActiveState ? 1 : 0,
                          borderColor: C.primary,
                        },
                      ]}
                      activeOpacity={0.85}
                      disabled={busyKey === s.id}
                      onPress={() => handleToggleFollow(s)}
                    >
                      <MaterialIcons
                        name={isActiveState ? "check" : "person-add"}
                        size={14}
                        color={isActiveState ? C.primary : C.white}
                      />
                      <Text
                        style={[
                          styles.btnText,
                          { color: isActiveState ? C.primary : C.white },
                        ]}
                      >
                        {btnLabel}
                      </Text>
                    </TouchableOpacity>
                  )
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
  container: { marginVertical: 14, paddingVertical: 14 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  center: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  headerRow: { paddingHorizontal: 16, marginBottom: 12 },
  titleBox: { flex: 1, paddingRight: 8 },
  headerTitle: { fontSize: 18, fontWeight: "900", color: C.navy },
  headerSub: { fontSize: 11, color: C.muted, fontWeight: "600", marginTop: 2 },
  headerBtn: {
    backgroundColor: C.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 4,
  },
  btnText: { color: C.white, fontSize: 11, fontWeight: "800" },
  scrollRow: { paddingHorizontal: 16, gap: 12 },
  card: {
    width: 156,
    backgroundColor: C.white,
    borderRadius: 12,
    marginBottom: 6,
    overflow: "hidden",
    elevation: 4,
    shadowColor: C.shadowBlue,
    ambientShadowColor: C.shadowBlue,
    spotShadowColor: C.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  imgBox: { height: 136, backgroundColor: C.surface, position: "relative" },
  img: { width: "100%", height: "100%" },
  placeholder: { flex: 1 },
  branchTag: { position: "absolute", top: 8, right: 8 },
  branchText: {
    fontSize: 8.5,
    fontWeight: "900",
    color: C.white,
    textTransform: "uppercase",
  },
  body: { flexDirection: "column", padding: 10 },
  profileArea: { width: "100%", alignItems: "center" },
  nameRow: { gap: 4, marginBottom: 5 },
  name: { fontSize: 12, fontWeight: "800", color: C.navy, flexShrink: 1 },
  courseTag: { backgroundColor: C.primarySoft, marginBottom: 9, maxWidth: "100%" },
  courseText: { fontSize: 10, fontWeight: "700", color: C.primary },
  followBtn: { width: "100%", paddingVertical: 7, borderRadius: 8, gap: 5 },
  notVerifiedBtn: { backgroundColor: C.surface, borderWidth: 1, borderColor: "#cbd5e1" },
  notVerifiedTxt: { color: C.muted },
});