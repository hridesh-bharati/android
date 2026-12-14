import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import nodemailer from "nodemailer";

// Firebase Admin Initialization (Using Environment Variables)
if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
}

const db = getFirestore();

const COURSE_CONFIG = {
  "ADCA+": { duration: 18, monthly: 800, adm: 600 },
  "ADCA": { duration: 15, monthly: 700, adm: 500 },
  "DCA": { duration: 12, monthly: 700, adm: 500 },
  "DCAA": { duration: 6, monthly: 700, adm: 500 },
  "CCC": { duration: 3, monthly: 1000, adm: 500 },
  "CAC": { duration: 3, monthly: 1000, adm: 600 }
};

const parseAdmissionDate = (dateStr) => {
  if (!dateStr) return null;
  if (dateStr.includes("/")) {
    const parts = dateStr.split("/");
    if (parts.length === 3) {
      let [d, m, y] = parts.map(Number);
      if (y < 100) y += 2000;
      return new Date(y, m - 1, d);
    }
  }
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : d;
};

export default async function handler(req, res) {
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const admissionsSnapshot = await db.collection("admissions").get();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let sentCount = 0;

    for (const doc of admissionsSnapshot.docs) {
      const student = { id: doc.id, ...doc.data() };

      // Active / accepted students only
      if (!student.email || student.status === "canceled" || student.status === "done") continue;

      const baseDate = parseAdmissionDate(student.admissionDate);
      if (!baseDate) continue;

      // Get payments for student
      const paymentsSnap = await db.collection("admissions").doc(student.id).collection("payments").get();
      const payments = paymentsSnap.docs.map(d => d.data());

      const monthlyPaidCount = payments.filter(p => p.note === "Monthly Fee").length;
      const courseKey = (student.course || "").toUpperCase();
      const courseConf = COURSE_CONFIG[courseKey] || { duration: 6, monthly: 700 };

      // Stop if student finished all course months
      if (monthlyPaidCount >= courseConf.duration) continue;

      // Calculate Next Due Date based on admission date
      const dueDate = new Date(baseDate.getTime());
      dueDate.setMonth(dueDate.getMonth() + monthlyPaidCount);
      dueDate.setHours(0, 0, 0, 0);

      // Agar aaj ki date Due Date se aage/barabar ho gayi hai aur jama nahi hui
      if (today >= dueDate) {
        const formattedDue = dueDate.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric"
        });

        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 8px; padding: 20px;">
            <h2 style="color: #d32f2f; text-align: center;">दृष्टि कंप्यूटर सेंटर - फीस रिमाइंडर</h2>
            <p>नमस्ते <b>${student.name}</b>,</p>
            <p>आपके <b>${student.course || 'कंप्यूटर कोर्स'}</b> की मासिक फीस की तिथि <b>${formattedDue}</b> को समाप्त हो चुकी है।</p>
            <p><b>मासिक देय राशि:</b> ₹${courseConf.monthly}</p>
            <p>कृपया असुविधा से बचने के लिए अपनी फीस जल्द जमा करें।</p>
            <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
            <small style="color: #777;">Drishtee Computer Centre | Automated Fee Notification</small>
          </div>
        `;

        await transporter.sendMail({
          from: `"Drishtee Computer Centre" <${process.env.EMAIL_USER}>`,
          to: student.email,
          subject: `फीस देय सूचना (Due Reminder) - ${student.name}`,
          html: html,
        });

        sentCount++;
      }
    }

    return res.status(200).json({ success: true, emailsSent: sentCount });
  } catch (error) {
    console.error("Fee Due Cron Error:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
}