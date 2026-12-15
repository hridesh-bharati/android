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
import { useSafeAreaInsets } from "react-native-safe-area-context";

const GRADIENT_COLORS = ["#004db1", "#0284c7"];
const PRIMARY = "#004db1";
const SURFACE = "#ffffff";
const BG = "#f8fafc";
const BORDER = "#e2e8f0";

const POLICY_SECTIONS = [
  {
    title: "1. Introduction & Scope",
    body: "Drishtee Institute of Information Technology (Drishtee Computer Centre, Regd. No: 14/2025, Darpan ID: UP/20250878051) operates the Drishtee mobile application (com.drishteeindia.drishteeapp) and official website (https://www.drishteeindia.com). This Privacy Policy explains how we collect, use, store, share, and protect personal data of students, applicants, and visitors in accordance with the Digital Personal Data Protection Act, 2023 (DPDP Act).",
  },
  {
    title: "2. Information We Collect",
    body: "• Personal Identification Data: Full name, father's/mother's name, date of birth, gender, email address, mobile number, and residential address submitted during admission or registration.\n• Authentication Data: Login credentials, OTP verification details, and Firebase Authentication identifiers.\n• Academic & Assessment Records: Course enrollment (CCC, O-Level, ADCA, DCA, Tally, Programming), attendance logs, mock test scores, CBT exam results, and issued certificates.\n• Media & Profile Uploads: Passport-size photographs and educational documents uploaded for ID cards and verification.\n• Fee & Transaction Data: Payment records, receipts, and transaction references (card/UPI details are processed by payment gateways and not stored by us).\n• Technical & Device Data: App version, device type, push notification tokens, IP/diagnostic logs, and permissions granted (Camera, Storage/Media, Microphone, Notifications).",
  },
  {
    title: "3. Purpose & Legal Basis of Processing",
    body: "We process your data based on your consent and for legitimate educational service delivery:\n• To process admissions, generate registration numbers, and verify certificates.\n• To conduct online exams/mock tests and publish results.\n• To track fee payments and issue digital receipts.\n• To send transactional notifications (admission approval, exam alerts, fee reminders, certificate alerts).\n• To maintain app security, prevent fraud, and provide technical support.",
  },
  {
    title: "4. Third-Party Services & Data Sharing",
    body: "We do not sell, rent, or trade personal data. Data is shared only with infrastructure providers strictly for service operation:\n• Google Firebase (Authentication & Cloud Firestore): Secure login, OTP/email auth, encrypted database, and push tokens.\n• Cloudinary: Cloud hosting of profile photos and certificate assets.\n• Payment Gateways (when applicable): Secure processing of fee transactions.\n• Expo Push Service: Delivery of app notifications using device push tokens.\nWe may disclose data if required by law or to protect legal rights.",
  },
  {
    title: "5. Data Security, Retention & Breach Notification",
    body: "We use HTTPS encryption, role-based access controls, and Firebase security rules so only authorized admins and the respective student can access records.\n• Academic/certificate verification records are retained permanently for credential validation.\n• Account and transactional data are retained while the account is active and for statutory/accounting periods after deletion.\n• In case of a personal data breach, affected users and the Data Protection Board of India will be notified as required under DPDP Act.",
  },
  {
    title: "6. Your Rights (DPDP Act, 2023)",
    body: "You have the right to:\n• Access, review, and correct your personal data.\n• Withdraw consent for non-essential processing.\n• Request erasure/deletion of your account and personal data.\n• Nominate a representative in case of death/incapacity.\n• Raise a grievance with our Grievance Officer.\nTo exercise these rights, contact us using the details in Section 10.",
  },
  {
    title: "7. Account & Data Deletion (Play Store Compliance)",
    body: "You can request permanent deletion of your account and associated personal data:\n• In-App: Go to Account/Settings and use the 'Delete Account' option (if available) or contact support from Help & Support.\n• Outside App (Web): Visit https://www.drishteeindia.com/delete-account and submit your registered email and registration number.\nVerified deletion requests are processed within 7 working days. Statutory academic/certificate records may be retained as required by law.",
  },
  {
    title: "8. Children's Privacy",
    body: "Our services are intended for students enrolling in computer/vocational courses. For applicants under 18 years of age, admission and data submission require verifiable parental or guardian consent. We do not knowingly collect data from children without such consent.",
  },
  {
    title: "9. Policy Updates",
    body: "We may update this Privacy Policy periodically to reflect institutional or legal requirements. Material changes will be notified via app notice or email. The latest version will always be available inside the app and at https://www.drishteeindia.com.",
  },
];

export default function PrivacyPolicyScreen() {
  const insets = useSafeAreaInsets();

  const openUrl = (url) => {
    Linking.openURL(url).catch(() => {});
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        { paddingTop: Math.max(insets.top, 16) + 12 },
      ]}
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
          <Text style={styles.badgeText}>GOOGLE PLAY & DPDP COMPLIANT</Text>
        </View>
        <Text style={styles.heroTitle}>Privacy Policy</Text>
        <Text style={styles.heroSub}>
          Effective Date: 1 January 2026 • Last Updated: 16 December 2026
        </Text>
      </LinearGradient>

      {POLICY_SECTIONS.map((sec) => (
        <View key={sec.title} style={styles.card}>
          <Text style={styles.secTitle}>{sec.title}</Text>
          <Text style={styles.secBody}>{sec.body}</Text>
        </View>
      ))}

      <View style={styles.card}>
        <Text style={styles.secTitle}>10. Grievance Officer & Contact Details</Text>
        <Text style={styles.secBody}>
          For privacy queries, data correction, consent withdrawal, or account deletion requests, contact our Grievance Officer:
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
          <Text style={styles.linkText}>+91 7267995307</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => openUrl("tel:+919918151032")}
          activeOpacity={0.75}
        >
          <MaterialIcons name="call" size={16} color={PRIMARY} />
          <Text style={styles.linkText}>+91 9918151032</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => openUrl("https://www.drishteeindia.com/delete-account")}
          activeOpacity={0.75}
        >
          <MaterialIcons name="delete-outline" size={16} color={PRIMARY} />
          <Text style={styles.linkText}>Request Account Deletion (Web)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => openUrl("https://www.drishteeindia.com")}
          activeOpacity={0.75}
        >
          <MaterialIcons name="language" size={16} color={PRIMARY} />
          <Text style={styles.linkText}>https://www.drishteeindia.com</Text>
        </TouchableOpacity>

        <Text style={styles.footerNote}>
          Last Updated: 16 December 2026 • Drishtee Computer Centre
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  content: {
    paddingHorizontal: 14,
    paddingBottom: 34,
    gap: 12,
  },
  hero: { borderRadius: 18, padding: 18 },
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
  heroTitle: { fontSize: 21, fontWeight: "800", color: "#ffffff" },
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
  footerNote: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    fontSize: 11,
    color: "#64748b",
    fontWeight: "600",
    textAlign: "center",
  },
});