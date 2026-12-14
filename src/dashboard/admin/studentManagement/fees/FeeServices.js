// src/dashboard/admin/studentManagement/fees/FeeServices.js
import { db } from "../../../../services/firebase";
import { collection, addDoc, serverTimestamp, doc, deleteDoc } from "firebase/firestore";

export const COURSE_CONFIG = {
  ADCAIT: { duration: 18, monthly: 800, adm: 600 },
  ADCA: { duration: 15, monthly: 700, adm: 500 },
  DCA: { duration: 12, monthly: 700, adm: 500 },
  DCAA: { duration: 6, monthly: 700, adm: 500 },
  CCC: { duration: 3, monthly: 1000, adm: 500 },
  CAC: { duration: 3, monthly: 1000, adm: 600 },
};

export const FEE_GLASS = {
  primary: "#1d4ed8",
  sky: "#0284c7",
  ink: "#0f172a",
  sub: "#475569",
  muted: "#64748b",
  placeholder: "#94a3b8",
  white: "#ffffff",
  success: "#059669",
  successSoft: "rgba(209, 250, 229, 0.85)",
  danger: "#dc2626",
  dangerSoft: "rgba(254, 226, 226, 0.88)",
  amber: "#d97706",
  amberSoft: "rgba(254, 243, 199, 0.85)",
  pageGradient: ["#dbeafe", "#eff6ff", "#f8fafc"],
  card: "rgba(255, 255, 255, 0.94)",
  tint: "rgba(224, 242, 254, 0.72)",
  pill: "rgba(219, 234, 254, 0.88)",
  tab: "rgba(241, 245, 249, 0.92)",
};

export const getFeeLogic = (courseName, payments = []) => {
  const c = String(courseName || "")
    .toUpperCase()
    .trim();
  const normalizedKey = c === "ADCA+" ? "ADCAIT" : c;
  const conf = COURSE_CONFIG[normalizedKey] || { duration: 6, monthly: 700, adm: 500 };
  const netFee = conf.duration * conf.monthly + conf.adm;
  const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  return { ...conf, netFee, totalPaid, balance: netFee - totalPaid };
};

export const addPayment = async (studentEmail, data) => {
  if (!studentEmail) throw new Error("Student Email is required");
  const emailId = String(studentEmail).toLowerCase().trim();
  await addDoc(collection(db, "admissions", emailId, "payments"), {
    ...data,
    amount: Number(data.amount),
    createdAt: serverTimestamp(),
  });
};

export const deletePayment = async (studentIdentifier, pid) => {
  if (!studentIdentifier || !pid) {
    throw new Error("Student Identifier or Payment ID is missing");
  }
  const studentKey = String(studentIdentifier).toLowerCase().trim();
  const paymentDocRef = doc(db, "admissions", studentKey, "payments", pid);
  await deleteDoc(paymentDocRef);
};