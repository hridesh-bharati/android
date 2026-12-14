// src/components/VerificationScreen.js
import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { collection, onSnapshot, query, orderBy, doc } from "firebase/firestore";
import { db } from "../services/firebase";
import AdmissionProvider from "../dashboard/admin/studentManagement/AdmissionProvider";
import StudentCertificate from "../dashboard/student/Certificate/StudentCertificate";
import { getFeeLogic } from "../dashboard/admin/studentManagement/fees/FeePage";

const THEME = {
  bgDark: "#060b19",
  bgMid: "#0b1936",
  bgBlue: "#0c4a6e",
  cardDark: "rgba(10, 20, 44, 0.86)",
  panelDark: "rgba(15, 29, 61, 0.9)",
  cyan: "#22d3ee",
  cyanBright: "#67e8f9",
  blueGlow: "#38bdf8",
  indigo: "#6366f1",
  magenta: "#e879f9",
  emerald: "#10b981",
  emeraldBright: "#34d399",
  amber: "#f59e0b",
  amberBright: "#fbbf24",
  red: "#f43f5e",
  redBright: "#fb7185",
  white: "#ffffff",
  muted: "#94a3b8",
  hudGradient: ["#050914", "#091630", "#0c2d57", "#0e7490", "#091630", "#050914"],
  btnCyan: ["#06b6d4", "#2563eb", "#7c3aed"],
  btnEmerald: ["#059669", "#10b981", "#06b6d4"],
  btnAlert: ["#e11d48", "#f43f5e", "#f59e0b"],
};

const toText = (val, fallback = "") => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string" || typeof val === "number") return String(val);
  try {
    return JSON.stringify(val);
  } catch {
    return fallback;
  }
};

function WhiteStatusBar() {
  return (
    <StatusBar
      barStyle="light-content"
      backgroundColor="transparent"
      translucent
    />
  );
}

function HudCorners({ color = THEME.cyan }) {
  return (
    <>
      <View style={[styles.corner, styles.cTL, { borderColor: color }]} pointerEvents="none" />
      <View style={[styles.corner, styles.cTR, { borderColor: color }]} pointerEvents="none" />
      <View style={[styles.corner, styles.cBL, { borderColor: color }]} pointerEvents="none" />
      <View style={[styles.corner, styles.cBR, { borderColor: color }]} pointerEvents="none" />
    </>
  );
}

function NativeCaptcha({ onVerify }) {
  const [captchaChars, setCaptchaChars] = useState([]);
  const [captchaString, setCaptchaString] = useState("");
  const [userInput, setUserInput] = useState("");
  const [noiseDots, setNoiseDots] = useState([]);
  const [noiseLines, setNoiseLines] = useState([]);

  const generateCaptcha = useCallback(() => {
    const charsList = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const colorsList = ["#22d3ee", "#34d399", "#fbbf24", "#fb7185", "#c084fc", "#60a5fa", "#2dd4bf"];

    const generatedChars = [];
    let rawStr = "";
    for (let i = 0; i < 6; i++) {
      const char = charsList.charAt(Math.floor(Math.random() * charsList.length));
      rawStr += char;
      generatedChars.push({
        id: i,
        char,
        color: colorsList[Math.floor(Math.random() * colorsList.length)],
        rotate: `${Math.floor(Math.random() * 46) - 23}deg`,
        fontSize: Math.floor(Math.random() * 7) + 18,
        skew: `${Math.floor(Math.random() * 36) - 18}deg`,
        topOffset: Math.floor(Math.random() * 10) - 5,
      });
    }

    const dots = Array.from({ length: 26 }, (_, d) => ({
      id: d,
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      size: Math.random() * 3.5 + 1.2,
      color: colorsList[Math.floor(Math.random() * colorsList.length)],
    }));

    const lines = Array.from({ length: 4 }, (_, l) => ({
      id: l,
      top: `${Math.random() * 78}%`,
      width: `${Math.random() * 55 + 40}%`,
      left: `${Math.random() * 20}%`,
      rotate: `${Math.floor(Math.random() * 36) - 18}deg`,
      color: colorsList[Math.floor(Math.random() * colorsList.length)],
    }));

    setCaptchaChars(generatedChars);
    setCaptchaString(rawStr);
    setNoiseDots(dots);
    setNoiseLines(lines);
    setUserInput("");
    onVerify(false);
  }, [onVerify]);

  useEffect(() => {
    generateCaptcha();
  }, [generateCaptcha]);

  const handleChange = (val) => {
    setUserInput(val);
    onVerify(val.trim() === captchaString);
  };

  return (
    <View style={styles.captchaBox}>
      <View style={styles.captchaTagRow}>
        <Text style={styles.captchaTag}>SECURITY CIPHER</Text>
        <Text style={styles.captchaTagRight}>6-CHAR KEY</Text>
      </View>

      <View style={styles.captchaHeader}>
        <View style={styles.captchaVisual}>
          <Text style={styles.matrixGrid} numberOfLines={2}>
            DRISHTEE // AUTH :: # * $ % & ? ! ~ @ + = ⚡
          </Text>
          {noiseDots.map((dot) => (
            <View
              key={`dot-${dot.id}`}
              style={[
                styles.noiseDot,
                { top: dot.top, left: dot.left, width: dot.size, height: dot.size, backgroundColor: dot.color },
              ]}
            />
          ))}
          {noiseLines.map((line) => (
            <View
              key={`line-${line.id}`}
              style={[
                styles.noiseLine,
                { top: line.top, left: line.left, width: line.width, backgroundColor: line.color, transform: [{ rotate: line.rotate }] },
              ]}
            />
          ))}
          <View style={styles.captchaCharsRow}>
            {captchaChars.map((item) => (
              <Text
                key={item.id}
                style={[
                  styles.captchaChar,
                  {
                    color: item.color,
                    fontSize: item.fontSize,
                    top: item.topOffset,
                    transform: [{ rotate: item.rotate }, { skewX: item.skew }],
                  },
                ]}
              >
                {item.char}
              </Text>
            ))}
          </View>
        </View>

        <TouchableOpacity style={styles.refreshBtn} onPress={generateCaptcha} activeOpacity={0.75}>
          <MaterialIcons name="refresh" size={20} color={THEME.cyanBright} />
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.captchaInput}
        placeholder="ENTER CIPHER CODE..."
        placeholderTextColor="#64748b"
        value={userInput}
        onChangeText={handleChange}
        maxLength={8}
        autoCapitalize="none"
      />
    </View>
  );
}

export default function VerificationScreen({ navigation }) {
  const [regNo, setRegNo] = useState("");
  const [searchEmail, setSearchEmail] = useState(null);
  const [liveStudent, setLiveStudent] = useState(null);
  const [payments, setPayments] = useState([]);
  const [error, setError] = useState("");
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (!searchEmail) return;

    let isMounted = true;
    setIsSyncing(true);

    const emailId = searchEmail.toLowerCase().trim();

    const unsubStudent = onSnapshot(doc(db, "admissions", emailId), (snap) => {
      if (isMounted && snap.exists()) {
        setLiveStudent({ id: snap.id, ...snap.data() });
      }
    });

    const unsubPay = onSnapshot(
      query(collection(db, "admissions", emailId, "payments"), orderBy("date", "desc")),
      (snap) => {
        if (!isMounted) return;
        setPayments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setIsSyncing(false);
      },
      () => {
        if (isMounted) {
          setPayments([]);
          setIsSyncing(false);
        }
      }
    );

    return () => {
      isMounted = false;
      unsubStudent();
      unsubPay();
    };
  }, [searchEmail]);

  const resetSearch = () => {
    setLiveStudent(null);
    setSearchEmail(null);
  };

  const handleSearch = (admissions) => {
    setError("");
    setLiveStudent(null);
    setSearchEmail(null);

    if (!regNo.trim()) {
      setError("Please enter Registration Number");
      return;
    }

    if (!captchaVerified) {
      setError("Please match the Captcha text");
      return;
    }

    const match = admissions.find((s) => s.regNo?.toUpperCase() === regNo.trim().toUpperCase());
    if (match) {
      setSearchEmail(match.email || match.id);
    } else {
      setError("No Record Found!");
    }
  };

  if (liveStudent) {
    if (isSyncing) {
      return (
        <View style={styles.centerBox}>
          <WhiteStatusBar />
          <LinearGradient colors={THEME.hudGradient} style={StyleSheet.absoluteFill} />
          <ActivityIndicator size="large" color={THEME.cyanBright} />
          <Text style={styles.syncText}>VERIFYING DRISHTEE RECORDS...</Text>
        </View>
      );
    }

    const summary = getFeeLogic ? getFeeLogic(liveStudent.course, payments) : { balance: 0 };
    const actualBalance = Number(summary.balance || 0);
    const studentName = toText(liveStudent.name, "Student");

    if (actualBalance > 0 && liveStudent.status?.toLowerCase() !== "done") {
      return (
        <View style={styles.alertScreen}>
          <WhiteStatusBar />
          <LinearGradient colors={THEME.hudGradient} style={StyleSheet.absoluteFill} />
          <View style={[styles.alertCard, { borderColor: "rgba(244, 63, 94, 0.45)" }]}>
            <HudCorners color={THEME.redBright} />
            <View style={[styles.alertIcon, { backgroundColor: "rgba(244, 63, 94, 0.16)" }]}>
              <MaterialIcons name="lock" size={30} color={THEME.redBright} />
            </View>
            <Text style={styles.hudBadgeDanger}>DRISHTEE // DUES LOCK</Text>
            <Text style={styles.alertTitle}>FEE DUES PENDING</Text>
            <Text style={styles.alertSub}>
              Access for <Text style={styles.boldWhite}>{studentName}</Text> is locked due to pending balance.
            </Text>
            <LinearGradient
              colors={THEME.btnAlert}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.dueBox}
            >
              <Text style={styles.dueLabel}>PENDING AMOUNT</Text>
              <Text style={styles.dueVal}>₹{toText(actualBalance)}</Text>
            </LinearGradient>
            <TouchableOpacity style={styles.gameActionBtn} onPress={resetSearch} activeOpacity={0.82}>
              <Text style={styles.gameActionBtnText}>◀ RETRY VERIFICATION</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (liveStudent.status?.toLowerCase() !== "done") {
      return (
        <View style={styles.alertScreen}>
          <WhiteStatusBar />
          <LinearGradient colors={THEME.hudGradient} style={StyleSheet.absoluteFill} />
          <View style={[styles.alertCard, { borderColor: "rgba(251, 191, 36, 0.45)" }]}>
            <HudCorners color={THEME.amberBright} />
            <View style={[styles.alertIcon, { backgroundColor: "rgba(245, 158, 11, 0.16)" }]}>
              <MaterialIcons name="hourglass-top" size={30} color={THEME.amberBright} />
            </View>
            <Text style={styles.hudBadgeAmber}>DRISHTEE // IN REVIEW</Text>
            <Text style={styles.alertTitle}>VERIFICATION PENDING</Text>
            <Text style={styles.alertSub}>
              Certificate for <Text style={styles.boldWhite}>{studentName}</Text> is under review at Drishtee Computer Center.
            </Text>
            <TouchableOpacity style={styles.gameActionBtnOutline} onPress={resetSearch} activeOpacity={0.82}>
              <Text style={styles.gameActionBtnOutlineText}>◀ BACK TO SEARCH</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.flex1}>
        <WhiteStatusBar />
        <LinearGradient
          colors={["#07132b", "#0e7490", "#07132b"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.verifiedBar}
        >
          <TouchableOpacity style={styles.verifiedBack} onPress={resetSearch} activeOpacity={0.82}>
            <Text style={styles.verifiedBackText}>◀ BACK</Text>
          </TouchableOpacity>
          <View style={styles.verifiedChip}>
            <MaterialIcons name="verified" size={14} color={THEME.emeraldBright} />
            <Text style={styles.verifiedChipText}>DRISHTEE // VERIFIED</Text>
          </View>
        </LinearGradient>
        <StudentCertificate student={liveStudent} navigation={navigation} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.flex1}>
      <WhiteStatusBar />
      <AdmissionProvider>
        {({ admissions }) => (
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <LinearGradient
              colors={THEME.hudGradient}
              locations={[0, 0.2, 0.42, 0.58, 0.8, 1]}
              start={{ x: 0.15, y: 0 }}
              end={{ x: 0.85, y: 1 }}
              style={styles.gradientBackdrop}
              pointerEvents="none"
            />
            <View style={styles.orbCyan} pointerEvents="none" />
            <View style={styles.orbMagenta} pointerEvents="none" />
            <View style={styles.orbEmerald} pointerEvents="none" />

            <View style={styles.card}>
              <HudCorners color={THEME.cyanBright} />

              <LinearGradient
                colors={THEME.btnCyan}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.cardTopBar}
              />

              <View style={styles.cardBody}>
                <View style={styles.topHudRow}>
                  <View style={styles.modePill}>
                    <View style={[styles.liveDot, { backgroundColor: captchaVerified ? THEME.emeraldBright : THEME.cyanBright }]} />
                    <Text style={styles.modeText}>
                      {captchaVerified ? "CIPHER VERIFIED" : "OFFICIAL AUTH"}
                    </Text>
                  </View>
                  <Text style={styles.lvlText}>LIVE</Text>
                </View>

                <View style={styles.iconBadge}>
                  <MaterialIcons name="school" size={32} color={THEME.cyanBright} />
                </View>

                <Text style={styles.title}>Certificate Verification</Text>
                <Text style={styles.subtitle}>
                  DRISHTEE COMPUTER CENTER • ENTER REG NO & VERIFY CIPHER
                </Text>

                <TextInput
                  style={styles.regInput}
                  placeholder="ENTER REGISTRATION NO"
                  placeholderTextColor="#64748b"
                  value={regNo}
                  onChangeText={(val) => setRegNo(val.trim().toUpperCase())}
                  autoCapitalize="characters"
                />

                <NativeCaptcha onVerify={setCaptchaVerified} />

                <TouchableOpacity
                  style={[styles.verifyBtnWrap, !captchaVerified && styles.disabledBtn]}
                  onPress={() => handleSearch(admissions)}
                  disabled={!captchaVerified}
                  activeOpacity={0.82}
                >
                  <LinearGradient
                    colors={captchaVerified ? THEME.btnEmerald : THEME.btnCyan}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.verifyBtn}
                  >
                    <MaterialIcons name="verified-user" size={18} color="#ffffff" />
                    <Text style={styles.verifyBtnText}>VERIFY NOW</Text>
                  </LinearGradient>
                </TouchableOpacity>

                {error ? (
                  <View style={styles.errorBox}>
                    <MaterialIcons name="error-outline" size={16} color={THEME.redBright} />
                    <Text style={styles.errorText}>{toText(error)}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          </ScrollView>
        )}
      </AdmissionProvider>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1, backgroundColor: THEME.bgDark },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 12,
    paddingTop: 55,
    backgroundColor: THEME.bgDark,
    overflow: "hidden",
  },
  gradientBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  orbCyan: {
    position: "absolute",
    top: -60,
    left: -50,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "#06b6d4",
    opacity: 0.24,
  },
  orbMagenta: {
    position: "absolute",
    top: "38%",
    right: -55,
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: "#d946ef",
    opacity: 0.16,
  },
  orbEmerald: {
    position: "absolute",
    bottom: -60,
    left: -40,
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: "#10b981",
    opacity: 0.18,
  },
  centerBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: THEME.bgDark,
  },
  syncText: {
    marginTop: 12,
    fontSize: 12,
    fontWeight: "800",
    color: THEME.cyanBright,
    letterSpacing: 1.4,
  },
  card: {
    width: "100%",
    maxWidth: 540,
    backgroundColor: THEME.cardDark,
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.28)",
    shadowColor: "#06b6d4",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 8,
    position: "relative",
  },
  corner: {
    position: "absolute",
    width: 14,
    height: 14,
    zIndex: 4,
  },
  cTL: { top: 8, left: 8, borderTopWidth: 2.5, borderLeftWidth: 2.5, borderTopLeftRadius: 4 },
  cTR: { top: 8, right: 8, borderTopWidth: 2.5, borderRightWidth: 2.5, borderTopRightRadius: 4 },
  cBL: { bottom: 8, left: 8, borderBottomWidth: 2.5, borderLeftWidth: 2.5, borderBottomLeftRadius: 4 },
  cBR: { bottom: 8, right: 8, borderBottomWidth: 2.5, borderRightWidth: 2.5, borderBottomRightRadius: 4 },
  cardTopBar: { height: 4, width: "100%" },
  cardBody: { padding: 20, alignItems: "center" },
  topHudRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  modePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(34, 211, 238, 0.12)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.3)",
  },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  modeText: {
    color: THEME.cyanBright,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  lvlText: {
    color: THEME.emeraldBright,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: "rgba(14, 116, 144, 0.28)",
    borderWidth: 1,
    borderColor: "rgba(103, 232, 249, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: "900",
    color: THEME.white,
    textAlign: "center",
    letterSpacing: 0.4,
  },
  subtitle: {
    fontSize: 10.5,
    fontWeight: "700",
    color: THEME.muted,
    letterSpacing: 0.9,
    marginTop: 4,
    marginBottom: 16,
    textAlign: "center",
  },
  regInput: {
    width: "100%",
    backgroundColor: "rgba(6, 11, 25, 0.85)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
    borderRadius: 14,
    height: 48,
    textAlign: "center",
    fontSize: 13,
    fontWeight: "800",
    color: THEME.cyanBright,
    marginBottom: 12,
    letterSpacing: 1.5,
  },
  captchaBox: {
    width: "100%",
    backgroundColor: THEME.panelDark,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.2)",
    borderRadius: 14,
    padding: 10,
    marginBottom: 14,
  },
  captchaTagRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  captchaTag: {
    fontSize: 9.5,
    fontWeight: "800",
    color: THEME.blueGlow,
    letterSpacing: 1,
  },
  captchaTagRight: {
    fontSize: 9.5,
    fontWeight: "800",
    color: THEME.muted,
    letterSpacing: 0.8,
  },
  captchaHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },
  captchaVisual: {
    flex: 1,
    height: 50,
    backgroundColor: "#060b19",
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.25)",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    position: "relative",
  },
  matrixGrid: {
    position: "absolute",
    fontSize: 9.5,
    color: THEME.cyan,
    opacity: 0.16,
    letterSpacing: 2,
    textAlign: "center",
  },
  noiseDot: {
    position: "absolute",
    borderRadius: 50,
    opacity: 0.65,
  },
  noiseLine: {
    position: "absolute",
    height: 1.5,
    opacity: 0.45,
  },
  captchaCharsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  captchaChar: {
    fontWeight: "900",
    marginHorizontal: 3.5,
    fontStyle: "italic",
  },
  refreshBtn: {
    width: 44,
    height: 50,
    borderRadius: 10,
    backgroundColor: "#060b19",
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  captchaInput: {
    width: "100%",
    backgroundColor: "#060b19",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.25)",
    borderRadius: 10,
    height: 42,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: "800",
    color: THEME.white,
    textAlign: "center",
    letterSpacing: 1,
  },
  verifyBtnWrap: {
    width: "100%",
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: "#06b6d4",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 5,
  },
  verifyBtn: {
    width: "100%",
    height: 48,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  disabledBtn: { opacity: 0.42 },
  verifyBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 12,
    backgroundColor: "rgba(244, 63, 94, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(251, 113, 133, 0.45)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    width: "100%",
  },
  errorText: {
    color: THEME.redBright,
    fontSize: 11.5,
    fontWeight: "800",
  },
  alertScreen: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 18,
    backgroundColor: THEME.bgDark,
  },
  alertCard: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: THEME.cardDark,
    borderRadius: 22,
    padding: 22,
    alignItems: "center",
    borderWidth: 1,
    elevation: 6,
    position: "relative",
  },
  alertIcon: {
    width: 58,
    height: 58,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  hudBadgeDanger: {
    fontSize: 10,
    fontWeight: "900",
    color: THEME.redBright,
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  hudBadgeAmber: {
    fontSize: 10,
    fontWeight: "900",
    color: THEME.amberBright,
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  alertTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: THEME.white,
    marginBottom: 6,
    textAlign: "center",
  },
  alertSub: {
    fontSize: 12.5,
    color: THEME.muted,
    textAlign: "center",
    marginBottom: 18,
    lineHeight: 18,
  },
  boldWhite: { fontWeight: "800", color: THEME.white },
  dueBox: {
    width: "100%",
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: "center",
    marginBottom: 16,
  },
  dueLabel: {
    fontSize: 10,
    fontWeight: "900",
    color: "rgba(255,255,255,0.9)",
    letterSpacing: 1,
  },
  dueVal: {
    fontSize: 22,
    fontWeight: "900",
    color: "#ffffff",
    marginTop: 2,
  },
  gameActionBtn: {
    width: "100%",
    height: 44,
    backgroundColor: THEME.cyan,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  gameActionBtnText: {
    color: "#060b19",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  gameActionBtnOutline: {
    width: "100%",
    height: 44,
    backgroundColor: "rgba(34, 211, 238, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.4)",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  gameActionBtnOutlineText: {
    color: THEME.cyanBright,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  verifiedBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 55,
    paddingBottom: 10,
  },
  verifiedBack: {
    backgroundColor: "rgba(6, 11, 25, 0.78)",
    borderWidth: 1,
    borderColor: "rgba(103, 232, 249, 0.4)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  verifiedBackText: {
    color: THEME.cyanBright,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  verifiedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(16, 185, 129, 0.18)",
    borderWidth: 1,
    borderColor: "rgba(52, 211, 153, 0.45)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  verifiedChipText: {
    fontSize: 11,
    fontWeight: "900",
    color: THEME.emeraldBright,
    letterSpacing: 0.5,
  },
});