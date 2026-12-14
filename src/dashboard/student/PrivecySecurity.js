// src/dashboard/student/PrivecySecurity.js
import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, Alert, ScrollView,
  ActivityIndicator, Share, StatusBar,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../services/firebase';

const C = {
  bg: '#F4F7FB', white: '#FFFFFF', ink: '#0F172A', sub: '#64748B',
  border: '#E2E8F0', soft: '#EEF4FF', primary: '#0D3B8E', muted: '#94A3B8',
};

function Row({ icon, title, subtitle, onPress, loading, last }) {
  return (
    <TouchableOpacity style={[s.row, !last && s.line]} onPress={onPress} activeOpacity={0.7} disabled={loading}>
      <View style={s.icon}>
        {loading ? <ActivityIndicator size="small" color={C.primary} /> : <MaterialIcons name={icon} size={20} color={C.primary} />}
      </View>
      <View style={s.flex1}>
        <Text style={s.title}>{title}</Text>
        {subtitle ? <Text style={s.sub}>{subtitle}</Text> : null}
      </View>
      <MaterialIcons name="chevron-right" size={20} color={C.muted} />
    </TouchableOpacity>
  );
}

function Section({ title, items, children }) {
  return (
    <View style={s.sec}>
      <Text style={s.secLabel}>{title}</Text>
      <View style={s.card}>
        {children}
        {items.map((item, i) => <Row key={item.title} {...item} last={i === items.length - 1} />)}
      </View>
    </View>
  );
}

export default function PrivecySecurity({ navigation }) {
  const user = auth.currentUser;
  const [resetLoading, setResetLoading] = useState(false);

  const onReset = async () => {
    if (!user?.email) return Alert.alert('Error', 'No user email found.');
    try {
      setResetLoading(true);
      await sendPasswordResetEmail(auth, user.email);
      Alert.alert('Success', 'Password reset link sent to your email.');
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setResetLoading(false);
    }
  };

  const onShare = () =>
    Share.share({ message: 'Drishtee Computer Centre app for courses, exams & updates.' }).catch(() => {});

  const go = (route) => () => navigation.navigate(route);

  const sections = [
    {
      title: 'Security & Help',
      email: user?.email || 'Not Signed In',
      items: [
        { icon: 'lock-reset', title: 'Password Reset', subtitle: 'Send reset link to email', onPress: onReset, loading: resetLoading },
        { icon: 'support-agent', title: 'Support & Contact', subtitle: 'Campus helpdesk', onPress: go('ContactUs') },
      ],
    },
    {
      title: 'Better App Experience',
      items: [
        { icon: 'share', title: 'Share App', subtitle: 'Invite classmates', onPress: onShare },
        { icon: 'groups', title: 'Our Team', subtitle: 'Faculty & leadership', onPress: go('TeamScreen') },
      ],
    },
    {
      title: 'Legal & Info',
      items: [
        { icon: 'verified-user', title: 'Privacy Policy', subtitle: 'Data & privacy rules', onPress: go('PrivacyPolicy') },
        { icon: 'gavel', title: 'Terms & Conditions', subtitle: 'Admissions & usage terms', onPress: go('TermsConditions') },
      ],
    },
  ];

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <View style={s.topGap} />
      <View style={s.banner}>
        <Text style={s.bTitle}>Privacy & Security</Text>
        <Text style={s.bSub}>Account security, policies & app info</Text>
      </View>

      {sections.map((sec) => (
        <Section key={sec.title} title={sec.title} items={sec.items}>
          {sec.email ? (
            <View style={s.emailBox}>
              <MaterialIcons name="mail-outline" size={16} color={C.primary} />
              <Text style={s.emailTxt} numberOfLines={1}>Email: {sec.email}</Text>
            </View>
          ) : null}
        </Section>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 14, paddingBottom: 28 },
  topGap: { height: 60 },
  flex1: { flex: 1 },
  banner: { backgroundColor: C.primary, borderRadius: 18, padding: 16, marginBottom: 14 },
  bTitle: { fontSize: 19, fontWeight: '800', color: C.white },
  bSub: { fontSize: 12, color: '#DBEAFE', marginTop: 3 },
  sec: { marginBottom: 12 },
  secLabel: { fontSize: 11, fontWeight: '800', color: C.sub, textTransform: 'uppercase', marginBottom: 6, marginLeft: 4 },
  card: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.border, overflow: 'hidden' },
  emailBox: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.soft, margin: 10, marginBottom: 4, padding: 10, borderRadius: 10 },
  emailTxt: { flex: 1, fontSize: 12, fontWeight: '700', color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14 },
  line: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.border },
  icon: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  title: { fontSize: 14, fontWeight: '700', color: C.ink },
  sub: { fontSize: 11.5, color: C.sub, marginTop: 1 },
});