// src/screens/AboutScreen.js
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

const GRADIENT_COLORS = ["#004db1", "#0284c7", "#38bdf8"];
const PRIMARY = "#004db1";
const ACCENT = "#0284c7";
const SURFACE = "#ffffff";
const BG = "#f8fafc";
const BORDER = "#e2e8f0";

const HIGHLIGHTS = [
  { value: "19+ Yrs", label: "Since 2007" },
  { value: "5,000+", label: "Students" },
  { value: "50+", label: "Courses" },
  { value: "100%", label: "Practical Lab" },
];

const INSTITUTE_INFO = [
  { label: "Institute Name", value: "Drishtee Institute of Information Technology (Drishtee Computer Centre)" },
  { label: "Established", value: "2007 — Pioneer IT Training Ecosystem in Nichlaul, Maharajganj" },
  { label: "Legal Registration", value: "Registered under The Indian Trust Act 1882 • Regd. No: 14/2025" },
  { label: "NITI Aayog Darpan ID", value: "UP/20250878051" },
  { label: "Certification", value: "ISO 9001:2015 Certified & Govt. Recognized Institute" },
  { label: "Center Timings", value: "Monday – Saturday: 07:00 AM – 07:00 PM (Sunday Closed)" },
];

const ECOSYSTEM_FEATURES = [
  {
    icon: "computer",
    title: "Advanced Lab & Infrastructure",
    desc: "100% hands-on practical training with modern computing systems and live development labs.",
  },
  {
    icon: "auto-stories",
    title: "Industry-Ready Curriculum",
    desc: "Government-aligned and regularly updated syllabus covering software, accounting, and design.",
  },
  {
    icon: "fact-check",
    title: "Rigorous CBT Assessment Hub",
    desc: "Automated practice tests, online examinations, and instant verified digital certificates.",
  },
  {
    icon: "work-outline",
    title: "Career & Placement Support",
    desc: "Portfolio building, live project experience, resume guidance, and interview preparation.",
  },
];

const CORE_PROGRAMS = [
  {
    category: "Govt. & Diploma Tracks",
    items: "NIELIT CCC, O-Level, ADCA, DCA & MS Office Automation",
  },
  {
    category: "Accounting & Taxation",
    items: "Tally Prime with GST Compliance, E-Way Bill, TDS & Inventory Audit",
  },
  {
    category: "Full-Stack Web & App Dev",
    items: "HTML, CSS, JavaScript, React JS, Next.js, Angular, Node.js, MongoDB & Android Development",
  },
  {
    category: "Programming & Data Science",
    items: "C, C++, Core & Enterprise Java, Python, Machine Learning & Cyber Security",
  },
  {
    category: "Creative & UI Design",
    items: "Adobe Photoshop, CorelDRAW, Desktop Publishing (DTP) & UI/UX Layouts",
  },
];

const TEAM_MEMBERS = [
  {
    name: "Mr. Ajay Tiwari",
    role: "Director & Founder",
    bio: "IT expert leading academic vision and skill development since 2007.",
  },
  {
    name: "Santosh Chauhan",
    role: "Center Head",
    bio: "Oversees daily campus operations, batch scheduling, and student support.",
  },
  {
    name: "Manjesh Vishwakarma",
    role: "Accounts Manager",
    bio: "Manages institutional finance, fee administration, and student records.",
  },
  {
    name: "Hridesh Bharati",
    role: "MERN Stack Instructor & Developer",
    bio: "Full-stack developer and trainer for modern web and mobile technologies.",
  },
];

const BRANCHES = [
  {
    title: "Head Office (DIIT124)",
    address: "Paragpur Road, Near Sunshine School, Nichlaul, Maharajganj, Uttar Pradesh - 273304",
  },
  {
    title: "Associated Branch (DIIT125)",
    address: "Behind Pakli Mandi, Thuthibari, Maharajganj, Uttar Pradesh",
  },
];

const CONTACTS = [
  {
    icon: "call",
    label: "Admin Office",
    value: "+91 9918151032",
    url: "tel:+919918151032",
  },
  {
    icon: "support-agent",
    label: "Technical Support & Helpdesk",
    value: "+91 7267995307",
    url: "tel:+917267995307",
  },
  {
    icon: "email",
    label: "Official Email",
    value: "hridesh027@gmail.com",
    url: "mailto:hridesh027@gmail.com",
  },
  {
    icon: "language",
    label: "Official Website",
    value: "https://www.drishteeindia.com",
    url: "https://www.drishteeindia.com",
  },
];

function SectionCard({ icon, title, subtitle, children }) {
  return (
    <View style={styles.card}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionIconBox}>
          <MaterialIcons name={icon} size={18} color={PRIMARY} />
        </View>
        <View style={styles.sectionTitleWrap}>
          <Text style={styles.sectionTitle}>{title}</Text>
          {subtitle ? <Text style={styles.sectionSub}>{subtitle}</Text> : null}
        </View>
      </View>
      {children}
    </View>
  );
}

export default function AboutScreen() {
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
        <View style={styles.heroTag}>
          <MaterialIcons name="verified" size={14} color="#ffffff" />
          <Text style={styles.heroTagText}>ISO 9001:2015 CERTIFIED • EST. 2007</Text>
        </View>

        <Text style={styles.heroTitle}>Drishtee Computer Centre</Text>
        <Text style={styles.heroSubtitle}>
          Drishtee Institute of Information Technology — Bridging the digital divide in Nichlaul, Maharajganj for nearly two decades with practical, career-focused IT education.
        </Text>

        <View style={styles.statsGrid}>
          {HIGHLIGHTS.map((item) => (
            <View key={item.label} style={styles.statBox}>
              <Text style={styles.statValue}>{item.value}</Text>
              <Text style={styles.statLabel}>{item.label}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      <SectionCard
        icon="apartment"
        title="About the Institute"
        subtitle="Recognition, registration & campus schedule"
      >
        <Text style={styles.paragraph}>
          Established in 2007, Drishtee Computer Centre is a premier IT skill development ecosystem in Maharajganj, Uttar Pradesh. Through structured practical training, live projects, and automated CBT assessments, we transform students into industry-ready professionals.
        </Text>

        {INSTITUTE_INFO.map((row, idx) => (
          <View
            key={row.label}
            style={[styles.detailRow, idx === 0 && styles.noTopBorder]}
          >
            <Text style={styles.detailLabel}>{row.label}</Text>
            <Text style={styles.detailValue}>{row.value}</Text>
          </View>
        ))}
      </SectionCard>

      <SectionCard
        icon="stars"
        title="Why Learn at Drishtee"
        subtitle="Our practical training ecosystem"
      >
        {ECOSYSTEM_FEATURES.map((feat, idx) => (
          <View
            key={feat.title}
            style={[styles.featureRow, idx === 0 && styles.noTopBorder]}
          >
            <View style={styles.featureIcon}>
              <MaterialIcons name={feat.icon} size={17} color={ACCENT} />
            </View>
            <View style={styles.featureBody}>
              <Text style={styles.featureTitle}>{feat.title}</Text>
              <Text style={styles.featureDesc}>{feat.desc}</Text>
            </View>
          </View>
        ))}
      </SectionCard>

      <SectionCard
        icon="menu-book"
        title="Academic & Tech Programs"
        subtitle="50+ diploma, certification & coding tracks"
      >
        {CORE_PROGRAMS.map((prog, idx) => (
          <View
            key={prog.category}
            style={[styles.programBox, idx === 0 && styles.noTopBorder]}
          >
            <Text style={styles.programCat}>{prog.category}</Text>
            <Text style={styles.programItems}>{prog.items}</Text>
          </View>
        ))}
      </SectionCard>

      <SectionCard
        icon="groups"
        title="Leadership & Faculty"
        subtitle="Dedicated mentors guiding your career"
      >
        {TEAM_MEMBERS.map((member, idx) => (
          <View
            key={member.name}
            style={[styles.teamRow, idx === 0 && styles.noTopBorder]}
          >
            <View style={styles.teamTop}>
              <Text style={styles.teamName}>{member.name}</Text>
              <View style={styles.roleBadge}>
                <Text style={styles.roleText}>{member.role}</Text>
              </View>
            </View>
            <Text style={styles.teamBio}>{member.bio}</Text>
          </View>
        ))}
      </SectionCard>

      <SectionCard
        icon="location-on"
        title="Campus Locations & Contact"
        subtitle="Visit our centers or connect directly"
      >
        {BRANCHES.map((branch, idx) => (
          <View
            key={branch.title}
            style={[styles.branchBox, idx === 0 && styles.noTopBorder]}
          >
            <Text style={styles.branchTitle}>{branch.title}</Text>
            <Text style={styles.branchAddress}>{branch.address}</Text>
          </View>
        ))}

        <View style={styles.contactList}>
          {CONTACTS.map((item, idx) => (
            <TouchableOpacity
              key={item.label}
              style={[styles.contactRow, idx === 0 && styles.noTopBorder]}
              onPress={() => openUrl(item.url)}
              activeOpacity={0.75}
            >
              <View style={styles.contactIconWrap}>
                <MaterialIcons name={item.icon} size={17} color={PRIMARY} />
              </View>
              <View style={styles.contactBody}>
                <Text style={styles.contactLabel}>{item.label}</Text>
                <Text style={styles.contactValue}>{item.value}</Text>
              </View>
              <MaterialIcons name="north-east" size={16} color="#94a3b8" />
            </TouchableOpacity>
          ))}
        </View>
      </SectionCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  content: {
    paddingTop: 60,
    paddingHorizontal: 14,
    paddingBottom: 34,
    gap: 14,
  },
  hero: {
    borderRadius: 20,
    padding: 18,
  },
  heroTag: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.28)",
    marginBottom: 10,
  },
  heroTagText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#ffffff",
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#ffffff",
    letterSpacing: -0.2,
  },
  heroSubtitle: {
    fontSize: 12.5,
    lineHeight: 19,
    color: "#e0f2fe",
    marginTop: 6,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 16,
  },
  statBox: {
    width: "48.5%",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.25)",
  },
  statValue: {
    fontSize: 16,
    fontWeight: "900",
    color: "#ffffff",
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#e0f2fe",
    marginTop: 2,
  },

  card: {
    backgroundColor: SURFACE,
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: BORDER,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  sectionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#eff6ff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#dbeafe",
  },
  sectionTitleWrap: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    color: "#0f172a",
  },
  sectionSub: {
    fontSize: 11.5,
    color: "#64748b",
    marginTop: 1,
  },
  paragraph: {
    fontSize: 12.5,
    lineHeight: 19,
    color: "#334155",
    marginBottom: 10,
  },
  noTopBorder: {
    borderTopWidth: 0,
    paddingTop: 4,
  },

  detailRow: {
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    gap: 2,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748b",
  },
  detailValue: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#0f172a",
    lineHeight: 18,
  },

  featureRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  featureIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#f0f9ff",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  featureBody: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0f172a",
  },
  featureDesc: {
    fontSize: 12,
    lineHeight: 17.5,
    color: "#475569",
    marginTop: 2,
  },

  programBox: {
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    gap: 3,
  },
  programCat: {
    fontSize: 12.5,
    fontWeight: "800",
    color: PRIMARY,
  },
  programItems: {
    fontSize: 12,
    lineHeight: 17.5,
    color: "#334155",
    fontWeight: "600",
  },

  teamRow: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    gap: 4,
  },
  teamTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 6,
  },
  teamName: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#0f172a",
  },
  roleBadge: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#dbeafe",
  },
  roleText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: PRIMARY,
  },
  teamBio: {
    fontSize: 12,
    lineHeight: 17.5,
    color: "#475569",
  },

  branchBox: {
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    gap: 2,
  },
  branchTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#0f172a",
  },
  branchAddress: {
    fontSize: 12,
    lineHeight: 17.5,
    color: "#475569",
  },
  contactList: {
    marginTop: 6,
    backgroundColor: "#f8fafc",
    borderRadius: 12,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
  },
  contactIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  contactBody: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#64748b",
  },
  contactValue: {
    fontSize: 12.5,
    fontWeight: "700",
    color: PRIMARY,
    marginTop: 1,
  },
});