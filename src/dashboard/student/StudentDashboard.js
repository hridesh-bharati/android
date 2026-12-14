// src/dashboard/student/StudentDashboard.js
import React, { useState, useEffect, useMemo } from "react";
import {
  StyleSheet, Text, View, ScrollView, TouchableOpacity,
  Image, ActivityIndicator, StatusBar, Alert,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { collection, query, orderBy, onSnapshot, doc } from "firebase/firestore";
import { db, auth } from "../../services/firebase";
import { printSingleReceipt, getFeeLogic } from "../admin/studentManagement/fees/FeeServices";
import AttendanceCard from "./AttendanceCard";
import Profile from "./Profile";
import CoursesScreen from "../../screens/CoursesScreen";
import StudentSidebar from "./StudentSidebar";
import { FONTS } from "../../constants/theme";

const C = {
  navy: "#004db1", navyMid: "#478eeb", white: "#ffffff", ink: "#1c1e21",
  muted: "#65676b", border: "#e2e8f0", badge: "#dbfedb", mint: "#007529",
  paid: "#16a34a", due: "#dc2626", online: "#22c55e", bgProfile: "#F0F2F5",
};

const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const StatBox = ({ label, value, color }) => (
  <View style={s.statBox}>
    <Text style={s.statLbl}>{label}</Text>
    <Text style={[s.statVal, color && { color }]}>{value}</Text>
  </View>
);

const FeeCard = ({ label, value, light = false, onPress }) => {
  const Box = onPress ? TouchableOpacity : View;
  return (
    <Box style={[s.pill, light && s.pillLight]} onPress={onPress}>
      <Text style={[s.pillLbl, light && { color: C.muted }]}>{label}</Text>
      <Text style={[s.pillVal, light && { color: C.navy }]}>{value}</Text>
    </Box>
  );
};

const TxRow = ({ p, i, onPrint }) => {
  const even = i % 2 === 0;
  const sub = [p.date, p.method && String(p.method).toUpperCase()].filter(Boolean).join(" · ");
  return (
    <View style={s.txCard}>
      <View style={[s.txIcon, { backgroundColor: even ? C.mint : C.badge }]}>
        <MaterialIcons
          name={even ? "receipt-long" : "account-balance-wallet"}
          size={18}
          color={even ? C.paid : C.navy}
        />
      </View>
      <View style={s.flex1}>
        <Text style={s.txTitle} numberOfLines={1}>{p.note || p.course || "Fee Payment"}</Text>
        {!!sub && <Text style={s.txSub} numberOfLines={1}>{sub}</Text>}
      </View>
      <Text style={s.txAmt}>{inr(p.amount)}</Text>
      <TouchableOpacity onPress={() => onPrint(p)} hitSlop={10}>
        <MaterialIcons name="print" size={17} color={C.muted} />
      </TouchableOpacity>
    </View>
  );
};

export default function StudentDashboard({ navigation }) {
  const [tab, setTab] = useState("dashboard");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [student, setStudent] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const email = auth?.currentUser?.email?.toLowerCase().trim() || "";

  useEffect(() => {
    if (!email || !db) {
      setLoading(false);
      return undefined;
    }
    const u1 = onSnapshot(
      doc(db, "admissions", email),
      (snap) => {
        setStudent(snap.exists() ? { id: snap.id, ...snap.data() } : null);
        setLoading(false);
      },
      () => setLoading(false)
    );
    const u2 = onSnapshot(
      query(collection(db, "admissions", email, "payments"), orderBy("date", "desc")),
      (snap) => setPayments(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {}
    );
    return () => {
      if (typeof u1 === "function") u1();
      if (typeof u2 === "function") u2();
    };
  }, [email]);

  const fee = useMemo(() => {
    const paid = payments.reduce((a, b) => a + Number(b.amount || 0), 0);
    const logic = getFeeLogic(student?.course, payments) || { balance: 0, netFee: 0, monthly: 0 };
    const due = Math.max(0, Number(logic.balance || 0));
    const nextDue = due > 0 ? Number(student?.monthlyFee || logic.monthly || due) : 0;
    return { total: Number(logic.netFee || 0), paid, due, nextDue, logic };
  }, [student?.course, student?.monthlyFee, payments]);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={C.navy} />
      </View>
    );
  }

  const isProfile = tab === "profile";
  const name = student?.name || auth?.currentUser?.displayName || email || "—";
  const meta = [student?.applicationId || student?.regNo, student?.course, student?.branch]
    .filter(Boolean).join(" · ");
  const avatar = student?.photoUrl ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=dbeafe&color=163a68&bold=true`;

  const onPay = () =>
    Alert.alert("Fee Status", fee.due > 0 ? `Pending Dues: ${inr(fee.due)}` : "No pending dues.");

  return (
    <View style={[s.root, isProfile && { backgroundColor: C.bgProfile }]}>
      <StatusBar
        barStyle={isProfile ? "dark-content" : "light-content"}
        backgroundColor={isProfile ? C.bgProfile : C.navy}
      />

      {!isProfile && (
        <View style={s.topBar}>
          <TouchableOpacity style={s.topBtn} onPress={() => setDrawerOpen(true)}>
            <MaterialIcons name="menu" size={20} color={C.navy} />
          </TouchableOpacity>
          <Text style={s.topTitle}>{tab === "courses" ? "Courses" : "Dashboard"}</Text>
          <View style={s.rowGap10}>
            <TouchableOpacity style={s.topBtn} onPress={onPay}>
              <MaterialIcons name="payment" size={18} color={C.navy} />
            </TouchableOpacity>
            <TouchableOpacity style={s.topBtn} onPress={() => setTab("profile")}>
              <MaterialIcons name="person" size={18} color={C.navy} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <StudentSidebar
        open={drawerOpen}
        setOpen={setDrawerOpen}
        navigation={navigation}
        activeTab={tab}
        setActiveTab={setTab}
      />

      <View style={s.body}>
        {isProfile ? (
          <Profile navigation={navigation} onBackToDashboard={() => setTab("dashboard")} />
        ) : tab === "courses" ? (
          <CoursesScreen navigation={navigation} />
        ) : (
          <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
            <View style={s.hero}>
              <View style={s.heroRow}>
                <TouchableOpacity onPress={() => setTab("profile")}>
                  <Image source={{ uri: avatar }} style={s.avatar} />
                  {!!student?.status && <View style={s.dot} />}
                </TouchableOpacity>
                <View style={s.heroText}>
                  <Text style={s.name} numberOfLines={1}>{name}</Text>
                  {!!meta && <Text style={s.sub} numberOfLines={1}>{meta}</Text>}
                </View>
              </View>

              <View style={s.rowGap12}>
                <FeeCard label="Next Due" value={inr(fee.nextDue)} />
                <FeeCard
                  label={fee.due > 0 ? "Pending" : "Cleared"}
                  value={inr(fee.due)}
                  light
                  onPress={onPay}
                />
              </View>
            </View>

            <View style={s.sheet}>
              <Text style={s.secTitle}>Fee Summary</Text>
              <View style={s.rowGap10}>
                <StatBox label="Total" value={inr(fee.total)} />
                <StatBox label="Paid" value={inr(fee.paid)} color={C.paid} />
                <StatBox label="Dues" value={inr(fee.due)} color={C.due} />
              </View>

              <View style={s.mt18}><AttendanceCard /></View>

              <View style={s.listHead}>
                <Text style={s.secTitle}>Transactions</Text>
                <Text style={s.badge}>{payments.length}</Text>
              </View>

              {payments.length ? (
                payments.map((p, i) => (
                  <TxRow key={p.id} p={p} i={i} onPrint={(item) => printSingleReceipt(student, item, fee.logic)} />
                ))
              ) : (
                <View style={s.empty}><Text style={s.emptyTxt}>No transactions</Text></View>
              )}
            </View>
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const bold = { fontWeight: "700", color: C.ink, fontFamily: FONTS.bold };
const card = { backgroundColor: C.white, borderWidth: 1, borderColor: C.border, borderRadius: 12 };

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.navy },
  body: { flex: 1, backgroundColor: C.white },
  scroll: { paddingBottom: 34, backgroundColor: C.white },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: C.white },
  flex1: { flex: 1 },
  rowGap10: { flexDirection: "row", gap: 10 },
  rowGap12: { flexDirection: "row", gap: 12 },
  mt18: { marginTop: 18 },

  topBar: {
    height: 112, paddingTop: 22, paddingHorizontal: 18,
    backgroundColor: C.navy, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  topTitle: { ...bold, fontSize: 17, color: C.white },
  topBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.white, alignItems: "center", justifyContent: "center" },

  hero: { backgroundColor: C.navy, paddingHorizontal: 18, paddingTop: 8, paddingBottom: 42 },
  heroRow: { flexDirection: "row", alignItems: "center", marginBottom: 18 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: C.navyMid, borderWidth: 3, borderColor: C.white },
  dot: { position: "absolute", right: 2, bottom: 2, width: 14, height: 14, borderRadius: 7, backgroundColor: C.online, borderWidth: 2, borderColor: C.white },
  heroText: { marginLeft: 16, flex: 1 },
  name: { ...bold, fontSize: 19, color: C.white },
  sub: { fontSize: 12, color: "#dbeafe", marginTop: 4, fontFamily: FONTS.regular },

  pill: { flex: 1, backgroundColor: C.navyMid, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, alignItems: "center" },
  pillLight: { backgroundColor: C.white },
  pillLbl: { fontSize: 11, color: "#dbeafe", fontFamily: FONTS.regular },
  pillVal: { ...bold, fontSize: 14.5, color: C.white, marginTop: 3 },

  sheet: { marginTop: -24, backgroundColor: C.white, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 18, paddingTop: 24 },
  secTitle: { ...bold, fontSize: 15.5 },
  statBox: { ...card, flex: 1, paddingVertical: 13, paddingHorizontal: 8, alignItems: "center" },
  statLbl: { fontSize: 11, color: C.muted, fontFamily: FONTS.regular },
  statVal: { ...bold, fontSize: 14, marginTop: 4 },

  listHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 20, marginBottom: 12 },
  badge: { ...bold, fontSize: 12, color: C.navy, backgroundColor: C.badge, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },

  txCard: { ...card, flexDirection: "row", alignItems: "center", padding: 14, marginBottom: 12 },
  txIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", marginRight: 12 },
  txTitle: { ...bold, fontSize: 13.5 },
  txSub: { fontSize: 11.5, color: C.muted, marginTop: 3, fontFamily: FONTS.regular },
  txAmt: { ...bold, fontSize: 13.5, marginRight: 10 },

  empty: { ...card, paddingVertical: 24, paddingHorizontal: 16, alignItems: "center" },
  emptyTxt: { fontSize: 12.5, color: C.muted, fontFamily: FONTS.regular },
});