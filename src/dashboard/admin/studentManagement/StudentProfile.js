// src/dashboard/admin/studentManagement/StudentProfile.js
import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Switch,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { doc, updateDoc, setDoc, deleteDoc } from "firebase/firestore";
import { db } from "../../../services/firebase";
import { useAdmissions } from "./AdmissionProvider";
import StudentQuickActions from "./StudentQuickActions";
import { GLASS, safe, sharedStyles as s } from "./studentTheme";

const PERSONAL_FIELDS = [
  { label: "Branch", key: "branch", icon: "store" },
  { label: "Course", key: "course", icon: "menu-book" },
  { label: "Full Name", key: "name", icon: "badge" },
  { label: "Father's Name", key: "fatherName", icon: "face" },
  { label: "Mother's Name", key: "motherName", icon: "face" },
  { label: "Mobile", key: "mobile", icon: "phone", keyboardType: "phone-pad" },
  { label: "Email", key: "email", icon: "email", keyboardType: "email-address" },
  { label: "Gender", key: "gender", icon: "wc" },
  { label: "Date of Birth", key: "dob", icon: "cake" },
  { label: "ID Number", key: "aadharNo", icon: "fingerprint", keyboardType: "numeric" },
];

const ADDRESS_FIELDS = [
  { label: "VILLAGE", key: "village", icon: "home" },
  { label: "POST", key: "post", icon: "local-post-office" },
  { label: "THANA", key: "thana", icon: "security" },
  { label: "CITY", key: "city", icon: "location-city" },
  { label: "STATE", key: "state", icon: "map" },
  { label: "PINCODE", key: "pincode", icon: "pin-drop" },
];

const STATS_FIELDS = [
  { label: "PERC%", key: "percentage", icon: "trending-up", color: GLASS.primary },
  { label: "ADMISSION", key: "admissionDate", icon: "event", color: GLASS.sky },
  { label: "ISSUE", key: "issueDate", icon: "card-membership", color: "#2563eb" },
];

export default function StudentProfile({ route, navigation }) {
  const { email } = route?.params || {};
  const { admissions, loading } = useAdmissions();

  const student = admissions.find((a) => a.email?.toLowerCase() === email?.toLowerCase());

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    if (student) setFormData(student);
  }, [student]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      const oldEmail = student.email.toLowerCase().trim();
      const newEmail = formData.email ? formData.email.toLowerCase().trim() : oldEmail;

      if (oldEmail !== newEmail) {
        await setDoc(doc(db, "admissions", newEmail), formData);
        await deleteDoc(doc(db, "admissions", oldEmail));
      } else {
        await updateDoc(doc(db, "admissions", oldEmail), formData);
      }
      setIsEditing(false);
      Alert.alert("Success", "Profile Updated Successfully!");
    } catch {
      Alert.alert("Error", "Save Failed!");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={GLASS.primary} />
      </View>
    );
  }

  if (!student) {
    return (
      <View style={s.center}>
        <Text style={styles.notFoundText}>Student Not Found</Text>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <LinearGradient
      colors={GLASS.profileGradient}
      locations={[0, 0.25, 1]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={s.flex1}
    >
      <ScrollView
        style={s.transparentScroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 14, paddingTop: 48, paddingBottom: 105 }}
      >
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.iconBtn}
            activeOpacity={0.75}
          >
            <MaterialIcons name="arrow-back" size={20} color={GLASS.ink} />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Profile Manager</Text>
          {!isEditing ? (
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => setIsEditing(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.editActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setIsEditing(false);
                  setFormData(student);
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSave}
                disabled={isSaving}
                activeOpacity={0.8}
              >
                <Text style={styles.saveBtnText}>{isSaving ? "Saving..." : "Save"}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={s.glassCard}>
          <View style={styles.glassCardContent}>
            <Image
              source={{
                uri:
                  formData.photoUrl ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    formData.name || formData.fullName || "Student"
                  )}&background=dbeafe&color=1d4ed8&size=150`,
              }}
              style={styles.avatar}
            />
            <View style={s.flex1}>
              <Text style={styles.name} numberOfLines={1}>
                {safe(formData.name || formData.fullName)}
              </Text>
              <Text style={styles.subText} numberOfLines={1}>
                {safe(formData.course)}
              </Text>
              <Text style={styles.branchText}>{safe(formData.branch)}</Text>
              <View style={styles.idBadges}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>ID: {safe(formData.regNo)}</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: GLASS.tint }]}>
                  <Text style={[styles.badgeText, { color: GLASS.sky }]}>
                    {safe(formData.status)}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.statsRow}>
          {STATS_FIELDS.map((stat) => (
            <View key={stat.key} style={styles.glassStatBox}>
              <MaterialIcons name={stat.icon} size={18} color={stat.color} style={{ marginBottom: 4 }} />
              <Text style={styles.statLabel}>{stat.label}</Text>
              {isEditing ? (
                <TextInput
                  style={styles.inputStatEdit}
                  value={String(formData[stat.key] || "")}
                  onChangeText={(val) => handleChange(stat.key, val)}
                />
              ) : (
                <Text style={styles.statValue} numberOfLines={1}>
                  {safe(formData[stat.key])}
                </Text>
              )}
            </View>
          ))}
        </View>

        <StudentQuickActions studentData={formData} />

        <View style={s.glassCard}>
          <Text style={styles.sectionTitle}>PERSONAL DETAILS</Text>
          {PERSONAL_FIELDS.map((field) => (
            <View key={field.key} style={styles.infoRow}>
              <View style={styles.infoLabelContainer}>
                <MaterialIcons name={field.icon} size={15} color={GLASS.sky} style={{ marginRight: 6 }} />
                <Text style={styles.infoLabel}>{field.label}</Text>
              </View>
              {isEditing ? (
                <TextInput
                  style={styles.inputEdit}
                  value={formData[field.key] || ""}
                  onChangeText={(val) => handleChange(field.key, val)}
                  keyboardType={field.keyboardType || "default"}
                  placeholder={`Enter ${field.label.toLowerCase()}`}
                  placeholderTextColor={GLASS.placeholder}
                />
              ) : (
                <Text style={styles.infoValue}>{safe(formData[field.key])}</Text>
              )}
            </View>
          ))}
        </View>

        <View style={s.glassCard}>
          <Text style={styles.sectionTitle}>COMMUNICATION ADDRESS</Text>
          <View style={styles.addressGrid}>
            {ADDRESS_FIELDS.map((addr) => (
              <View key={addr.key} style={styles.addressField}>
                <View style={styles.infoLabelContainer}>
                  <MaterialIcons name={addr.icon} size={13} color={GLASS.sky} style={{ marginRight: 4 }} />
                  <Text style={styles.infoLabel}>{addr.label}</Text>
                </View>
                {isEditing ? (
                  <TextInput
                    style={styles.inputEdit}
                    value={formData[addr.key] || ""}
                    onChangeText={(val) => handleChange(addr.key, val)}
                  />
                ) : (
                  <Text style={styles.infoValue} numberOfLines={1}>
                    {safe(formData[addr.key])}
                  </Text>
                )}
              </View>
            ))}
          </View>
          <View style={styles.fullAddrBlock}>
            <View style={styles.infoLabelContainer}>
              <MaterialIcons name="description" size={13} color={GLASS.sky} style={{ marginRight: 4 }} />
              <Text style={styles.infoLabel}>FULL ADDRESS STRING</Text>
            </View>
            {isEditing ? (
              <TextInput
                style={[
                  styles.inputEdit,
                  { height: 60, textAlignVertical: "top", paddingTop: 8, marginLeft: 0 },
                ]}
                multiline
                numberOfLines={3}
                value={formData.address || ""}
                onChangeText={(val) => handleChange("address", val)}
              />
            ) : (
              <Text style={[styles.infoValue, { marginLeft: 0 }]}>{safe(formData.address)}</Text>
            )}
          </View>
        </View>

        <View style={[s.glassCard, styles.portalRow]}>
          <View style={styles.portalLeft}>
            <View
              style={[
                styles.shieldIcon,
                {
                  backgroundColor: formData.certificateDisabled ? GLASS.dangerSoft : GLASS.pill,
                },
              ]}
            >
              <MaterialIcons
                name={formData.certificateDisabled ? "lock" : "verified-user"}
                size={20}
                color={formData.certificateDisabled ? GLASS.danger : GLASS.primary}
              />
            </View>
            <View style={s.flex1}>
              <Text style={styles.portalTitle}>Certificate Portal</Text>
              <Text
                style={[
                  styles.portalSub,
                  { color: formData.certificateDisabled ? GLASS.danger : GLASS.primary },
                ]}
              >
                {formData.certificateDisabled ? "CERTIFICATE IS LOCKED" : "CERTIFICATE IS ACTIVE"}
              </Text>
            </View>
          </View>
          <Switch
            value={!formData.certificateDisabled}
            onValueChange={async (val) => {
              const ns = !val;
              try {
                await updateDoc(doc(db, "admissions", student.email.toLowerCase()), {
                  certificateDisabled: ns,
                });
                setFormData((p) => ({ ...p, certificateDisabled: ns }));
              } catch {
                Alert.alert("Error", "Update Failed");
              }
            }}
            trackColor={{ false: "#cbd5e1", true: "#93c5fd" }}
            thumbColor={!formData.certificateDisabled ? GLASS.primary : "#f4f3f4"}
          />
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  notFoundText: { fontWeight: "700", color: GLASS.muted, fontSize: 14 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  topBarTitle: { fontSize: 17, fontWeight: "800", color: GLASS.ink },
  iconBtn: { padding: 8, backgroundColor: GLASS.card, borderRadius: 999 },
  editActions: { flexDirection: "row", gap: 6 },
  editBtn: {
    backgroundColor: GLASS.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  editBtnText: { color: GLASS.white, fontWeight: "700", fontSize: 12 },
  cancelBtn: {
    backgroundColor: GLASS.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  cancelBtnText: { color: GLASS.sub, fontWeight: "700", fontSize: 12 },
  saveBtn: {
    backgroundColor: GLASS.sky,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  saveBtnText: { color: GLASS.white, fontWeight: "700", fontSize: 12 },

  glassCardContent: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: GLASS.pill },
  name: { fontSize: 17, fontWeight: "800", color: GLASS.ink, marginBottom: 2 },
  subText: { fontSize: 11.5, color: GLASS.sub, fontWeight: "700", marginBottom: 2 },
  branchText: { fontSize: 11, color: GLASS.primary, fontWeight: "800", marginBottom: 8 },
  idBadges: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  badge: {
    backgroundColor: GLASS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { fontSize: 9.5, fontWeight: "800", color: GLASS.primary },

  statsRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  glassStatBox: {
    flex: 1,
    backgroundColor: GLASS.card,
    borderRadius: 18,
    padding: 12,
    alignItems: "center",
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  statLabel: { fontSize: 9.5, fontWeight: "800", color: GLASS.muted, marginBottom: 2 },
  statValue: { fontSize: 11.5, fontWeight: "800", color: GLASS.ink },
  inputStatEdit: {
    backgroundColor: GLASS.tint,
    borderRadius: 8,
    width: "100%",
    height: 28,
    fontSize: 11.5,
    textAlign: "center",
    fontWeight: "700",
    color: GLASS.ink,
  },

  sectionTitle: { fontSize: 11, fontWeight: "800", color: GLASS.primary, marginBottom: 10 },
  infoRow: { paddingVertical: 9 },
  infoLabelContainer: { flexDirection: "row", alignItems: "center" },
  infoLabel: {
    fontSize: 9.5,
    fontWeight: "700",
    color: GLASS.muted,
    textTransform: "uppercase",
  },
  infoValue: { fontSize: 12.5, fontWeight: "700", color: GLASS.ink, marginTop: 3, marginLeft: 21 },
  inputEdit: {
    backgroundColor: GLASS.tint,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 36,
    fontSize: 12.5,
    color: GLASS.ink,
    marginTop: 4,
    marginLeft: 21,
  },
  addressGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  addressField: { width: "48%" },
  fullAddrBlock: { marginTop: 12, paddingTop: 4 },
  portalRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  portalLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  shieldIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  portalTitle: { fontSize: 13, fontWeight: "800", color: GLASS.ink },
  portalSub: { fontSize: 10, fontWeight: "700", marginTop: 2 },
  backBtn: {
    marginTop: 12,
    backgroundColor: GLASS.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  backBtnText: { color: GLASS.white, fontWeight: "700", fontSize: 12 },
});