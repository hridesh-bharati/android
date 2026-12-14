// src/dashboard/admin/studentManagement/StudentCard.js
import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../../../services/firebase";
import { BRANCH_DISPLAY, GLASS, sharedStyles as s } from "./studentTheme";

const STATUS_COLORS = {
  accepted: GLASS.sky,
  canceled: GLASS.danger,
  pending: GLASS.amber,
  done: GLASS.primary,
};
const { width } = Dimensions.get("window");

export const getActualStatus = (student) => {
  if (student.status === "canceled") return "canceled";
  return student.regNo && student.issueDate ? "done" : student.regNo ? "accepted" : "pending";
};

const CustomConfirmBox = ({ visible, onClose, onConfirm, title, message, loading = false }) => (
  <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
    <View style={styles.confirmOverlay}>
      <View style={styles.confirmModal}>
        <View style={styles.confirmIconContainer}>
          <MaterialIcons name="warning" size={32} color={GLASS.danger} />
        </View>
        <Text style={styles.confirmTitle}>{title || "Confirm Delete"}</Text>
        <Text style={styles.confirmMessage}>
          {message || "Are you sure you want to delete this student?"}
        </Text>
        <View style={styles.confirmButtonRow}>
          <TouchableOpacity
            style={[s.pillBtn, styles.confirmBtnCancel]}
            onPress={onClose}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={styles.confirmBtnTextCancel}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.pillBtn, s.btnDanger]}
            onPress={onConfirm}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator size="small" color={GLASS.white} />
            ) : (
              <Text style={s.textWhite}>Delete</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
);

const StudentCard = React.memo(({ student, onSave, onDelete, navigation }) => {
  const [regNumber, setRegNumber] = useState("");
  const [percent, setPercent] = useState("");
  const [issDate, setIssDate] = useState("");
  const [admissionDate, setAdmissionDate] = useState("");

  const [loading, setLoading] = useState(false);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [editingRegNo, setEditingRegNo] = useState(false);
  const [showRegInput, setShowRegInput] = useState(false);
  const [isEditingFinal, setIsEditingFinal] = useState(false);
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const status = useMemo(() => getActualStatus(student), [student]);
  const isPending = status === "pending";
  const isAccepted = status === "accepted";
  const isDone = status === "done";

  const studentBranch = student.branch || student.centerCode;
  const studentCourse = student.course || "General";
  const isValidDigit = /^\d{1,8}$/.test(regNumber.trim());

  const avatarUrl = useMemo(
    () =>
      student.photoUrl ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(
        student.name || "Student"
      )}&background=dbeafe&color=1d4ed8&length=2`,
    [student.photoUrl, student.name]
  );

  useEffect(() => {
    setPercent(student.percentage ? String(student.percentage) : "");
    setIssDate(student.issueDate || new Date().toISOString().split("T")[0]);
    setAdmissionDate(student.admissionDate || student.appliedDate?.split("T")[0] || "");
    setRegNumber(student.regNo ? student.regNo.split("/").pop() : "");
    setEditingRegNo(false);
    setShowRegInput(false);
    setIsEditingFinal(false);
  }, [student]);

  const checkDuplicateRegNo = useCallback(
    async (branch, regNum) => {
      if (!branch || !regNum) return false;
      try {
        const q = query(
          collection(db, "admissions"),
          where("regShort", "==", Number(regNum)),
          where("branch", "==", branch)
        );
        const snapshot = await getDocs(q);
        return snapshot.docs.some((d) => d.id !== student.id);
      } catch {
        return false;
      }
    },
    [student.id]
  );

  useEffect(() => {
    const check = async () => {
      if (!studentBranch || !regNumber.trim() || !isValidDigit) {
        setIsDuplicate(false);
        return;
      }
      setIsDuplicate(await checkDuplicateRegNo(studentBranch, regNumber.trim()));
    };
    const timer = setTimeout(check, 300);
    return () => clearTimeout(timer);
  }, [regNumber, studentBranch, isValidDigit, checkDuplicateRegNo]);

  const handleStatusChange = useCallback(
    async (newStatus) => {
      setLoading(true);
      try {
        await onSave(student.id, { status: newStatus });
        setShowRejectConfirm(false);
      } catch {
        // Handled silently
      } finally {
        setLoading(false);
      }
    },
    [onSave, student.id]
  );

  const handleGenerateRegNo = useCallback(async () => {
    if (!isValidDigit || isDuplicate) return;
    setLoading(true);
    try {
      const cleanRegNum = regNumber.trim();
      const courseCode = studentCourse.toString().replace(/\s+/g, "").toUpperCase().slice(0, 10);
      const newRegNo = `${studentBranch}/${courseCode}/${cleanRegNum}`;

      await onSave(student.id, {
        branch: studentBranch,
        regNo: newRegNo,
        regShort: Number(cleanRegNum),
        status: "accepted",
      });

      setShowRegInput(false);
      setEditingRegNo(false);
    } catch {
      // Handled silently
    } finally {
      setLoading(false);
    }
  }, [isValidDigit, isDuplicate, regNumber, studentCourse, studentBranch, onSave, student.id]);

  const handleMarkDone = useCallback(async () => {
    if (!percent || !admissionDate || !issDate) return;
    setLoading(true);
    try {
      await onSave(student.id, {
        status: "done",
        percentage: Number(percent),
        admissionDate,
        issueDate: issDate,
      });
      setIsEditingFinal(false);
    } catch {
      // Handled silently
    } finally {
      setLoading(false);
    }
  }, [student.id, percent, admissionDate, issDate, onSave]);

  const handleDeleteConfirm = async () => {
    setDeleteLoading(true);
    try {
      await onDelete(student.id);
      setShowDeleteConfirm(false);
    } catch {
      // Handled silently
    } finally {
      setDeleteLoading(false);
    }
  };

  const accentColor = STATUS_COLORS[status] || GLASS.primary;

  return (
    <View style={styles.card}>
      <CustomConfirmBox
        visible={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Student"
        message={`Are you sure you want to delete "${student.name || student.fullName}"? This action cannot be undone.`}
        loading={deleteLoading}
      />

      <LinearGradient
        colors={[GLASS.primary, GLASS.sky, "#38bdf8"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.statusBar}
      />

      <View style={styles.cardBody}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation?.navigate("StudentProfile", { email: student.email })}
          >
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={styles.studentName} numberOfLines={1}>
              {student.name || student.fullName}
            </Text>
            <Text style={styles.studentCourse} numberOfLines={1}>
              {studentCourse}
            </Text>
          </View>
          <View style={styles.badge}>
            <Text style={[styles.badgeText, { color: accentColor }]}>{status.toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaChip}>
            <MaterialIcons name="location-on" size={12} color={GLASS.sky} />
            <Text style={styles.metaText}>{BRANCH_DISPLAY[studentBranch] || studentBranch}</Text>
          </View>
          {student.regNo ? (
            <View style={styles.metaChip}>
              <Text style={styles.metaTextBold}>{student.regNo}</Text>
              {!isDone && (
                <TouchableOpacity onPress={() => setEditingRegNo(true)} style={{ marginLeft: 4 }}>
                  <MaterialIcons name="edit" size={12} color={GLASS.primary} />
                </TouchableOpacity>
              )}
            </View>
          ) : null}
        </View>

        {isPending && !showRegInput && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[s.pillBtn, s.btnPrimary]}
              activeOpacity={0.8}
              onPress={() => setShowRegInput(true)}
            >
              <Text style={s.textWhite}>APPROVE</Text>
            </TouchableOpacity>
            {!showRejectConfirm ? (
              <TouchableOpacity
                style={[s.pillBtn, s.btnDangerSoft]}
                activeOpacity={0.8}
                onPress={() => setShowRejectConfirm(true)}
              >
                <Text style={s.textDanger}>REJECT</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.confirmBox}>
                <TouchableOpacity
                  style={[s.pillBtn, s.btnDanger]}
                  activeOpacity={0.8}
                  onPress={() => handleStatusChange("canceled")}
                >
                  <Text style={s.textWhite}>CONFIRM?</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnIcon}
                  activeOpacity={0.8}
                  onPress={() => setShowRejectConfirm(false)}
                >
                  <MaterialIcons name="close" size={16} color={GLASS.sub} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {((isPending && showRegInput) || (isAccepted && (!student.regNo || editingRegNo))) && (
          <View style={styles.subFormBox}>
            <View style={styles.subFormHeader}>
              <Text style={styles.subFormTitle}>Assign Registration No</Text>
              <TouchableOpacity
                onPress={() => {
                  setEditingRegNo(false);
                  setShowRegInput(false);
                }}
              >
                <MaterialIcons name="close" size={16} color={GLASS.muted} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={s.inputField}
              value={regNumber}
              placeholder="1-8 digits"
              placeholderTextColor={GLASS.placeholder}
              keyboardType="numeric"
              maxLength={8}
              onChangeText={(e) => setRegNumber(e.replace(/[^0-9]/g, ""))}
            />
            {isDuplicate && <Text style={styles.errorText}>Already Taken!</Text>}
            <TouchableOpacity
              style={[
                s.pillBtn,
                s.btnPrimary,
                { marginTop: 8 },
                (!isValidDigit || isDuplicate) && { opacity: 0.55 },
              ]}
              onPress={handleGenerateRegNo}
              disabled={loading || !isValidDigit || isDuplicate}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator size="small" color={GLASS.white} />
              ) : (
                <Text style={s.textWhite}>CONFIRM</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {((isAccepted && student.regNo && !editingRegNo && !showRegInput) ||
          (isDone && isEditingFinal)) && (
          <View style={styles.subFormBox}>
            <View style={styles.subFormHeader}>
              <Text style={styles.subFormTitle}>Course Progress</Text>
              <TouchableOpacity
                style={styles.smallDoneBtn}
                onPress={handleMarkDone}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={GLASS.white} />
                ) : (
                  <Text style={s.textWhite}>Done</Text>
                )}
              </TouchableOpacity>
            </View>
            <TextInput
              style={[s.inputField, { marginBottom: 6 }]}
              placeholder="Percentage (%)"
              placeholderTextColor={GLASS.placeholder}
              keyboardType="numeric"
              value={percent}
              onChangeText={setPercent}
            />
            <View style={styles.dateRow}>
              <TextInput
                style={[s.inputField, { flex: 1, marginRight: 4 }]}
                placeholder="Admission Date"
                placeholderTextColor={GLASS.placeholder}
                value={admissionDate}
                onChangeText={setAdmissionDate}
              />
              <TextInput
                style={[s.inputField, { flex: 1, marginLeft: 4 }]}
                placeholder="Issue Date"
                placeholderTextColor={GLASS.placeholder}
                value={issDate}
                onChangeText={setIssDate}
              />
            </View>
          </View>
        )}

        {isDone && !isEditingFinal && (
          <View style={styles.passedBox}>
            <View style={styles.passedHeader}>
              <Text style={styles.passedTitle}>PASSED</Text>
              <TouchableOpacity onPress={() => setIsEditingFinal(true)}>
                <MaterialIcons name="edit" size={14} color={GLASS.primary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.passedSub}>
              Score: {student.percentage}% | Issued: {student.issueDate}
            </Text>
          </View>
        )}

        <View style={styles.footerRow}>
          <TouchableOpacity
            onPress={() => setShowDeleteConfirm(true)}
            style={styles.deleteBtn}
            activeOpacity={0.75}
          >
            <MaterialIcons name="delete-outline" size={15} color={GLASS.danger} />
            <Text style={styles.deleteText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});

export default StudentCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: GLASS.card,
    borderRadius: 20,
    marginVertical: 6,
    overflow: "hidden",
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  statusBar: { height: 4, width: "100%" },
  cardBody: { padding: 14 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: GLASS.pill },
  headerInfo: { flex: 1 },
  studentName: { fontSize: 14, fontWeight: "800", color: GLASS.ink },
  studentCourse: { fontSize: 11.5, fontWeight: "600", color: GLASS.sub, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: GLASS.pill },
  badgeText: { fontSize: 9.5, fontWeight: "800" },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: GLASS.tint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 4,
  },
  metaText: { fontSize: 10.5, fontWeight: "600", color: "#334155" },
  metaTextBold: { fontSize: 10.5, fontWeight: "800", color: GLASS.ink },
  actionRow: { flexDirection: "row", gap: 8, marginTop: 12, paddingTop: 4 },
  confirmBox: { flexDirection: "row", flex: 1, gap: 6 },
  btnIcon: {
    padding: 8,
    backgroundColor: GLASS.tab,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
  },
  subFormBox: { backgroundColor: GLASS.tint, padding: 10, borderRadius: 14, marginTop: 10 },
  subFormHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  subFormTitle: { fontSize: 11.5, fontWeight: "800", color: GLASS.primary },
  errorText: { color: GLASS.danger, fontSize: 10.5, fontWeight: "700", marginTop: 4 },
  dateRow: { flexDirection: "row", marginTop: 4 },
  smallDoneBtn: {
    backgroundColor: GLASS.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  passedBox: { backgroundColor: GLASS.pill, padding: 10, borderRadius: 12, marginTop: 10 },
  passedHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  passedTitle: { fontSize: 11, fontWeight: "800", color: GLASS.primary },
  passedSub: { fontSize: 11, fontWeight: "600", color: "#334155", marginTop: 3 },
  footerRow: { flexDirection: "row", justifyContent: "flex-end", marginTop: 10, paddingTop: 4 },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: GLASS.dangerSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  deleteText: { fontSize: 11, color: GLASS.danger, fontWeight: "700" },

  confirmOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "center",
    alignItems: "center",
  },
  confirmModal: {
    backgroundColor: GLASS.white,
    borderRadius: 22,
    padding: 22,
    width: width * 0.85,
    maxWidth: 340,
    alignItems: "center",
  },
  confirmIconContainer: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: GLASS.dangerSoft,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  confirmTitle: { fontSize: 17, fontWeight: "800", color: GLASS.ink, marginBottom: 6 },
  confirmMessage: {
    fontSize: 13,
    color: GLASS.sub,
    textAlign: "center",
    marginBottom: 18,
    lineHeight: 19,
  },
  confirmButtonRow: { flexDirection: "row", gap: 10, width: "100%" },
  confirmBtnCancel: { backgroundColor: GLASS.tab },
  confirmBtnTextCancel: { fontSize: 13, fontWeight: "700", color: GLASS.sub },
});