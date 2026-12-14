// src/firebase/auth.js
import { Platform } from 'react-native';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  GithubAuthProvider,
  signInWithPopup,
  signInWithCredential,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { signInWithNativeGoogle } from './nativeGoogleAuth';

export const ADMIN_ALLOWED_EMAILS = [
  'hridesh027@gmail.com',
  'ajaytiwari4@gmail.com',
  'chauhansantosh045@gmail.com',
];

const normalizeEmail = (email = '') => email.trim().toLowerCase();

const ensureUserDoc = async (user, forcedRole) => {
  if (!user?.uid) return null;

  const email = normalizeEmail(user.email || '');
  const isAdmin = ADMIN_ALLOWED_EMAILS.includes(email);
  const role = forcedRole || (isAdmin ? 'admin' : 'student');

  const userRef = doc(db, 'users', user.uid);
  const snap = await getDoc(userRef);

  const payload = {
    email,
    name: user.displayName || (email ? email.split('@')[0] : 'Student'),
    photoURL: user.photoURL || null,
    updatedAt: Date.now(),
  };

  if (!snap.exists()) {
    await setDoc(userRef, {
      ...payload,
      role,
      createdAt: Date.now(),
    });
    return role;
  }

  const existingRole = snap.data()?.role;
  const finalRole = isAdmin ? 'admin' : existingRole || role;
  await setDoc(userRef, { ...payload, role: finalRole }, { merge: true });
  return finalRole;
};

/* AUTH LISTENER */
export const authListener = (cb) => onAuthStateChanged(auth, cb);

/* SIGNUP */
export const signupWithEmail = async (email, password, role = 'student') => {
  const cleanEmail = normalizeEmail(email);
  const desiredRole = role === 'admin' ? 'admin' : 'student';

  if (desiredRole === 'admin' && !ADMIN_ALLOWED_EMAILS.includes(cleanEmail)) {
    throw new Error('Unauthorized: You are not allowed to create admin account');
  }

  const res = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  await ensureUserDoc(res.user, desiredRole);
  return res.user;
};

/* LOGIN */
export const loginWithEmail = async (email, password) => {
  const cleanEmail = normalizeEmail(email);
  const res = await signInWithEmailAndPassword(auth, cleanEmail, password);
  await ensureUserDoc(res.user);
  return res.user;
};

/* GOOGLE LOGIN / SIGNUP (Native Android via @react-native-google-signin) */
export const loginWithGoogleAuth = async (idTokenOrWebClientId) => {
  let user;

  if (
    typeof idTokenOrWebClientId === 'string' &&
    idTokenOrWebClientId.startsWith('eyJ')
  ) {
    const credential = GoogleAuthProvider.credential(idTokenOrWebClientId);
    const res = await signInWithCredential(auth, credential);
    user = res.user;
  } else if (Platform.OS === 'web' && !idTokenOrWebClientId) {
    const provider = new GoogleAuthProvider();
    const res = await signInWithPopup(auth, provider);
    user = res.user;
  } else {
    user = await signInWithNativeGoogle(idTokenOrWebClientId);
  }

  await ensureUserDoc(user);
  return user;
};

/* GITHUB LOGIN / SIGNUP */
export const loginWithGithubAuth = async (tokenOrCredential) => {
  if (!tokenOrCredential) {
    throw new Error(
      'GitHub OAuth token/credential required on mobile. Pass GitHub access token or OAuth credential to loginWithGithubAuth(token).'
    );
  }

  const credential =
    typeof tokenOrCredential === 'string'
      ? GithubAuthProvider.credential(tokenOrCredential)
      : tokenOrCredential;

  const res = await signInWithCredential(auth, credential);
  await ensureUserDoc(res.user);
  return res.user;
};

/* GET ROLE */
export const getUserRole = async (uid) => {
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? snap.data().role || null : null;
  } catch {
    return null;
  }
};

/* UPDATE USER PROFILE */
export const updateUserProfileInDb = async (uid, data) => {
  if (!uid) return { success: false, error: 'Missing user id' };
  try {
    await setDoc(
      doc(db, 'users', uid),
      {
        ...data,
        updatedAt: Date.now(),
      },
      { merge: true }
    );
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

/* RESET PASSWORD */
export const resetPassword = async (email) => {
  const cleanEmail = normalizeEmail(email);
  return sendPasswordResetEmail(auth, cleanEmail);
};

/* LOGOUT */
export const logoutUser = () => signOut(auth);

/* CHECK IF USER IS ADMIN */
export const isUserAdmin = async (uid) => {
  if (!uid) return false;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return false;
    const userData = snap.data();
    return (
      userData.role === 'admin' ||
      ADMIN_ALLOWED_EMAILS.includes(normalizeEmail(userData.email))
    );
  } catch (error) {
    console.error('Error checking admin status:', error);
    return false;
  }
};

/* GET CURRENT USER PROFILE */
export const getCurrentUserProfile = async () => {
  const current = auth.currentUser;
  if (!current) return null;
  try {
    const snap = await getDoc(doc(db, 'users', current.uid));
    if (snap.exists()) {
      return {
        uid: current.uid,
        email: current.email,
        ...snap.data(),
      };
    }
  } catch (error) {
    console.error('Error fetching user profile:', error);
  }
  return null;
};