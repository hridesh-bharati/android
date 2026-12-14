// src/firebase/nativeGoogleAuth.js
import { Platform, TurboModuleRegistry } from 'react-native';
import Constants from 'expo-constants';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { auth } from '../services/firebase';

let GoogleSigninModule = null;
let configuredClientId = null;

const resolveWebClientId = (explicitId) => {
  if (explicitId) return explicitId;
  const extra = Constants?.expoConfig?.extra || Constants?.manifest?.extra || {};
  return extra.googleWebClientId || process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || null;
};

const getGoogleSignin = () => {
  if (GoogleSigninModule) return GoogleSigninModule;
  if (Platform.OS === 'web') return null;

  // Avoid TurboModuleRegistry.getEnforcing invariant crash when native module is absent
  const nativeSpec = TurboModuleRegistry.get('RNGoogleSignin');
  if (!nativeSpec) return null;

  try {
    const pkg = require('@react-native-google-signin/google-signin');
    GoogleSigninModule = pkg?.GoogleSignin || null;
    return GoogleSigninModule;
  } catch {
    return null;
  }
};

export const configureNativeGoogleSignIn = (webClientId) => {
  const GoogleSignin = getGoogleSignin();
  const resolvedId = resolveWebClientId(webClientId);
  if (!GoogleSignin || !resolvedId || configuredClientId === resolvedId) {
    return;
  }
  GoogleSignin.configure({
    webClientId: resolvedId,
    offlineAccess: true,
  });
  configuredClientId = resolvedId;
};

export const signInWithNativeGoogle = async (webClientId) => {
  const GoogleSignin = getGoogleSignin();

  if (!GoogleSignin) {
    throw new Error(
      'RNGoogleSignin native module is not in this build. Build a new Development Build or APK after adding @react-native-google-signin/google-signin.'
    );
  }

  const resolvedId = resolveWebClientId(webClientId);
  if (!resolvedId) {
    throw new Error(
      'Missing googleWebClientId in app.json extra or EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID.'
    );
  }

  configureNativeGoogleSignIn(resolvedId);

  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const signInResult = await GoogleSignin.signIn();

  const idToken =
    signInResult?.data?.idToken || signInResult?.idToken || null;

  if (!idToken) {
    throw new Error(
      'Native Google idToken nahi mila. Web Client ID aur Android SHA-1 check karein.'
    );
  }

  const credential = GoogleAuthProvider.credential(idToken);
  const userCredential = await signInWithCredential(auth, credential);
  return userCredential.user;
};