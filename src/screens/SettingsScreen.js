// src/screens/SettingsScreen.js
import React, { useState, useEffect, useContext } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Switch,
  Share,
  Alert,
  Linking,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';

const PRIMARY = '#004db1';
const SUPPORT_EMAIL = 'hridesh027@gmail.com';
const SUPPORT_PHONE = '7267995307';
const WEBSITE_URL = 'https://www.drishteeindia.com';

const KEYS = {
  push: '@drishtee_push',
  exam: '@drishtee_exam',
};

function Row({ icon, color = PRIMARY, title, subtitle, onPress, right, first, disabled }) {
  return (
    <TouchableOpacity
      style={[styles.row, first && styles.noTop]}
      onPress={onPress}
      activeOpacity={onPress && !disabled ? 0.7 : 1}
      disabled={disabled || (!onPress && !right)}
    >
      <View style={[styles.iconBox, { backgroundColor: color }]}>
        <MaterialIcons name={icon} size={18} color="#fff" />
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
      </View>
      {right || (onPress && !disabled ? <MaterialIcons name="chevron-right" size={20} color="#94a3b8" /> : null)}
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const navigation = useNavigation();
  const { user, logout } = useContext(AuthContext) || {};

  const [push, setPush] = useState(true);
  const [exam, setExam] = useState(true);

  useEffect(() => {
    AsyncStorage.multiGet([KEYS.push, KEYS.exam])
      .then((res) => {
        const map = Object.fromEntries(res);
        if (map[KEYS.push] !== null) setPush(map[KEYS.push] === 'true');
        if (map[KEYS.exam] !== null) setExam(map[KEYS.exam] === 'true');
      })
      .catch(() => {});
  }, []);

  const togglePref = (key, setter, val) => {
    setter(val);
    AsyncStorage.setItem(key, String(val)).catch(() => {});
  };

  const go = (route) => navigation.navigate(route);

  const openLink = (url) =>
    Linking.openURL(url).catch(() => Alert.alert('Error', `Could not open: ${url}`));

  const shareApp = () =>
    Share.share({
      message: `Drishtee Computer Centre — Courses, Exams & Updates: ${WEBSITE_URL}`,
    }).catch(() => {});

  const deleteAccountRequest = () => {
    const subject = encodeURIComponent('Account / Data Deletion Request');
    const body = encodeURIComponent(`Email: ${user?.email || 'Guest'}\nUID: ${user?.uid || 'N/A'}`);
    Alert.alert('Delete Account Data', 'Send deletion request to support email?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Send Email', onPress: () => openLink(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`) },
    ]);
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Sign out from this device?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          try {
            if (logout) await logout();
            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [{ name: 'MainTabs', state: { routes: [{ name: 'Home' }] } }],
              })
            );
          } catch {
            Alert.alert('Error', 'Logout failed.');
          }
        },
      },
    ]);
  };

  const makeSwitch = (value, onChange) => (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
      thumbColor={value ? PRIMARY : '#f8fafc'}
    />
  );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={['#004db1', '#0284c7']} style={styles.hero}>
        <View style={styles.heroIcon}>
          <MaterialIcons name="settings" size={24} color={PRIMARY} />
        </View>
        <View style={styles.body}>
          <Text style={styles.heroTitle} numberOfLines={1}>
            {user?.name || user?.displayName || 'Drishtee Student'}
          </Text>
          <Text style={styles.heroSub} numberOfLines={1}>
            {user?.email || 'Guest Account • Nichlaul'}
          </Text>
        </View>
      </LinearGradient>

      <Text style={styles.label}>ACCOUNT & SECURITY</Text>
      <View style={styles.card}>
        <Row first icon="manage-accounts" color="#0284c7" title="Account Details" subtitle="Profile & account info" onPress={() => go('Account')} />
        <Row icon="lock-outline" color="#6366f1" title="Privacy & Security" subtitle="Password reset & security" onPress={() => go(user ? 'PrivecySecurity' : 'ForgotPassword')} />
      </View>

      <Text style={styles.label}>PREFERENCES</Text>
      <View style={styles.card}>
        <Row first icon="notifications-active" color="#f59e0b" title="Push Notifications" subtitle="Notices & fee alerts" right={makeSwitch(push, (v) => togglePref(KEYS.push, setPush, v))} />
        <Row icon="assignment-turned-in" color="#10b981" title="CBT Exam Alerts" subtitle="Test & result alerts" right={makeSwitch(exam, (v) => togglePref(KEYS.exam, setExam, v))} />
      </View>

      <Text style={styles.label}>LEGAL & INSTITUTE</Text>
      <View style={styles.card}>
        <Row first icon="privacy-tip" color="#004db1" title="Privacy Policy" onPress={() => go('PrivacyPolicy')} />
        <Row icon="gavel" color="#475569" title="Terms & Conditions" onPress={() => go('TermsConditions')} />
        <Row icon="groups" color="#2563eb" title="Our Team" onPress={() => go('TeamScreen')} />
        <Row icon="info-outline" color="#0284c7" title="About Institute" onPress={() => go('AboutScreen')} />
        <Row icon="delete-outline" color="#f97316" title="Request Data Deletion" onPress={deleteAccountRequest} />
      </View>

      <Text style={styles.label}>SUPPORT</Text>
      <View style={styles.card}>
        <Row first icon="headset-mic" color="#e11d48" title="Help & Support" subtitle="Inquiry & support form" onPress={() => go('ContactUs')} />
        <Row icon="call" color="#059669" title="Call Helpdesk" subtitle={SUPPORT_PHONE} onPress={() => openLink(`tel:${SUPPORT_PHONE}`)} />
        <Row icon="language" color="#0369a1" title="Website" subtitle="drishteeindia.com" onPress={() => openLink(WEBSITE_URL)} />
        <Row icon="share" color="#16a34a" title="Share App" onPress={shareApp} />
      </View>

      <View style={styles.card}>
        {user ? (
          <Row first icon="logout" color="#ef4444" title="Log Out" onPress={handleLogout} />
        ) : (
          <Row first icon="login" color={PRIMARY} title="Log In" onPress={() => go('Login')} />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f4f6f9' },
  content: { paddingTop: 56, paddingHorizontal: 14, paddingBottom: 40 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, padding: 16, marginBottom: 14 },
  heroIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontSize: 17, fontWeight: '800', color: '#fff' },
  heroSub: { fontSize: 12, color: '#e0f2fe', marginTop: 2 },
  label: { fontSize: 11, fontWeight: '800', color: '#64748b', marginBottom: 6, marginLeft: 4, marginTop: 4 },
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  noTop: { borderTopWidth: 0 },
  iconBox: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  body: { flex: 1 },
  title: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  sub: { fontSize: 11.5, color: '#64748b', marginTop: 1 },
});