// src/navigation/AppNavigator.js
import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { AuthContext, ADMIN_EMAILS } from '../context/AuthContext';
import { NotificationProvider, useNotifications } from '../context/NotificationContext';
import { navigationRef } from '../services/NavigationService';

import Login from '../auth/Login';
import Signup from '../auth/Signup';
import ForgotPassword from '../auth/ForgotPassword';

import HomeScreen from '../screens/HomeScreen';
import CoursesScreen from '../screens/CoursesScreen';
import AdmissionScreen from '../screens/AdmissionScreen';
import ProfileScreen from '../screens/ProfileScreen';

import AdminDashboard from '../dashboard/admin/AdminDashboard';
import StudentDashboard from '../dashboard/student/StudentDashboard';
import FeePage from '../dashboard/admin/studentManagement/fees/FeePage';
import StudentProfile from '../dashboard/admin/studentManagement/StudentProfile';
import AdmissionProvider from '../dashboard/admin/studentManagement/AdmissionProvider';
import PrivecySecurity from '../dashboard/student/PrivecySecurity';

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

const ACTIVE_COLOR = '#1d4ed8';
const INACTIVE_COLOR = '#27364b';

// 🪟 brighter white-glass & water glow palette
const WATER_DEEP = 'rgba(59, 130, 246, 0.25)';
const WATER_LIGHT = 'rgba(147, 197, 253, 0.52)';
const WATER_FOAM = 'rgba(240, 249, 255, 0.94)';
const WATER_SHEEN = 'rgba(255, 255, 255, 0.88)';
const WATER_RIPPLE = 'rgba(96, 165, 250, 0.45)';
const GLASS_BG = 'rgba(255, 255, 255, 0.86)';
const GLASS_BORDER = 'rgba(255, 255, 255, 0.98)';
const BUTTON_IDLE_BG = 'rgba(255, 255, 255, 0.48)';
const BUTTON_BORDER = '#ffffff';
const BUTTON_ACTIVE_BORDER = '#ffffff';

const TAB_CONFIG = {
  Home: { label: 'Home', activeIcon: 'home', inactiveIcon: 'home' },
  Courses: { label: 'Courses', activeIcon: 'book-open-page-variant', inactiveIcon: 'book-open-page-variant' },
  Admission: { label: 'Admission', activeIcon: 'clipboard-text', inactiveIcon: 'clipboard-text' },
  Notes: { label: 'Notes', activeIcon: 'file-document', inactiveIcon: 'file-document' },
  DashboardTab: { label: 'Dashboard', activeIcon: 'account-circle', inactiveIcon: 'account-circle' },
};

const STACK_SCREENS = [
  { name: 'Login', component: Login },
  { name: 'Signup', component: Signup },
  { name: 'ForgotPassword', component: ForgotPassword },
  { name: 'AdminPanel', component: AdminDashboard },
  { name: 'StudentPanel', component: StudentDashboard },
  { name: 'FeePage', component: FeePage },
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

const Tab = createMaterialTopTabNavigator();
const Stack = createNativeStackNavigator();

function GlobalBanner() {
  const { bannerNotification, dismissBanner } = useNotifications();
  return <NotificationBanner notification={bannerNotification} onDismiss={dismissBanner} />;
}

function StudentProfileWithProvider(props) {
  return (
    <AdmissionProvider>
      <StudentProfile {...props} />
    </AdmissionProvider>
  );
}

function CustomBottomTabBar({ state, descriptors, navigation }) {
  const { user, role } = useContext(AuthContext);

  return (
    <View style={styles.tabBarOuter} pointerEvents="box-none">
      <View style={styles.tabBarGlass}>
        <View style={styles.waterSurface} pointerEvents="none" />
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const cfg = TAB_CONFIG[route.name] || TAB_CONFIG.DashboardTab;
          const color = isFocused ? ACTIVE_COLOR : INACTIVE_COLOR;

          const onPress = () => {
            if (route.name === 'DashboardTab') {
              if (!user) {
                navigation.navigate('Login');
                return;
              }
              const email = user.email?.trim().toLowerCase();
              const isAdmin = role === 'admin' || ADMIN_EMAILS.includes(email);
              navigation.navigate(isAdmin ? 'AdminPanel' : 'StudentPanel');
              return;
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

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              onPress={onPress}
              activeOpacity={0.85}
              style={[styles.tabItem, isFocused && styles.tabItemActive]}
            >
              {isFocused && (
                <>
                  <View style={styles.waterBlobBack} pointerEvents="none" />
                  <View style={styles.waterBlobFront} pointerEvents="none" />
                  <View style={styles.waterSheen} pointerEvents="none" />
                  <View style={styles.waterRipple} pointerEvents="none" />
                </>
              )}
              <MaterialCommunityIcons
                name={isFocused ? cfg.activeIcon : cfg.inactiveIcon}
                size={22}
                color={color}
              />
              <Text
                numberOfLines={1}
                style={[styles.tabLabel, { color }, isFocused && styles.tabLabelActive]}
              >
                {options.tabBarLabel || cfg.label}
              </Text>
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
      style={styles.tabNavigator}
      sceneContainerStyle={styles.tabSceneContainer}
      screenOptions={{ swipeEnabled: true, lazy: true, lazyPreloadDistance: 1 }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Courses" component={CoursesScreen} />
      <Tab.Screen name="Admission" component={AdmissionScreen} />
      <Tab.Screen name="Notes" component={NotesDownload} />
      <Tab.Screen name="DashboardTab" component={ProfileScreen} options={{ tabBarLabel: 'Dashboard' }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { loading } = useContext(AuthContext);

  if (loading) {
    return (
      <View style={styles.center}>
        <View style={styles.loaderWaterHalo} pointerEvents="none" />
        <View style={styles.loaderWaterCore}>
          <MaterialIcons name="school" size={34} color={ACTIVE_COLOR} />
        </View>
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
            contentStyle: { backgroundColor: 'transparent' },
          }}
          initialRouteName="MainTabs"
        >
          <Stack.Screen name="MainTabs" component={MainTabNavigator} />
          {STACK_SCREENS.map((scr) => (
            <Stack.Screen key={scr.name} name={scr.name} component={scr.component} />
          ))}
          <Stack.Screen name="StudentProfile" component={StudentProfileWithProvider} />
        </Stack.Navigator>
        <GlobalBanner />
      </NavigationContainer>
    </NotificationProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  loaderWaterHalo: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(147, 197, 253, 0.28)',
    ...(Platform.OS === 'web'
      ? { boxShadow: `0 0 50px 20px ${WATER_RIPPLE}` }
      : { shadowColor: '#60a5fa', shadowOpacity: 0.5, shadowRadius: 36, shadowOffset: { width: 0, height: 0 } }),
  },
  loaderWaterCore: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.98)',
    ...(Platform.OS === 'web'
      ? { boxShadow: `0 0 24px 6px ${WATER_LIGHT}, inset 0 0 12px 2px rgba(255,255,255,0.8)` }
      : { shadowColor: '#93c5fd', shadowOpacity: 0.85, shadowRadius: 18, shadowOffset: { width: 0, height: 0 }, elevation: 8 }),
  },
  tabNavigator: { backgroundColor: 'transparent' },
  tabSceneContainer: { backgroundColor: 'transparent' },
  tabBarOuter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: Platform.OS === 'ios' ? 14 : 6,
    elevation: 0,
  },
  tabBarGlass: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: GLASS_BG,
    borderRadius: 20,
    borderWidth: 1.3,
    borderColor: GLASS_BORDER,
    paddingHorizontal: 4,
    paddingVertical: 5,
    overflow: 'hidden',
    ...(Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(16px) saturate(150%)',
          boxShadow: `0 6px 24px 2px rgba(59,130,246,0.2), inset 0 1px 0 rgba(255,255,255,1)`,
        }
      : {
          shadowColor: '#3b82f6',
          shadowOpacity: 0.2,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 4 },
          elevation: 0,
        }),
  },
  waterSurface: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '46%',
    backgroundColor: 'rgba(255,255,255,0.52)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    opacity: 0.8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    marginHorizontal: 1.5,
    borderRadius: 14,
    borderWidth: 1.4,
    borderColor: BUTTON_BORDER,
    backgroundColor: BUTTON_IDLE_BG,
    overflow: 'hidden',
  },
  tabItemActive: {
    backgroundColor: 'rgba(224, 242, 254, 0.92)',
    borderColor: BUTTON_ACTIVE_BORDER,
    ...(Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(12px)',
          boxShadow: `0 4px 18px 2px ${WATER_RIPPLE}, inset 0 1px 0 rgba(255,255,255,1), inset 0 -6px 12px rgba(59,130,246,0.16)`,
        }
      : {
          shadowColor: '#60a5fa',
          shadowOpacity: 0.6,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 3 },
          elevation: 5,
        }),
  },
  waterBlobBack: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: WATER_DEEP,
    opacity: 0.42,
  },
  waterBlobFront: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    left: 3,
    right: 3,
    borderRadius: 11,
    backgroundColor: WATER_FOAM,
    opacity: 0.85,
  },
  waterSheen: {
    position: 'absolute',
    top: 2,
    left: 4,
    right: 4,
    height: '38%',
    borderRadius: 9,
    backgroundColor: WATER_SHEEN,
    opacity: 0.65,
  },
  waterRipple: {
    position: 'absolute',
    top: 0.5,
    bottom: 0.5,
    left: 0.5,
    right: 0.5,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: WATER_RIPPLE,
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 2,
    letterSpacing: 0.1,
  },
  tabLabelActive: {
    fontWeight: '700',
  },
});