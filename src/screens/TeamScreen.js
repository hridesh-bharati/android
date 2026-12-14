// src/screens/TeamScreen.js
import React from 'react';
import {
  StyleSheet,
  ScrollView,
  View,
  TouchableOpacity,
  Text,
  Image,
  Linking,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const BG = ['#0f172a', '#0369a1', '#bae6fd', '#f8fafc'];
const CIRCLES = [
  { top: -45, right: -40, size: 185, color: 'rgba(56, 189, 248, 0.16)' },
  { top: 270, left: -65, size: 205, color: 'rgba(255, 255, 255, 0.22)' },
  { bottom: 50, right: -55, size: 175, color: 'rgba(2, 132, 199, 0.10)' },
];

const TEAM = [
  {
    id: '1',
    name: 'Mr. Ajay Tiwari',
    role: 'Director',
    icon: 'star',
    desc: 'Founder & IT Expert with strong leadership & training vision across all courses.',
    image: require('../../assets/team1.avif'),
    accent: '#1d4ed8',
    colors: ['#eff6ff', '#dbeafe', '#ffffff'],
    glow: 'rgba(59, 130, 246, 0.08)',
    phone: '+919918151032',
    email: 'hridesh027@gmail.com',
  },
  {
    id: '2',
    name: 'Santosh Chauhan',
    role: 'Center Head',
    icon: 'verified',
    desc: 'Managing daily institute operations, batches & student support activities.',
    image: require('../../assets/team2.avif'),
    accent: '#0f766e',
    colors: ['#f0fdfa', '#ccfbf1', '#ffffff'],
    glow: 'rgba(20, 184, 166, 0.08)',
    phone: '+917267995307',
    email: 'hridesh027@gmail.com',
  },
  {
    id: '3',
    name: 'Manjesh Vishwakarma',
    role: 'Accounts Mgr',
    icon: 'receipt',
    desc: 'Handles fee records, finance management & administrative operations smoothly.',
    image: require('../../assets/team3.avif'),
    accent: '#b45309',
    colors: ['#fffbeb', '#fef3c7', '#ffffff'],
    glow: 'rgba(245, 158, 11, 0.08)',
    phone: '+919918151032',
    email: 'hridesh027@gmail.com',
  },
  {
    id: '4',
    name: 'Hridesh Bharati',
    role: 'MERN Trainer',
    icon: 'code',
    desc: 'Passionate Full Stack Developer & modern web & mobile technology trainer.',
    image: require('../../assets/team4.jpg'),
    accent: '#6d28d9',
    colors: ['#f5f3ff', '#ede9fe', '#ffffff'],
    glow: 'rgba(139, 92, 246, 0.08)',
    phone: '+917267995307',
    email: 'hridesh027@gmail.com',
  },
];

const openUrl = (url) => Linking.openURL(url).catch(() => {});

const Circle = ({ size, color, ...pos }) => (
  <View
    pointerEvents="none"
    style={[pos, { position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}
  />
);

const TeamCard = ({ m }) => {
  const wa = m.phone.replace(/\D/g, '');
  const btns = [
    { icon: 'phone', bg: '#2563eb', label: 'Call', url: `tel:${m.phone}` },
    { icon: 'whatsapp', wa: true, bg: '#16a34a', label: 'WhatsApp', url: `https://wa.me/${wa}` },
    { icon: 'email', bg: '#dc2626', label: 'Email', url: `mailto:${m.email}` },
  ];

  return (
    <LinearGradient colors={m.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <Circle size={130} color={m.glow} top={-36} right={-24} />
      <Circle size={92} color={m.glow} bottom={-24} right={42} />

      <View style={styles.row}>
        <Image source={m.image} style={styles.avatar} resizeMode="cover" />
        <View style={styles.info}>
          <View style={styles.topLine}>
            <Text style={styles.name} numberOfLines={1}>{m.name}</Text>
            <View style={styles.pill}>
              <MaterialIcons name={m.icon} size={12} color={m.accent} />
              <Text style={[styles.role, { color: m.accent }]}>{m.role}</Text>
            </View>
          </View>
          <Text style={styles.desc} numberOfLines={3}>{m.desc}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        {btns.map((b) => {
          const Icon = b.wa ? MaterialCommunityIcons : MaterialIcons;
          return (
            <TouchableOpacity key={b.label} style={[styles.btn, { backgroundColor: b.bg }]} onPress={() => openUrl(b.url)} activeOpacity={0.8}>
              <Icon name={b.icon} size={15} color="#ffffff" />
              <Text style={styles.btnText}>{b.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </LinearGradient>
  );
};

export default function TeamScreen() {
  return (
    <LinearGradient colors={BG} locations={[0, 0.22, 0.55, 1]} style={styles.screen}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      {CIRCLES.map((c, i) => <Circle key={i} {...c} />)}

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Meet Our <Text style={styles.accent}>Experts</Text></Text>
          <Text style={styles.sub}>PASSIONATE PROFESSIONALS COMMITTED TO YOUR SUCCESS</Text>
        </View>

        <View style={styles.list}>
          {TEAM.map((m) => <TeamCard key={m.id} m={m} />)}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%' },
  scroll: { flex: 1, width: '100%' },
  content: { width: '100%', paddingTop: 40, paddingHorizontal: 12, paddingBottom: 28 },
  header: { width: '100%', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '900', color: '#ffffff', marginBottom: 4 },
  accent: { color: '#7dd3fc' },
  sub: { fontSize: 9, fontWeight: '700', color: '#e0f2fe', letterSpacing: 0.7, textAlign: 'center' },
  list: { width: '100%', gap: 10 },
  card: { width: '100%', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', overflow: 'hidden' },
  row: { width: '100%', flexDirection: 'row', alignItems: 'center', padding: 15, gap: 13 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#e2e8f0' },
  info: { flex: 1 },
  topLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { flex: 1, fontSize: 15, fontWeight: '800', color: '#0f172a' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 9 },
  role: { fontSize: 10.5, fontWeight: '800' },
  desc: { fontSize: 12.2, color: '#475569', lineHeight: 17.5, marginTop: 4 },
  footer: { width: '100%', flexDirection: 'row', gap: 10, paddingHorizontal: 15, paddingTop: 2, paddingBottom: 14 },
  btn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 9.5, paddingHorizontal: 10, borderRadius: 11 },
  btnText: { fontSize: 12, fontWeight: '700', color: '#ffffff' },
});