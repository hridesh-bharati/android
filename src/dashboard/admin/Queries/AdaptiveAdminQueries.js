// src/dashboard/admin/Queries/AdaptiveAdminQueries.js
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { db } from "../../../services/firebase";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
} from "firebase/firestore";

const C = {
  primary: "#1a73e8",
  primarySoft: "#e8f0fe",
  dark: "#1f2937",
  white: "#ffffff",
  gray: "#5f6368",
  success: "#1e8e3e",
  successBg: "#e6f4ea",
  danger: "#d93025",
  dangerBg: "#fce8e6",
  warning: "#e37400",
  warningBg: "#fef7e0",
};

const isSameDay = (a, b) =>
  a &&
  b &&
  a.getDate() === b.getDate() &&
  a.getMonth() === b.getMonth() &&
  a.getFullYear() === b.getFullYear();

export default function AdaptiveAdminQueries() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [deleteId, setDeleteId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "studentQueries"), orderBy("timestamp", "desc"));
    return onSnapshot(
      q,
      (snapshot) => {
        setData(
          snapshot.docs.map((item) => {
            const itemData = item.data();
            return {
              id: item.id,
              ...itemData,
              dt: itemData.timestamp?.toDate ? itemData.timestamp.toDate() : null,
            };
          })
        );
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, []);

  const counts = useMemo(() => {
    const today = new Date();
    let newC = 0,
      solvedC = 0,
      todayC = 0;
    for (const item of data) {
      if (item.status === "reviewed") solvedC++;
      else newC++;
      if (isSameDay(item.dt, today)) todayC++;
    }
    return { total: data.length, new: newC, solved: solvedC, today: todayC };
  }, [data]);

  const filteredData = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const today = new Date();
    return data.filter((item) => {
      if (filter === "new" && item.status === "reviewed") return false;
      if (filter === "solved" && item.status !== "reviewed") return false;
      if (filter === "today" && !isSameDay(item.dt, today)) return false;
      if (!keyword) return true;
      return (
        String(item.fullName || "").toLowerCase().includes(keyword) ||
        String(item.mobile || "").toLowerCase().includes(keyword) ||
        String(item.email || "").toLowerCase().includes(keyword) ||
        String(item.title || "").toLowerCase().includes(keyword) ||
        String(item.query || "").toLowerCase().includes(keyword)
      );
    });
  }, [data, filter, search]);

  const formatDate = (date) => {
    if (!date) return "Just now";
    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const handleToggle = async (item) => {
    try {
      await updateDoc(doc(db, "studentQueries", item.id), {
        status: item.status === "reviewed" ? "pending" : "reviewed",
      });
    } catch (_) {}
  };

  const handleRemove = async () => {
    if (!deleteId) return;
    try {
      setActionLoading(true);
      await deleteDoc(doc(db, "studentQueries", deleteId));
      setDeleteId(null);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCall = (mobile) => {
    if (mobile) Linking.openURL(`tel:${String(mobile).replace(/\s+/g, "")}`);
  };

  const handleWhatsApp = (mobile) => {
    if (!mobile) return;
    let phone = String(mobile).replace(/\D/g, "");
    if (phone.length === 10) phone = `91${phone}`;
    Linking.openURL(`https://wa.me/${phone}`);
  };

  if (loading) {
    return (
      <LinearGradient colors={["#dbeafe", "#eff6ff"]} style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
      </LinearGradient>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <LinearGradient colors={["#dbeafe", "#eff6ff", "#f8fafc"]} style={styles.page}>
        <FlatList
          data={filteredData}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View>
              <LinearGradient
                colors={["#0d47a1", "#1976d2", "#42a5f5"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.row, styles.card, styles.header]}
              >
                <View style={styles.flex}>
                  <Text style={styles.title}>Student Queries</Text>
                  <Text style={styles.sub}>Manage support requests live</Text>
                </View>
                <View style={styles.iconBox}>
                  <MaterialIcons name="support-agent" size={22} color={C.white} />
                </View>
              </LinearGradient>

              <View style={[styles.row, styles.card, styles.search]}>
                <MaterialIcons name="search" size={20} color={C.primary} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search name, mobile, email..."
                  placeholderTextColor={C.gray}
                  style={styles.input}
                />
                {search.length > 0 && (
                  <Pressable onPress={() => setSearch("")}>
                    <MaterialIcons name="close" size={18} color={C.gray} />
                  </Pressable>
                )}
              </View>

              <View style={[styles.row, styles.gap8, styles.mb10]}>
                {[
                  { key: "all", label: "Total", val: counts.total, color: C.primary, bg: C.primarySoft },
                  { key: "new", label: "New", val: counts.new, color: C.danger, bg: C.dangerBg },
                  { key: "solved", label: "Solved", val: counts.solved, color: C.success, bg: C.successBg },
                  { key: "today", label: "Today", val: counts.today, color: C.warning, bg: C.warningBg },
                ].map((s) => (
                  <Pressable
                    key={s.key}
                    style={[styles.flex, styles.card, styles.stat, { backgroundColor: s.bg }]}
                    onPress={() => setFilter(s.key)}
                  >
                    <Text style={[styles.statNum, { color: s.color }]}>{s.val}</Text>
                    <Text style={styles.statLbl}>{s.label}</Text>
                  </Pressable>
                ))}
              </View>

              <View style={[styles.row, styles.card, styles.tabs]}>
                {["all", "new", "solved", "today"].map((key) => (
                  <Pressable
                    key={key}
                    style={[styles.flex, styles.tab, filter === key && styles.tabActive]}
                    onPress={() => setFilter(key)}
                  >
                    <Text style={[styles.tabTxt, filter === key && styles.tabTxtActive]}>
                      {key.toUpperCase()}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          }
          renderItem={({ item }) => {
            const solved = item.status === "reviewed";
            return (
              <View style={[styles.card, styles.qCard]}>
                <View style={[styles.row, styles.top]}>
                  <View style={styles.flex}>
                    <Text style={styles.name} numberOfLines={1}>
                      {item.fullName || "Anonymous"}
                    </Text>
                    <Text style={styles.time}>{formatDate(item.dt)}</Text>
                  </View>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: solved ? C.successBg : C.dangerBg },
                    ]}
                  >
                    <Text style={[styles.badgeTxt, { color: solved ? C.success : C.danger }]}>
                      {solved ? "SOLVED" : "NEW"}
                    </Text>
                  </View>
                </View>

                {(item.mobile || item.email) && (
                  <View style={[styles.row, styles.wrap, styles.gap6, styles.mb6]}>
                    {item.mobile ? (
                      <Pressable onPress={() => handleCall(item.mobile)} style={[styles.row, styles.chip]}>
                        <MaterialIcons name="phone" size={14} color={C.primary} />
                        <Text style={[styles.chipTxt, { color: C.primary }]}>{item.mobile}</Text>
                      </Pressable>
                    ) : null}
                    {item.email ? (
                      <View style={[styles.row, styles.chip]}>
                        <MaterialIcons name="email" size={14} color={C.gray} />
                        <Text style={styles.chipTxt}>{item.email}</Text>
                      </View>
                    ) : null}
                  </View>
                )}

                <Text style={styles.subj} numberOfLines={1}>
                  {item.title || "Support Request"}
                </Text>
                <Text style={styles.msg} numberOfLines={3}>
                  {item.query || "No message provided."}
                </Text>

                <View style={[styles.row, styles.gap6, styles.actions]}>
                  {item.mobile ? (
                    <Pressable style={[styles.flex, styles.btn, styles.waBtn]} onPress={() => handleWhatsApp(item.mobile)}>
                      <MaterialIcons name="chat" size={15} color={C.success} />
                      <Text style={[styles.btnTxt, { color: C.success }]}>WhatsApp</Text>
                    </Pressable>
                  ) : null}

                  <Pressable style={[styles.flex, styles.btn, styles.stBtn]} onPress={() => handleToggle(item)}>
                    <MaterialIcons
                      name={solved ? "replay" : "check-circle"}
                      size={15}
                      color={solved ? C.warning : C.primary}
                    />
                    <Text style={[styles.btnTxt, { color: solved ? C.warning : C.primary }]}>
                      {solved ? "Reopen" : "Mark Solved"}
                    </Text>
                  </Pressable>

                  <Pressable style={[styles.btn, styles.delBtn]} onPress={() => setDeleteId(item.id)}>
                    <MaterialIcons name="delete-outline" size={18} color={C.danger} />
                  </Pressable>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={[styles.card, styles.empty]}>
              <MaterialIcons name="inbox" size={36} color={C.primary} />
              <Text style={styles.emptyTxt}>No Queries Found</Text>
            </View>
          }
        />
      </LinearGradient>

      <Modal visible={!!deleteId} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <MaterialIcons name="warning" size={28} color={C.danger} />
            <Text style={styles.modalTitle}>Delete Query</Text>
            <Text style={styles.modalSub}>Remove this query record permanently?</Text>
            <View style={[styles.row, styles.gap8, styles.full]}>
              <Pressable style={[styles.flex, styles.mBtn, styles.cancel]} onPress={() => setDeleteId(null)} disabled={actionLoading}>
                <Text style={[styles.mBtnTxt, { color: C.dark }]}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.flex, styles.mBtn, styles.confirm]} onPress={handleRemove} disabled={actionLoading}>
                {actionLoading ? (
                  <ActivityIndicator color={C.white} size="small" />
                ) : (
                  <Text style={[styles.mBtnTxt, { color: C.white }]}>Delete</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  full: { width: "100%" },
  page: { flex: 1, minHeight: "100%" },
  row: { flexDirection: "row", alignItems: "center" },
  wrap: { flexWrap: "wrap" },
  gap6: { gap: 6 },
  gap8: { gap: 8 },
  mb6: { marginBottom: 6 },
  mb10: { marginBottom: 10 },

  center: { flex: 1, minHeight: "100%", justifyContent: "center", alignItems: "center" },
  list: { flexGrow: 1, minHeight: "100%", paddingTop: 60, paddingHorizontal: 14, paddingBottom: 32 },

  card: { backgroundColor: C.white, borderRadius: 14, elevation: 2 },
  header: { justifyContent: "space-between", padding: 16, marginBottom: 10 },
  title: { fontSize: 17, fontWeight: "700", color: C.white },
  sub: { fontSize: 11, color: C.primarySoft },
  iconBox: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,0.22)", justifyContent: "center", alignItems: "center" },

  search: { paddingHorizontal: 12, height: 44, borderRadius: 22, marginBottom: 10 },
  input: { flex: 1, fontSize: 12, color: C.dark, paddingHorizontal: 8 },

  stat: { paddingVertical: 10, alignItems: "center", elevation: 1 },
  statNum: { fontSize: 16, fontWeight: "800" },
  statLbl: { fontSize: 10, fontWeight: "600", color: C.gray },

  tabs: { padding: 4, borderRadius: 20, marginBottom: 12, elevation: 1 },
  tab: { paddingVertical: 8, borderRadius: 16, alignItems: "center" },
  tabActive: { backgroundColor: C.primary },
  tabTxt: { fontSize: 10, fontWeight: "700", color: C.gray },
  tabTxtActive: { color: C.white },

  qCard: { padding: 14, marginBottom: 10 },
  top: { justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 },
  name: { fontSize: 14, fontWeight: "700", color: C.dark },
  time: { fontSize: 10, color: C.gray },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  badgeTxt: { fontSize: 9, fontWeight: "700" },

  chip: { backgroundColor: "#f1f5f9", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, gap: 4 },
  chipTxt: { fontSize: 10, fontWeight: "600", color: C.gray },

  subj: { fontSize: 13, fontWeight: "700", color: C.dark, marginBottom: 3 },
  msg: { fontSize: 11, color: C.gray, lineHeight: 16, marginBottom: 10 },

  actions: { marginTop: 4 },
  btn: { height: 36, borderRadius: 18, justifyContent: "center", alignItems: "center", flexDirection: "row", gap: 4 },
  btnTxt: { fontSize: 11, fontWeight: "700" },
  waBtn: { backgroundColor: C.successBg },
  stBtn: { backgroundColor: C.primarySoft },
  delBtn: { width: 36, backgroundColor: C.dangerBg },

  empty: { padding: 28, alignItems: "center" },
  emptyTxt: { fontSize: 13, fontWeight: "700", color: C.dark, marginTop: 6 },

  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", alignItems: "center", padding: 16 },
  modal: { width: "100%", maxWidth: 300, backgroundColor: C.white, borderRadius: 20, padding: 20, alignItems: "center", elevation: 6 },
  modalTitle: { fontSize: 16, fontWeight: "700", color: C.dark, marginTop: 6 },
  modalSub: { fontSize: 12, color: C.gray, textAlign: "center", marginVertical: 12 },
  mBtn: { height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center" },
  mBtnTxt: { fontSize: 12, fontWeight: "700" },
  cancel: { backgroundColor: "#f1f5f9" },
  confirm: { backgroundColor: C.danger },
});