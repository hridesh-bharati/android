// src/screens/TermsConditionsScreen.js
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

const TERMS_SECTIONS = [
  {
    title: "1. Acceptance of Terms",
    body: "By downloading, accessing, or using the Drishtee mobile application or visiting https://www.drishteeindia.com, you agree to comply with these Terms & Conditions. These services are owned and managed by Drishtee Institute of Information Technology (Drishtee Computer Centre, Regd. No: 14/2025, Darpan ID: UP/20250878051).",
  },
  {
    title: "2. Student Accounts & Accuracy of Information",
    body: "• Students must provide accurate, complete, and authentic details during admission and registration.\n• You are responsible for maintaining the confidentiality of your login credentials and OTPs.\n• Any impersonation, submission of forged documents, or unauthorized access to admin/student portals will result in immediate account suspension.",
  },
  {
    title: "3. Admissions, Cancellation & Attendance",
    body: "• Course enrollment is confirmed only upon document verification and fee submission.\n• Admission cancellation requests must be submitted in writing/email to the administration before batch allocation.\n• Students must maintain regular attendance and follow lab discipline.",
  },
  {
    title: "4. Fees, Receipts & Refund Policy",
    body: "• Tuition and registration fees must be paid as per the selected course fee schedule.\n• Official digital receipts are generated inside the Student Dashboard for every verified payment.\n• Once admission is confirmed and study materials/classes are allocated, registration and tuition fees are non-transferable and non-refundable.\n• Exceptions: Duplicate online transactions, failed payments where amount was debited but enrollment not confirmed, or inability of the institute to provide the course will be resolved via refund or credit adjustment within 7-10 working days.",
  },
  {
    title: "5. Examinations & Academic Integrity",
    body: "• Online mock tests and CBT exams must be attempted fairly without cheating, screen tampering, or automated tools.\n• Any malpractice may lead to exam cancellation, suspension, or withholding of certificate.",
  },
  {
    title: "6. Certificates, Verification & Misuse",
    body: "• Course completion certificates are awarded only after fulfilling required attendance, practical assignments, and final examination criteria.\n• Employers and institutions can verify certificate authenticity through our official verification portal.\n• Forgery, unauthorized modification, or misuse of certificates will invite legal action and permanent blacklisting.",
  },
  {
    title: "7. Intellectual Property Rights",
    body: "All study notes, e-books, mock test banks, logos, software code, and UI designs on the Drishtee app and website are the exclusive intellectual property of Drishtee Computer Centre. Copying, redistributing, or reselling course materials without written permission is strictly prohibited.",
  },
  {
    title: "8. Digital Services & Technical Limitations",
    body: "While we strive for uninterrupted access to classes, mock tests, and digital portals, Drishtee Computer Centre is not liable for temporary service disruptions caused by internet outages, device issues, third-party server maintenance, or force majeure events. Scheduled maintenance will be notified where possible.",
  },
  {
    title: "9. Account Suspension & Appeal",
    body: "Accounts may be suspended for policy violations, fraudulent activity, or misuse of portals. Where appropriate, students will be informed of the reason and may submit an appeal to the administration within 7 days for review.",
  },
  {
    title: "10. Changes to Terms & Governing Law",
    body: "We may update these Terms periodically. Material changes will be notified via app notice or email. Continued use after changes constitutes acceptance. These Terms are governed by Indian laws, with exclusive jurisdiction of courts in Maharajganj, Uttar Pradesh.",
  },
];

export default function TermsConditionsScreen() {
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
          <MaterialIcons name="gavel" size={14} color="#ffffff" />
          <Text style={styles.badgeText}>OFFICIAL TERMS OF USE</Text>
        </View>
        <Text style={styles.heroTitle}>Terms & Conditions</Text>
        <Text style={styles.heroSub}>
          Drishtee Computer Centre • Nichlaul, Maharajganj (UP)
        </Text>
      </LinearGradient>

      {TERMS_SECTIONS.map((sec) => (
        <View key={sec.title} style={styles.card}>
          <Text style={styles.secTitle}>{sec.title}</Text>
          <Text style={styles.secBody}>{sec.body}</Text>
        </View>
      ))}

      <View style={styles.card}>
        <Text style={styles.secTitle}>11. Contact & Legal Support</Text>
        <Text style={styles.secBody}>
          For questions regarding these Terms & Conditions, contact our administrative office:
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
          onPress={() => openUrl("tel:+919918151032")}
          activeOpacity={0.75}
        >
          <MaterialIcons name="call" size={16} color={PRIMARY} />
          <Text style={styles.linkText}>+91 9918151032</Text>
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
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    marginTop: 4,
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