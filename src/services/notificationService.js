// src/services/notificationService.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  query,
  where,
  limit,
  doc,
  onSnapshot,
} from 'firebase/firestore';
import { db } from './firebase';

const READ_STORAGE_KEY = '@drishtee_read_notifications_v1';
const ADMIN_EMAILS = [
  'hridesh027@gmail.com',
  'ajaytiwari4@gmail.com',
  'chauhansantosh045@gmail.com',
];

export const NOTIFICATION_TYPES = {
  ADMISSION_PENDING: 'admission_pending',
  ADMISSION_APPROVED: 'admission_approved',
  FEE_DUE: 'fee_due',
  FEE_PAID: 'fee_paid',
  EXAM_SCHEDULED: 'exam_scheduled',
  EXAM_RESULT: 'exam_result',
  NEW_QUERY: 'new_query',
  NEW_MESSAGE: 'new_message',
  CERTIFICATE_READY: 'certificate_ready',
  NEW_STUDENT: 'new_student',
  GENERAL: 'general',
};

/* ============================================================
   PERSISTENT LOCAL READ STATE (AsyncStorage)
   ============================================================ */
const readNotificationIds = new Set();
let isReadCacheLoaded = false;
let readCachePromise = null;

export const loadReadNotificationIds = async () => {
  if (isReadCacheLoaded) return Array.from(readNotificationIds);
  if (readCachePromise) return readCachePromise;

  readCachePromise = (async () => {
    try {
      const raw = await AsyncStorage.getItem(READ_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          parsed.forEach((id) => id && readNotificationIds.add(id));
        }
      }
      isReadCacheLoaded = true;
    } catch (err) {
      console.log('Error loading read notifications:', err?.message || err);
    } finally {
      readCachePromise = null;
    }
    return Array.from(readNotificationIds);
  })();

  return readCachePromise;
};

const persistReadIds = async () => {
  try {
    await AsyncStorage.setItem(
      READ_STORAGE_KEY,
      JSON.stringify(Array.from(readNotificationIds).slice(-300))
    );
  } catch (err) {
    console.log('Error saving read notifications:', err?.message || err);
  }
};

export const markAsRead = async (id) => {
  if (!id) return;
  readNotificationIds.add(id);
  await persistReadIds();
};

export const markAllAsRead = async (ids = []) => {
  if (!Array.isArray(ids)) return;
  ids.forEach((id) => id && readNotificationIds.add(id));
  await persistReadIds();
};

export const isNotificationRead = (id) => Boolean(id && readNotificationIds.has(id));
export const getReadNotificationIds = () => Array.from(readNotificationIds);

/* ============================================================
   TIME & SORT HELPERS
   ============================================================ */
const toDateSafe = (timestamp) => {
  if (!timestamp) return new Date(0);
  if (typeof timestamp?.toDate === 'function') return timestamp.toDate();
  if (timestamp instanceof Date) {
    return Number.isNaN(timestamp.getTime()) ? new Date(0) : timestamp;
  }
  if (typeof timestamp === 'number') {
    const d = new Date(timestamp);
    return Number.isNaN(d.getTime()) ? new Date(0) : d;
  }
  if (typeof timestamp === 'string') {
    const parsed = new Date(timestamp);
    return Number.isNaN(parsed.getTime()) ? new Date(0) : parsed;
  }
  return new Date(0);
};

export const formatRelativeTime = (timestamp) => {
  if (!timestamp) return 'Just now';
  const date = toDateSafe(timestamp);
  if (date.getTime() === 0) return 'Just now';

  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const sortByNewest = (list = []) =>
  [...list].sort(
    (a, b) => toDateSafe(b?.timestamp).getTime() - toDateSafe(a?.timestamp).getTime()
  );

const safeEmit = (onUpdate, items = []) => {
  if (typeof onUpdate !== 'function') {
    console.log('Notification subscription warning: onUpdate callback is not a function');
    return;
  }
  try {
    onUpdate(Array.isArray(items) ? items : []);
  } catch (err) {
    console.log('Notification onUpdate callback error:', err?.message || err);
  }
};

/* ============================================================
   REAL-TIME SUBSCRIPTION FOR ADMIN NOTIFICATIONS
   ============================================================ */
export const subscribeToAdminNotifications = (onUpdate) => {
  if (typeof onUpdate !== 'function') {
    console.log('subscribeToAdminNotifications requires a callback function');
    return () => {};
  }

  let active = true;
  const buckets = {
    admissions: [],
    queries: [],
    fees: [],
  };

  const emitCombined = () => {
    if (!active) return;
    const merged = sortByNewest([
      ...buckets.admissions,
      ...buckets.queries,
      ...buckets.fees,
    ]).map((item) => ({
      ...item,
      read: Boolean(item.read || readNotificationIds.has(item.id)),
    }));
    safeEmit(onUpdate, merged);
  };

  loadReadNotificationIds().then(() => {
    if (active) emitCombined();
  });

  const unsubAdmissions = onSnapshot(
    query(collection(db, 'admissions'), where('status', '==', 'pending'), limit(25)),
    (snap) => {
      if (!active || !snap?.docs) return;
      buckets.admissions = snap.docs.map((docSnap) => {
        const data = docSnap.data() || {};
        return {
          id: `adm_${docSnap.id}`,
          type: NOTIFICATION_TYPES.ADMISSION_PENDING,
          title: 'New Admission Request',
          message: `${data.name || 'A student'} applied for ${data.course || 'a course'}`,
          timestamp: data.createdAt || data.appliedDate || Date.now(),
          read: false,
          actionable: true,
          route: 'AdminPanel',
          routeParams: { screen: 'Admissions' },
          meta: { applicationId: data.applicationId, email: docSnap.id },
        };
      });
      emitCombined();
    },
    (err) => console.log('Admin admissions listener error:', err?.message || err)
  );

  const unsubQueries = onSnapshot(
    query(collection(db, 'studentQueries'), where('status', '==', 'pending'), limit(25)),
    (snap) => {
      if (!active || !snap?.docs) return;
      buckets.queries = snap.docs.map((docSnap) => {
        const data = docSnap.data() || {};
        const preview = String(data.query || '').trim().slice(0, 65);
        return {
          id: `qry_${docSnap.id}`,
          type: NOTIFICATION_TYPES.NEW_QUERY,
          title: 'New Support Query',
          message: `${data.fullName || 'Student'}: ${preview}${preview.length >= 65 ? '...' : ''}`,
          timestamp: data.timestamp || data.createdAt || Date.now(),
          read: false,
          actionable: true,
          route: 'AdminPanel',
          routeParams: { screen: 'Queries' },
          meta: { queryId: docSnap.id, mobile: data.mobile },
        };
      });
      emitCombined();
    },
    (err) => console.log('Admin queries listener error:', err?.message || err)
  );

  const unsubFees = onSnapshot(
    query(collection(db, 'students'), where('feeStatus', '==', 'overdue'), limit(20)),
    (snap) => {
      if (!active || !snap?.docs) return;
      buckets.fees = snap.docs.map((docSnap) => {
        const data = docSnap.data() || {};
        return {
          id: `fee_${docSnap.id}`,
          type: NOTIFICATION_TYPES.FEE_DUE,
          title: 'Fee Overdue',
          message: `${data.name || 'Student'} (${data.regNo || 'N/A'}) - Rs ${data.dueAmount || 0} pending`,
          timestamp: data.updatedAt || data.feeDueDate || Date.now(),
          read: false,
          actionable: true,
          route: 'FeePage',
          routeParams: { studentId: docSnap.id },
          meta: { regNo: data.regNo, amount: data.dueAmount },
        };
      });
      emitCombined();
    },
    (err) => console.log('Admin fees listener error:', err?.message || err)
  );

  return () => {
    active = false;
    unsubAdmissions?.();
    unsubQueries?.();
    unsubFees?.();
  };
};

/* ============================================================
   REAL-TIME SUBSCRIPTION FOR STUDENT NOTIFICATIONS
   ============================================================ */
export const subscribeToStudentNotifications = (userEmail, onUpdate) => {
  if (typeof onUpdate !== 'function') {
    console.log('subscribeToStudentNotifications requires a callback function');
    return () => {};
  }

  const cleanEmail = String(userEmail || '').trim().toLowerCase();
  if (!cleanEmail) {
    safeEmit(onUpdate, []);
    return () => {};
  }

  let active = true;
  const buckets = {
    admission: [],
    payments: [],
    exams: [],
    certificates: [],
  };

  const emitCombined = () => {
    if (!active) return;
    const merged = sortByNewest([
      ...buckets.admission,
      ...buckets.payments,
      ...buckets.exams,
      ...buckets.certificates,
    ]).map((item) => ({
      ...item,
      read: Boolean(item.read || readNotificationIds.has(item.id)),
    }));
    safeEmit(onUpdate, merged);
  };

  loadReadNotificationIds().then(() => {
    if (active) emitCombined();
  });

  const unsubAdmission = onSnapshot(
    doc(db, 'admissions', cleanEmail),
    (snap) => {
      if (!active) return;
      if (!snap?.exists?.()) {
        buckets.admission = [];
        emitCombined();
        return;
      }

      const data = snap.data() || {};
      if (data.status === 'approved') {
        buckets.admission = [
          {
            id: `adm_approved_${cleanEmail}`,
            type: NOTIFICATION_TYPES.ADMISSION_APPROVED,
            title: 'Admission Approved',
            message: `Your admission for ${data.course || 'your course'} is approved.`,
            timestamp: data.approvedAt || data.updatedAt || data.createdAt || Date.now(),
            read: false,
            actionable: true,
            route: 'StudentPanel',
            meta: { course: data.course },
          },
        ];
      } else if (data.status === 'pending') {
        buckets.admission = [
          {
            id: `adm_pending_${cleanEmail}`,
            type: NOTIFICATION_TYPES.ADMISSION_PENDING,
            title: 'Application Under Review',
            message: `Your admission for ${data.course || 'your course'} is pending approval.`,
            timestamp: data.createdAt || data.appliedDate || Date.now(),
            read: true,
            actionable: false,
            route: 'StudentPanel',
            meta: { course: data.course },
          },
        ];
      } else {
        buckets.admission = [];
      }
      emitCombined();
    },
    (err) => console.log('Student admission listener error:', err?.message || err)
  );

  const unsubPayments = onSnapshot(
    query(collection(db, 'admissions', cleanEmail, 'payments'), limit(10)),
    (snap) => {
      if (!active || !snap?.docs) return;
      buckets.payments = snap.docs.map((docSnap) => {
        const data = docSnap.data() || {};
        return {
          id: `pay_${docSnap.id}`,
          type: NOTIFICATION_TYPES.FEE_PAID,
          title: 'Fee Payment Received',
          message: `Rs ${data.amount || 0} paid via ${data.method || 'Cash'}. ${data.note || ''}`.trim(),
          timestamp: data.date || data.createdAt || Date.now(),
          read: false,
          actionable: false,
          route: 'StudentPanel',
          meta: { amount: data.amount },
        };
      });
      emitCombined();
    },
    (err) => console.log('Student payments listener error:', err?.message || err)
  );

  const unsubExams = onSnapshot(
    query(collection(db, 'studentExams'), where('studentId', '==', cleanEmail), limit(15)),
    (snap) => {
      if (!active || !snap?.docs) return;
      buckets.exams = snap.docs
        .map((docSnap) => {
          const data = docSnap.data() || {};
          if (data.status === 'assigned') {
            return {
              id: `sexam_${docSnap.id}`,
              type: NOTIFICATION_TYPES.EXAM_SCHEDULED,
              title: 'New Exam Assigned',
              message: `${data.examTitle || 'Exam'} is ready. Tap to start.`,
              timestamp: data.assignedAt || data.createdAt || Date.now(),
              read: false,
              actionable: true,
              route: 'ExamNavigator',
              meta: { examId: docSnap.id },
            };
          }
          if (data.status === 'completed' && data.score !== undefined) {
            return {
              id: `sresult_${docSnap.id}`,
              type: NOTIFICATION_TYPES.EXAM_RESULT,
              title: 'Exam Result Declared',
              message: `You scored ${data.score}% in ${data.examTitle || 'your exam'}.`,
              timestamp: data.completedAt || data.updatedAt || Date.now(),
              read: false,
              actionable: true,
              route: 'ExamNavigator',
              meta: { score: data.score },
            };
          }
          return null;
        })
        .filter(Boolean);
      emitCombined();
    },
    (err) => console.log('Student exams listener error:', err?.message || err)
  );

  const unsubCerts = onSnapshot(
    query(collection(db, 'certificates'), where('studentEmail', '==', cleanEmail), limit(10)),
    (snap) => {
      if (!active || !snap?.docs) return;
      buckets.certificates = snap.docs.map((docSnap) => {
        const data = docSnap.data() || {};
        return {
          id: `cert_${docSnap.id}`,
          type: NOTIFICATION_TYPES.CERTIFICATE_READY,
          title: 'Certificate Ready',
          message: `Your certificate for ${data.course || 'course'} is ready.`,
          timestamp: data.issuedAt || data.createdAt || Date.now(),
          read: false,
          actionable: true,
          route: 'CertificateNavigator',
          meta: { certificateId: docSnap.id },
        };
      });
      emitCombined();
    },
    (err) => console.log('Student certificates listener error:', err?.message || err)
  );

  return () => {
    active = false;
    unsubAdmission?.();
    unsubPayments?.();
    unsubExams?.();
    unsubCerts?.();
  };
};

/* ============================================================
   ROLE-BASED REAL-TIME SUBSCRIPTION ENTRY POINT
   ============================================================ */
export const subscribeToRoleNotifications = (user, role, onUpdate) => {
  if (typeof onUpdate !== 'function') {
    console.log('subscribeToRoleNotifications requires a callback function');
    return () => {};
  }

  if (!user?.email) {
    safeEmit(onUpdate, []);
    return () => {};
  }

  const cleanEmail = String(user.email).trim().toLowerCase();
  const isAdmin = role === 'admin' || ADMIN_EMAILS.includes(cleanEmail);

  if (isAdmin) {
    return subscribeToAdminNotifications(onUpdate);
  }
  return subscribeToStudentNotifications(cleanEmail, onUpdate);
};