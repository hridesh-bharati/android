// src/screens/PrivacyPolicyScreen.js
import React from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Linking,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialIcons } from "@expo/vector-icons";

const GRADIENT_COLORS = ["#004db1", "#0284c7"];
const PRIMARY = "#004db1";
const SURFACE = "#ffffff";
const BG = "#f8fafc";
const BORDER = "#e2e8f0";

const POLICY_SECTIONS = [
  {
    title: "1. Introduction & Scope",
    body: "Drishtee Institute of Information Technology (Drishtee Computer Centre, Regd. No: 14/2025 under The Indian Trust Act 1882) operates the Drishtee mobile application (com.drishteeindia.drishteeapp) and official website (https://www.drishteeindia.com). This Privacy Policy explains how we collect, use, store, and safeguard personal data of students, applicants, and visitors.",
  },
  {
    title: "2. Information We Collect",
    body: "• Personal Identification Data: Full name, father's/mother's name, date of birth, gender, email address, mobile number, and residential address submitted during admission or registration.\n• Academic & Assessment Records: Course enrollment (CCC, O-Level, ADCA, DCA, Tally, Programming), attendance logs, mock test scores, online examination results, and issued certificates.\n• Media & Profile Uploads: Student passport-size photographs and educational documents uploaded for ID cards and verification.\n• Technical & Device Data: App version, push notification tokens, and basic diagnostic logs required to maintain security and performance.",
  },
  {
    title: "3. How We Use Your Information",
    body: "• To process new admissions, generate registration numbers, and verify student certificates.\n• To conduct online CBT practice tests, exams, and publish academic results.\n• To track fee payments, generate digital fee receipts, and send important batch or exam notifications.\n• To provide technical support and prevent unauthorized account access.",
  },
  {
    title: "4. Third-Party Services & Data Storage",
    body: "We do not sell, rent, or trade your personal information to any third party. Your data is securely processed using trusted infrastructure providers:\n• Google Firebase (Authentication & Cloud Firestore): For secure login, encrypted database storage, and real-time academic syncing.\n• Cloudinary: For secure cloud hosting of student profile photos and certificates.\n• Payment Gateways (when applicable): For processing online course fee transactions securely.",
  },
  {
    title: "5. Data Security & Retention",
    body: "We implement strict role-based access controls, encrypted HTTPS transmission, and Firebase security rules so only authorized administrators and the respective student can access personal records. Academic and certificate verification records are retained to validate student credentials.",
  },
  {
    title: "6. Account & Data Deletion Rights (Play Store Compliance)",
    body: "Students and users have the right to review, update, or request permanent deletion of their app account and personal data. To request account or data deletion, email us at hridesh027@gmail.com or call +91 7267995307 with your registered email and registration number. Verified deletion requests are processed within 7 working days (excluding statutory academic verification records required by law).",
  },
  {
    title: "7. Children's Privacy",
    body: "Our services are intended for students enrolling in computer and vocational courses. For applicants under 18 years of age, admission and data submission are conducted with parental or guardian consent.",
  },
  {
    title: "8. Policy Updates",
    body: "We may update this Privacy Policy periodically to reflect institutional or legal requirements. Updated versions will be published inside the app and on https://www.drishteeindia.com.",
  },
];

export default function PrivacyPolicyScreen() {
  const openUrl = (url) => {
    Linking.openURL(url).catch(() => {});
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={GRADIENT_COLORS}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.badge}>
          <MaterialIcons name="privacy-tip" size={14} color="#ffffff" />
          <Text style={styles.badgeText}>GOOGLE PLAY & DATA PROTECTION COMPLIANT</Text>
        </View>
        <Text style={styles.heroTitle}>Privacy Policy</Text>
        <Text style={styles.heroSub}>
          Effective Date: January 1, 2026 • Last Updated: December 2026
        </Text>
      </LinearGradient>

      {POLICY_SECTIONS.map((sec) => (
        <View key={sec.title} style={styles.card}>
          <Text style={styles.secTitle}>{sec.title}</Text>
          <Text style={styles.secBody}>{sec.body}</Text>
        </View>
      ))}

      <View style={styles.card}>
        <Text style={styles.secTitle}>9. Grievance Officer & Contact Details</Text>
        <Text style={styles.secBody}>
          For privacy queries, data corrections, or account deletion requests, contact:
        </Text>
        <Text style={styles.addressText}>
          Drishtee Computer Centre, Paragpur Road, Near Sunshine School, Nichlaul, Maharajganj, UP - 273304
        </Text>

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => openUrl("mailto:hridesh027@gmail.com")}
          activeOpacity={0.75}
        >
          <MaterialIcons name="email" size={16} color={PRIMARY} />
          <Text style={styles.linkText}>hridesh027@gmail.com</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => openUrl("tel:+917267995307")}
          activeOpacity={0.75}
        >
          <MaterialIcons name="call" size={16} color={PRIMARY} />
          <Text style={styles.linkText}>+91 7267995307 / +91 9918151032</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => openUrl("https://www.drishteeindia.com")}
          activeOpacity={0.75}
        >
          <MaterialIcons name="language" size={16} color={PRIMARY} />
          <Text style={styles.linkText}>https://www.drishteeindia.com</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  content: {
    paddingTop: 60,
    paddingHorizontal: 14,
    paddingBottom: 34,
    gap: 12,
  },
  hero: {
    borderRadius: 18,
    padding: 18,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    marginBottom: 8,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#ffffff",
    letterSpacing: 0.4,
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#ffffff",
  },
  heroSub: {
    fontSize: 12,
    color: "#e0f2fe",
    marginTop: 4,
    fontWeight: "600",
  },
  card: {
    backgroundColor: SURFACE,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: BORDER,
  },
  secTitle: {
    fontSize: 14.5,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 6,
  },
  secBody: {
    fontSize: 12.5,
    lineHeight: 19,
    color: "#334155",
  },
  addressText: {
    fontSize: 12,
    lineHeight: 18,
    color: "#475569",
    fontWeight: "600",
    marginTop: 6,
    marginBottom: 8,
  },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  linkText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: PRIMARY,
  },
});