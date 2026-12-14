import React, { useContext, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { doc, onSnapshot } from 'firebase/firestore';

import { db, auth } from '../services/firebase';
import { AuthContext, ADMIN_EMAILS } from '../context/AuthContext';
import { NotificationProvider, useNotifications } from '../context/NotificationContext';
import { navigationRef } from '../services/NavigationService';
import Loader from './Loader';

import Login from '../auth/Login';
import Signup from '../auth/Signup';
import ForgotPassword from '../auth/ForgotPassword';

import HomeScreen from '../screens/HomeScreen';
import AboutScreen from '../screens/AboutScreen';
import AccountScreen from '../screens/AccountScreen';
import SettingsScreen from '../screens/SettingsScreen';
import PrivacyPolicyScreen from '../screens/PrivacyPolicyScreen';
import TermsConditionsScreen from '../screens/TermsConditionsScreen';
import CoursesScreen from '../screens/CoursesScreen';
import AdmissionScreen from '../screens/AdmissionScreen';
import ProfileScreen from '../screens/ProfileScreen';

import AdminDashboard from '../dashboard/admin/AdminDashboard';
import StudentDashboard from '../dashboard/student/StudentDashboard';
import FeePage from '../dashboard/admin/studentManagement/fees/FeePage';
import StudentProfile from '../dashboard/admin/studentManagement/StudentProfile';
import AdmissionProvider from '../dashboard/admin/studentManagement/AdmissionProvider';
import PrivecySecurity from '../dashboard/student/PrivecySecurity';
import Profile from '../dashboard/student/Profile';

import ExamNavigator from '../dashboard/student/exams/ExamNavigator';
import PracticeNavigator from '../dashboard/student/practice/PracticeNavigator';
import NotesDownload from '../components/notes/NotesDownload';
import QueriesForm from '../components/QueriesForm';
import TeamScreen from '../screens/TeamScreen';
import Verification from '../screens/VerificationScreen';
import GalleryScreen from '../components/gallery/GalleryScreen';
import ChatScreen from '../components/ChatScreen';
import AdminExamNavigator from '../dashboard/admin/examManagement/ExamNavigator';
import CertificateNavigator from '../dashboard/student/Certificate/CertificateNavigator';

import NotificationBanner from '../components/NotificationBanner';

const NAV = {
  primary: '#1d4ed8',
  sky: '#0284c7',
  activePill: 'rgba(29, 78, 216, 0.12)',
  inactive: '#64748b',
  white: '#ffffff',
  surface: '#f8fafc',
  glassBar: 'rgba(255, 255, 255, 0.92)',
};

const PHOTO_KEYS = ['photoURL', 'photoUrl', 'profile_pic', 'profilePic', 'avatar', 'image'];

const TAB_CONFIG = {
  Home: { label: 'Home', icon: 'home-variant', outline: 'home-variant-outline' },
  Courses: { label: 'Courses', icon: 'book-open-variant', outline: 'book-open-page-variant-outline' },
  Admission: { label: 'Admission', icon: 'clipboard-check', outline: 'clipboard-check-outline' },
  Notes: { label: 'Notes', icon: 'file-document', outline: 'file-document-outline' },
  DashboardTab: { label: 'Account', icon: 'account-circle', outline: 'account-circle-outline' },
};

const TAB_SCREENS = [
  { name: 'Home', component: HomeScreen },
  { name: 'Courses', component: CoursesScreen },
  { name: 'Admission', component: AdmissionScreen },
  { name: 'Notes', component: NotesDownload },
  { name: 'DashboardTab', component: ProfileScreen, label: 'Account' },
];

function StudentProfileWithProvider(props) {
  return (
    <AdmissionProvider>
      <StudentProfile {...props} />
    </AdmissionProvider>
  );
}

const RAW_STACK_SCREENS = [
  { name: 'Account', component: AccountScreen },
  { name: 'AboutScreen', component: AboutScreen },
  { name: 'SettingsScreen', component: SettingsScreen },
  { name: 'PrivacyPolicy', component: PrivacyPolicyScreen },
  { name: 'TermsConditions', component: TermsConditionsScreen },
  { name: 'Login', component: Login },
  { name: 'Signup', component: Signup },
  { name: 'ForgotPassword', component: ForgotPassword },
  { name: 'AdminPanel', component: AdminDashboard },
  { name: 'StudentPanel', component: StudentDashboard },
  { name: 'FeePage', component: FeePage },
  { name: 'StudentProfile', component: StudentProfileWithProvider },
  { name: 'Profile', component: Profile },
  { name: 'TeamScreen', component: TeamScreen },
  { name: 'Verification', component: Verification },
  { name: 'Gallery', component: GalleryScreen },
  { name: 'ChatScreen', component: ChatScreen },
  { name: 'PrivecySecurity', component: PrivecySecurity },
  { name: 'ExamModule', component: AdminExamNavigator },
  { name: 'ExamNavigator', component: ExamNavigator },
  { name: 'PracticeNavigator', component: PracticeNavigator },
  { name: 'CertificateNavigator', component: CertificateNavigator },
  { name: 'ContactUs', component: QueriesForm },
];

const STACK_SCREENS = RAW_STACK_SCREENS.filter(
  (scr) => scr && scr.name && typeof scr.component === 'function'
);

const Tab = createMaterialTopTabNavigator();
const Stack = createNativeStackNavigator();

const toSafeText = (val, fallback = '') => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  try {
    return JSON.stringify(val);
  } catch {
    return fallback;
  }
};

function GlobalBanner() {
  const { bannerNotification, dismissBanner } = useNotifications() || {};
  return <NotificationBanner notification={bannerNotification} onDismiss={dismissBanner} />;
}

function extractPhoto(obj) {
  if (!obj || typeof obj !== 'object') return '';
  for (const key of PHOTO_KEYS) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim()) return val.trim();
  }
  return '';
}

function useDocPhoto(collectionName, docId, tag) {
  const [photo, setPhoto] = useState('');

  useEffect(() => {
    if (!docId || !db) {
      setPhoto('');
      return undefined;
    }
    return onSnapshot(
      doc(db, collectionName, docId),
      (snap) => setPhoto(snap.exists() ? extractPhoto(snap.data()) : ''),
      (err) => console.warn(`${tag} avatar sync error:`, err?.message || err)
    );
  }, [collectionName, docId, tag]);

  return photo;
}

function CustomBottomTabBar({ state, descriptors, navigation }) {
  const { user, role, userProfile, profile } = useContext(AuthContext) || {};
  const [imgFailed, setImgFailed] = useState(false);

  const routes = Array.isArray(state?.routes) ? state.routes : [];
  const currentUser = user || auth?.currentUser;
  const activeUid = currentUser?.uid;
  const activeEmail = currentUser?.email?.trim().toLowerCase();

  const userDocPhoto = useDocPhoto('users', activeUid, 'users doc');
  const admissionPhoto = useDocPhoto('admissions', activeEmail, 'admissions doc');

  const avatarUri = (
    userDocPhoto ||
    admissionPhoto ||
    extractPhoto(userProfile) ||
    extractPhoto(profile) ||
    extractPhoto(user) ||
    extractPhoto(auth?.currentUser) ||
    ''
  ).trim();

  useEffect(() => setImgFailed(false), [avatarUri]);

  const adminList = Array.isArray(ADMIN_EMAILS) ? ADMIN_EMAILS : [];

  return (
    <View style={styles.outer} pointerEvents="box-none">
      <View style={styles.floatingGlassBar}>
        {routes.map((route, index) => {
          const isFocused = state?.index === index;
          const cfg = TAB_CONFIG[route.name] || TAB_CONFIG.DashboardTab;
          const color = isFocused ? NAV.primary : NAV.inactive;
          const showAvatar =
            route.name === 'DashboardTab' && currentUser && avatarUri && !imgFailed;

          const onPress = () => {
            if (route.name === 'DashboardTab') {
              if (!currentUser) return navigation.navigate('Login');
              const email = currentUser.email?.trim().toLowerCase();
              const isAdmin = role === 'admin' || adminList.includes(email);
              return navigation.navigate(isAdmin ? 'AdminPanel' : 'StudentPanel');
            }
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const customLabel = descriptors?.[route.key]?.options?.tabBarLabel;
          const tabLabel = toSafeText(customLabel || cfg.label, 'Tab');

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              style={styles.tabTouch}
              activeOpacity={0.8}
            >
              <View style={[styles.tabPill, isFocused && styles.tabPillActive]}>
                {showAvatar ? (
                  <Image
                    source={{ uri: avatarUri }}
                    style={[styles.avatar, isFocused && styles.avatarActive]}
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  <MaterialCommunityIcons
                    name={isFocused ? cfg.icon : cfg.outline}
                    size={21}
                    color={color}
                  />
                )}
                <Text
                  numberOfLines={1}
                  style={[styles.label, { color }, isFocused && styles.labelActive]}
                >
                  {tabLabel}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function MainTabNavigator() {
  return (
    <Tab.Navigator
      tabBarPosition="bottom"
      keyboardDismissMode="on-drag"
      tabBar={(props) => <CustomBottomTabBar {...props} />}
      style={styles.transparentBg}
      sceneContainerStyle={styles.transparentBg}
      screenOptions={{ swipeEnabled: true, lazy: true, lazyPreloadDistance: 1 }}
    >
      {TAB_SCREENS.map((scr) => (
        <Tab.Screen
          key={scr.name}
          name={scr.name}
          component={scr.component}
          options={scr.label ? { tabBarLabel: scr.label } : undefined}
        />
      ))}
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { loading } = useContext(AuthContext) || {};

  if (loading) {
    return (
      <View style={styles.loader}>
        <Loader color={NAV.primary} dotSize={11} />
      </View>
    );
  }

  return (
    <NotificationProvider>
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            gestureEnabled: true,
            animation: 'slide_from_right',
            contentStyle: { backgroundColor: NAV.surface },
          }}
          initialRouteName="MainTabs"
        >
          <Stack.Screen name="MainTabs" component={MainTabNavigator} />
          {STACK_SCREENS.map((scr) => (
            <Stack.Screen key={scr.name} name={scr.name} component={scr.component} />
          ))}
        </Stack.Navigator>
        <GlobalBanner />
      </NavigationContainer>
    </NotificationProvider>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: NAV.surface,
  },
  transparentBg: {
    backgroundColor: 'transparent',
  },
  outer: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: Platform.OS === 'ios' ? 16 : 10,
    backgroundColor: 'transparent',
  },
  floatingGlassBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: NAV.glassBar,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 6,
    shadowColor: NAV.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 8,
  },
  tabTouch: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPill: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 999,
  },
  tabPillActive: {
    backgroundColor: NAV.activePill,
  },
  label: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 2,
    letterSpacing: 0.1,
  },
  labelActive: {
    fontWeight: '800',
  },
  avatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  avatarActive: {
    borderWidth: 1.5,
    borderColor: NAV.primary,
  },
});