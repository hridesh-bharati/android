// src/dashboard/student/Certificate/StudentCertificate.js
import React, { useState, useEffect, useCallback, useContext } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { WebView } from "react-native-webview";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../../../services/firebase";
import { AuthContext } from "../../../context/AuthContext";
import { getCourseDetails } from "./courseData";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system/legacy";

const WATERMARK_IMG = require("../../../../assets/watermark.png");
const LOGO_IMG = require("../../../../assets/logo.png");
const SIGN_IMG = require("../../../../assets/signature.png");

const MONTH_NAMES = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
];

const toSafeText = (val, fallback = "") => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "object" && typeof val.toDate === "function") {
    return val.toDate().toISOString();
  }
  return String(val);
};

const formatDate = (dateValue) => {
  if (!dateValue) return "05 NOVEMBER 2025";
  try {
    const raw =
      typeof dateValue === "object" && typeof dateValue.toDate === "function"
        ? dateValue.toDate()
        : dateValue;

    let date;
    if (typeof raw === "string" && raw.includes("/")) {
      const [day, month, year] = raw.split("/");
      date = new Date(`${year}-${month}-${day}`);
    } else {
      date = new Date(raw);
    }

    if (Number.isNaN(date.getTime())) return toSafeText(raw, "05 NOVEMBER 2025");
    const day = String(date.getDate()).padStart(2, "0");
    return `${day} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
  } catch {
    return "05 NOVEMBER 2025";
  }
};

const getGradeFromPercentage = (percentage) => {
  if (percentage === null || percentage === undefined || String(percentage).trim() === "") {
    return "Excellent";
  }
  const percNum = parseFloat(toSafeText(percentage));
  if (Number.isNaN(percNum)) return "Excellent";
  if (percNum >= 81) return "Excellent";
  if (percNum >= 71) return "Very Good";
  if (percNum >= 51) return "Good";
  if (percNum >= 50) return "Satisfactory";
  return "Needs Improvement";
};

const getBase64FromAsset = async (module) => {
  try {
    const asset = Asset.fromModule(module);
    await asset.downloadAsync();
    if (!asset.localUri) return "";
    const base64 = await FileSystem.readAsStringAsync(asset.localUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return `data:image/png;base64,${base64}`;
  } catch {
    return "";
  }
};

const buildCertificateHTML = ({
  student,
  courseDetails,
  grade,
  modulesList,
  isPreview = false,
  logoBase64 = "",
  signBase64 = "",
  watermarkBase64 = "",
}) => {
  const studentPhoto = toSafeText(student.photoUrl, "https://placehold.co/100");
  const studentName = toSafeText(student.name, "RADHIKA PASWAN");
  const fatherName = toSafeText(student.fatherName, "MR.PRABHANSH PASWAN");
  const relationText = toSafeText(student.gender) === "Female" ? "D/O" : "S/O";
  const percentageText = toSafeText(student.percentage, "85");
  const regNoText = toSafeText(student.regNo, "DIIT124/ADCA/1406");
  const branchText = toSafeText(student.branch, "DIIT124");
  const issueDateText = formatDate(student.issueDate);

  const finalLogo = logoBase64 || "https://drishteeindia.com/images/icon/logo.png";
  const finalSign = signBase64 || "https://drishteeindia.com/images/vender/signature.png";
  const finalWatermark =
    watermarkBase64 || "https://drishteeindia.com/images/vender/logos.png";

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=${isPreview ? "1122" : "device-width"}, initial-scale=${isPreview ? "0.35" : "1.0"}, maximum-scale=5.0, user-scalable=yes" />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&family=Rubik:wght@500;700;800;900&display=swap" rel="stylesheet">
        <style>
          @page {
            size: A4 landscape !important;
            margin: 0 !important;
          }
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          html, body {
            width: 1122px;
            height: 794px;
            font-family: 'Poppins', Arial, sans-serif;
            background: #ffffff;
            overflow: hidden;
          }
          #certificate {
            width: 1122px;
            height: 794px;
            border: 11px solid rgb(11, 1, 56);
            padding: 10px 0 12px 0;
            position: relative;
            background: #ffffff;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            overflow: hidden;
          }
          #certificate::before {
            content: "";
            position: absolute;
            inset: 0;
            background: url("${finalWatermark}") no-repeat center center;
            background-size: 65% 65%;
            opacity: 0.14;
            z-index: 0;
            pointer-events: none;
          }
          #certificate > * { position: relative; z-index: 1; }

          .header-grid {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            height: 108px;
            padding: 0 16px;
          }
          .logo-box {
            width: 105px;
            display: flex;
            align-items: center;
            justify-content: flex-start;
          }
          .logo-box img {
            width: 95px;
            height: 95px;
            object-fit: contain;
          }
          .brand-center {
            display: flex;
            align-items: flex-start;
            justify-content: center;
            gap: 14px;
            flex: 1;
          }
          .brand-text { text-align: center; }
          .brand-text h1 {
            font-family: 'Rubik', Arial, sans-serif;
            font-weight: 900;
            font-size: 72px;
            color: rgb(11, 1, 56);
            letter-spacing: 2px;
            line-height: 0.95;
          }
          .brand-text p {
            color: #7f1d1d;
            font-size: 16px;
            font-weight: 700;
            margin-top: 2px;
          }
          .photo-box {
            width: 88px;
            height: 104px;
            border: 1px solid #cbd5e1;
            overflow: hidden;
            background: #fff;
            margin-top: 2px;
          }
          .photo-box img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }
          .reg-info {
            text-align: right;
            font-size: 13px;
            font-weight: 700;
            color: #111;
            line-height: 1.5;
            min-width: 240px;
          }

          .banner {
            background: rgb(11, 1, 56);
            color: #ffffff;
            text-align: center;
            font-family: Arial, Helvetica, sans-serif;
            font-weight: 900;
            font-size: 43px;
            letter-spacing: 1.6px;
            padding: 6px 0;
            margin: 2px 0;
            text-transform: uppercase;
            line-height: 1.05;
            width: 100%;
          }

          .body-section {
            text-align: center;
            display: flex;
            flex-direction: column;
            gap: 4px;
            padding: 0 26px;
          }
          .body-line {
            font-size: 23px;
            font-weight: 500;
            color: #111;
            line-height: 1.25;
            white-space: nowrap;
          }
          .highlight-red {
            font-family: Arial, Helvetica, sans-serif;
            font-weight: 900;
            color: #be0027;
            text-decoration: underline;
            text-transform: uppercase;
          }
          .student-name { font-size: 23.5px; }
          .course-title {
            font-family: Arial, Helvetica, sans-serif;
            font-weight: 900;
            font-size: 27px;
            color: #be0027;
            text-decoration: underline;
            text-transform: uppercase;
            margin: 1px 0;
          }
          .grade-line {
            font-size: 23px;
            font-weight: 600;
          }

          .modules-box {
            display: flex;
            align-items: flex-start;
            padding: 0 42px;
            margin-top: 4px;
            text-align: left;
          }
          .modules-title {
            width: 185px;
            font-size: 20px;
            font-weight: 800;
            color: rgb(27, 2, 68);
            flex-shrink: 0;
            line-height: 1.2;
          }
          .modules-grid {
            flex: 1;
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 2px 10px;
          }
          .module-item {
            font-size: 14.5px;
            font-weight: 700;
            color: #00062b;
            white-space: nowrap;
          }

          .footer-section {
            display: flex;
            flex-direction: column;
            gap: 4px;
            padding: 0 20px;
          }
          .sign-date-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            padding: 0 16px;
          }
          .sign-box { text-align: center; }
          .sign-box img {
            width: 150px;
            height: 44px;
            object-fit: contain;
          }
          .sign-title {
            font-size: 16px;
            font-weight: 800;
            color: rgb(27, 2, 68);
            margin-top: -4px;
          }
          .issue-date {
            font-size: 18px;
            font-weight: 800;
            color: #111;
            margin-bottom: 6px;
          }
          .issue-date span { color: rgb(27, 2, 68); }

          .reg-bar {
            display: flex;
            justify-content: space-between;
            font-size: 19px;
            font-weight: 800;
            color: rgb(11, 1, 56);
            padding: 4px 20px;
            border-top: 2px solid darkblue;
            border-bottom: 2px solid darkblue;
          }
          .grade-mark {
            background: #fee2e2;
            color: #7f1d1d;
            font-size: 14.5px;
            font-weight: 700;
            text-align: center;
            padding: 3px 0;
          }
          .institute-box {
            text-align: center;
            line-height: 1.2;
          }
          .institute-name {
            font-size: 19px;
            font-weight: 900;
            color: #0f172a;
          }
          .institute-unit {
            font-size: 15px;
            font-weight: 700;
            color: #be0027;
          }
          .institute-address {
            display: flex;
            justify-content: space-between;
            font-size: 13.5px;
            font-weight: 800;
            color: rgb(11, 1, 56);
            padding: 0 12px;
            margin-top: 1px;
          }
        </style>
      </head>
      <body>
        <div id="certificate">
          <div class="header-grid">
            <div class="logo-box">
              <img src="${finalLogo}" alt="Logo" crossorigin="anonymous" />
            </div>
            <div class="brand-center">
              <div class="brand-text">
                <h1>DRISHTEE</h1>
                <p>An ISO 9001:2008 Certified Institute</p>
              </div>
              <div class="photo-box">
                <img src="${studentPhoto}" alt="Student" crossorigin="anonymous" />
              </div>
            </div>
            <div class="reg-info">
              <div>Reg under The Indian trust act 1882</div>
              <div>Reg No - 14/2025</div>
              <div>Darpan ID : UP/20250878051</div>
            </div>
          </div>

          <div class="banner">CERTIFICATE OF COURSE COMPLETION</div>

          <div class="body-section">
            <div class="body-line">
              This certificate is awarded to Mr/Miss 
              <span class="highlight-red student-name">${studentName} ${relationText} ${fatherName}</span>
            </div>
            <div class="body-line">
              On the successfully completion of a <b>${toSafeText(courseDetails?.durationMonths, "15 Months")}</b> (${toSafeText(courseDetails?.hours, "580 Hrs.")}) course, titled
            </div>
            <div class="course-title">${toSafeText(courseDetails?.fullName, "Advanced Diploma in Computer Applications")}</div>
            <div class="grade-line">
              with grade & Percentage 
              <span class="highlight-red">${grade} & ${percentageText}%</span>
            </div>
            <div class="body-line" style="font-size: 22px;">
              Examination conducted on at all-india basis at <b>Maharajganj / U.P.</b>
            </div>
          </div>

          <div class="modules-box">
            <div class="modules-title">Modules<br/>Covered:</div>
            <div class="modules-grid">
              ${modulesList
                .map(
                  (m, idx) =>
                    `<div class="module-item"><b>${idx + 1}.</b> ${toSafeText(m)}</div>`
                )
                .join("")}
            </div>
          </div>

          <div class="footer-section">
            <div class="sign-date-row">
              <div class="sign-box">
                <img src="${finalSign}" alt="Sign" crossorigin="anonymous" />
                <div class="sign-title">Chief Exam Controller</div>
              </div>
              <div class="issue-date">
                Date of Issue : <span>${issueDateText}</span>
              </div>
            </div>

            <div class="reg-bar">
              <div>Student Reg No. : <span style="text-transform: uppercase;">${regNoText}</span></div>
              <div>Center Code : <span>${branchText}</span></div>
            </div>

            <div class="grade-mark">
              Grade Mark : Excellent (81% - 100%), Very Good (71% - 80%), Good (51% - 70%), Satisfactory (50% - 60%)
            </div>

            <div class="institute-box">
              <div class="institute-name">DRISHTEE INSTITUTE OF INFORMATION TECHNOLOGY</div>
              <div class="institute-unit">(An unit of Drishtee Educational &amp; welfare Trust)</div>
              <div class="institute-address">
                <span>Reg Office: Harredeeh, ward No.5, Nichalul, Distt-Maharajganj (273304)</span>
                <span>https://www.drishteeindia.com</span>
              </div>
            </div>
          </div>
        </div>
      </body>
    </html>
  `;
};

export default function StudentCertificate({ route, navigation, student: propStudent }) {
  const urlEmail = route?.params?.email;

  const authContext = useContext(AuthContext);
  const user = authContext?.user;
  const role = authContext?.role;
  const isAdmin =
    role === "admin" ||
    toSafeText(user?.email).toLowerCase() === "hridesh027@gmail.com";

  const [student, setStudent] = useState(propStudent || null);
  const [loading, setLoading] = useState(!propStudent);
  const [error, setError] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [logoBase64, setLogoBase64] = useState("");
  const [signBase64, setSignBase64] = useState("");
  const [watermarkBase64, setWatermarkBase64] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [l, s, w] = await Promise.all([
        getBase64FromAsset(LOGO_IMG),
        getBase64FromAsset(SIGN_IMG),
        getBase64FromAsset(WATERMARK_IMG),
      ]);
      if (mounted) {
        setLogoBase64(l);
        setSignBase64(s);
        setWatermarkBase64(w);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (propStudent) {
      setStudent(propStudent);
      setLoading(false);
      return;
    }

    if (!urlEmail) {
      setLoading(false);
      setError("STUDENT_NOT_FOUND");
      return;
    }

    const emailId = toSafeText(urlEmail).toLowerCase().trim();
    const docRef = doc(db, "admissions", emailId);

    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          setStudent({ id: docSnap.id, ...docSnap.data() });
          setError(null);
        } else {
          setError("STUDENT_NOT_FOUND");
        }
        setLoading(false);
      },
      (err) => {
        setError(toSafeText(err?.message, "Failed to load certificate"));
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [urlEmail, propStudent]);

  const downloadPDF = useCallback(async () => {
    if (!student || downloading) return;
    setDownloading(true);

    try {
      const courseDetails = getCourseDetails(student.course);
      const grade = getGradeFromPercentage(student.percentage);
      const modulesList = Array.isArray(courseDetails?.modules) ? courseDetails.modules : [];

      const pdfHtml = buildCertificateHTML({
        student,
        courseDetails,
        grade,
        modulesList,
        isPreview: false,
        logoBase64,
        signBase64,
        watermarkBase64,
      });

      if (Platform.OS === "web") {
        const printWindow = window.open("", "_blank");
        if (printWindow) {
          printWindow.document.write(pdfHtml);
          printWindow.document.close();
          printWindow.focus();
          setTimeout(() => {
            printWindow.print();
            printWindow.close();
          }, 500);
        }
      } else {
        const result = await Print.printToFileAsync({
          html: pdfHtml,
          width: 841.89,
          height: 595.28,
          base64: true,
        });

        if (result && result.base64) {
          const fileName = `certificate_${Date.now()}.pdf`;
          const newUri = `${FileSystem.documentDirectory}${fileName}`;

          await FileSystem.writeAsStringAsync(newUri, result.base64, {
            encoding: FileSystem.EncodingType.Base64,
          });

          await Sharing.shareAsync(newUri, {
            mimeType: "application/pdf",
            dialogTitle: "Download Certificate",
            UTI: "com.adobe.pdf",
          });
        }
      }
    } catch (err) {
      Alert.alert(
        "Error",
        err?.message || "Failed to generate PDF certificate. Please try again."
      );
    } finally {
      setDownloading(false);
    }
  }, [student, downloading, logoBase64, signBase64, watermarkBase64]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0284c7" />
        <Text style={styles.loadingText}>Loading certificate...</Text>
      </View>
    );
  }

  if (student?.certificateDisabled && !isAdmin) {
    return (
      <View style={styles.center}>
        <MaterialIcons name="lock" size={60} color="#ef4444" style={styles.mb12} />
        <Text style={styles.lockTitle}>Portal Access Locked</Text>
        <Text style={styles.lockSub}>Your certificate portal access is restricted by administration.</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation?.goBack()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (error === "STUDENT_NOT_FOUND" || !student) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFoundText}>Record Not Found</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation?.goBack()}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const courseDetails = getCourseDetails(student.course);
  const grade = getGradeFromPercentage(student.percentage);
  const modulesList = Array.isArray(courseDetails?.modules) ? courseDetails.modules : [];

  const previewHtml = buildCertificateHTML({
    student,
    courseDetails,
    grade,
    modulesList,
    isPreview: true,
    logoBase64,
    signBase64,
    watermarkBase64,
  });

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={[styles.downloadBtn, downloading && styles.downloadBtnDisabled]}
          onPress={downloadPDF}
          activeOpacity={0.8}
          disabled={downloading}
        >
          {downloading ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <View style={styles.btnContent}>
              <MaterialIcons name="download" size={16} color="#ffffff" style={styles.btnIcon} />
              <Text style={styles.downloadBtnText}>Download/Print PDF</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.webviewWrapper}>
        <WebView
          originWhitelist={["*"]}
          source={{ html: previewHtml }}
          style={styles.webview}
          scalesPageToFit={true}
          scrollEnabled={false}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          mixedContentMode="always"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc", padding: 7 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20, backgroundColor: "#f8fafc" },
  loadingText: { marginTop: 8, fontSize: 12, fontWeight: "600", color: "#64748b" },
  notFoundText: { fontSize: 16, fontWeight: "800", color: "#0f172a", marginBottom: 12 },
  mb12: { marginBottom: 12 },

  topBar: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", marginBottom: 8 },
  btnContent: { flexDirection: "row", alignItems: "center" },
  btnIcon: { marginRight: 6 },
  downloadBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgb(11, 1, 56)",
    paddingHorizontal: 16,
    paddingVertical: 10,
    minWidth: 210,
    justifyContent: "center",
    borderRadius: 4,
  },
  downloadBtnDisabled: { opacity: 0.6 },
  downloadBtnText: { fontSize: 12, fontWeight: "900", color: "#ffffff", letterSpacing: 0.3 },

  lockTitle: { fontSize: 18, fontWeight: "900", color: "#0f172a", marginBottom: 4 },
  lockSub: { fontSize: 12, color: "#64748b", textAlign: "center", marginBottom: 20 },
  backButton: { backgroundColor: "rgb(11, 1, 56)", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 4 },
  backButtonText: { color: "#ffffff", fontWeight: "800", fontSize: 12 },

  webviewWrapper: {
    width: "100%",
    aspectRatio: 1122 / 794,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    overflow: "hidden",
    alignSelf: "center",
  },
  webview: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
});