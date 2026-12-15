// functions/index.js
const functions = require("firebase-functions");
const admin = require("firebase-admin");
admin.initializeApp();

const db = admin.firestore();

const ADMIN_EMAILS = [
  "hridesh027@gmail.com",
  "ajaytiwari4@gmail.com",
  "chauhansantosh045@gmail.com",
];

/* ============================================================
   HELPER: Admin ke saare push tokens fetch karo
   ============================================================ */
async function getAdminTokens() {
  const tokens = [];
  try {
    // users collection se admin emails wale users ke tokens
    const usersSnap = await db.collection("users").get();
    usersSnap.forEach((doc) => {
      const data = doc.data() || {};
      const email = String(data.email || "").trim().toLowerCase();
      if (
        (data.role === "admin" || ADMIN_EMAILS.includes(email)) &&
        data.expoPushToken
      ) {
        tokens.push(data.expoPushToken);
      }
    });
  } catch (err) {
    console.log("getAdminTokens error:", err);
  }
  return tokens;
}

/* ============================================================
   HELPER: Student ka push token email se fetch karo
   ============================================================ */
async function getStudentToken(email) {
  if (!email) return null;
  const cleanEmail = String(email).trim().toLowerCase();
  try {
    const usersSnap = await db
      .collection("users")
      .where("email", "==", cleanEmail)
      .limit(1)
      .get();

    if (usersSnap.empty) return null;
    const data = usersSnap.docs[0].data() || {};
    return data.expoPushToken || null;
  } catch (err) {
    console.log("getStudentToken error:", err);
    return null;
  }
}

/* ============================================================
   HELPER: Expo Push API ko messages bhejo (batch)
   ============================================================ */
async function sendExpoPush(messages) {
  const valid = messages.filter(
    (m) => m.to && String(m.to).startsWith("ExponentPushToken")
  );
  if (!valid.length) return;

  try {
    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(valid),
    });
  } catch (err) {
    console.log("Expo push send error:", err);
  }
}

/* ============================================================
   1. Naya admission aane par admin ko push
   ============================================================ */
exports.onNewAdmission = functions.firestore
  .document("admissions/{docId}")
  .onCreate(async (snap) => {
    const data = snap.data() || {};
    const tokens = await getAdminTokens();
    if (!tokens.length) return null;

    const messages = tokens.map((token) => ({
      to: token,
      sound: "default",
      title: "New Admission Request",
      body: `${data.name || "Student"} applied for ${data.course || "course"}`,
      data: { route: "AdminPanel", screen: "Admissions" },
      priority: "high",
      channelId: "default",
    }));

    await sendExpoPush(messages);
    return null;
  });

/* ============================================================
   2. Admission approve hone par student ko push
   ============================================================ */
exports.onAdmissionApproved = functions.firestore
  .document("admissions/{docId}")
  .onUpdate(async (change) => {
    const before = change.before.data() || {};
    const after = change.after.data() || {};

    if (before.status !== "approved" && after.status === "approved") {
      const token = await getStudentToken(after.email);
      if (!token) return null;

      await sendExpoPush([
        {
          to: token,
          sound: "default",
          title: "Admission Approved 🎉",
          body: `Your admission for ${after.course || "your course"} is approved!`,
          data: { route: "StudentPanel" },
          priority: "high",
          channelId: "default",
        },
      ]);
    }
    return null;
  });

/* ============================================================
   3. Naya support query aane par admin ko push
   ============================================================ */
exports.onNewQuery = functions.firestore
  .document("studentQueries/{docId}")
  .onCreate(async (snap) => {
    const data = snap.data() || {};
    const tokens = await getAdminTokens();
    if (!tokens.length) return null;

    const preview = String(data.query || "").trim().slice(0, 60);
    const messages = tokens.map((token) => ({
      to: token,
      sound: "default",
      title: "New Support Query",
      body: `${data.fullName || "Student"}: ${preview}${preview.length >= 60 ? "..." : ""}`,
      data: { route: "AdminPanel", screen: "Queries" },
      priority: "high",
      channelId: "default",
    }));

    await sendExpoPush(messages);
    return null;
  });

/* ============================================================
   4. Fee overdue hone par student ko push
   ============================================================ */
exports.onFeeOverdue = functions.firestore
  .document("students/{docId}")
  .onUpdate(async (change) => {
    const before = change.before.data() || {};
    const after = change.after.data() || {};

    if (before.feeStatus !== "overdue" && after.feeStatus === "overdue") {
      const token = await getStudentToken(after.email);
      if (!token) return null;

      await sendExpoPush([
        {
          to: token,
          sound: "default",
          title: "Fee Payment Due",
          body: `Your fee of ₹${after.dueAmount || 0} is overdue. Please pay soon.`,
          data: { route: "FeePage", routeParams: { studentId: change.after.id } },
          priority: "high",
          channelId: "default",
        },
      ]);
    }
    return null;
  });

/* ============================================================
   5. Exam assign hone par student ko push
   ============================================================ */
exports.onExamAssigned = functions.firestore
  .document("studentExams/{docId}")
  .onCreate(async (snap) => {
    const data = snap.data() || {};
    const token = await getStudentToken(data.studentId);
    if (!token) return null;

    await sendExpoPush([
      {
        to: token,
        sound: "default",
        title: "New Exam Assigned",
        body: `${data.examTitle || "Exam"} is ready. Tap to start.`,
        data: { route: "ExamNavigator", routeParams: { examId: snap.id } },
        priority: "high",
        channelId: "default",
      },
    ]);
    return null;
  });

/* ============================================================
   6. Certificate ready hone par student ko push
   ============================================================ */
exports.onCertificateReady = functions.firestore
  .document("certificates/{docId}")
  .onCreate(async (snap) => {
    const data = snap.data() || {};
    const token = await getStudentToken(data.studentEmail);
    if (!token) return null;

    await sendExpoPush([
      {
        to: token,
        sound: "default",
        title: "Certificate Ready 🎓",
        body: `Your certificate for ${data.course || "course"} is ready!`,
        data: { route: "CertificateNavigator" },
        priority: "high",
        channelId: "default",
      },
    ]);
    return null;
  });