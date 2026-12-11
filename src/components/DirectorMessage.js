// src/components/DirectorMessage.js
import React from 'react';
import { StyleSheet, Text, View, Image, Linking, TouchableOpacity } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS } from '../constants/theme';

const GREEN = '#10b981';
const GREEN_DARK = '#059669';
const GREEN_MID = '#34d399';
const GREEN_SOFT = '#ecfdf5';
const NAVY = '#0f172a';
const BLUE = '#0284c7';
const MUTED = '#64748b';

const DIRECTOR = {
  name: 'Ajay Tiwari',
  role: 'Founder & Director, Drishtee',
  message:
    'Our objective is not just to provide computer education, but to make every student an expert in technical skills and lay the foundation for their bright future. Welcome to Drishtee Computer Centre.',
  location: 'Nichlaul, Maharajganj',
  phone: '9918151032',
};

export default function DirectorMessage() {
  const handleCall = () => Linking.openURL(`tel:${DIRECTOR.phone}`);

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <View style={styles.bar} />
        <Text style={styles.title}>Director&apos;s Message</Text>
      </View>

      <View style={styles.card}>
        <View style={[styles.orb, styles.orbTop]} />
        <View style={[styles.orb, styles.orbBottom]} />

        <View style={styles.content}>
          <View style={styles.topRow}>
            <View style={styles.avatarRing}>
              <Image
                source={require('../../assets/team1.avif')}
                style={styles.avatar}
                resizeMode="cover"
              />
              <View style={styles.verifiedDot}>
                <MaterialIcons name="verified" size={13} color={BLUE} />
              </View>
            </View>

            <View style={styles.headingBlock}>
              <Text style={styles.headline}>Welcome Message from Director</Text>
              <MaterialCommunityIcons
                name="format-quote-open"
                size={20}
                color={GREEN_DARK}
                style={{ marginTop: 2 }}
              />
            </View>
          </View>

          <Text style={styles.msg} numberOfLines={3}>
            {DIRECTOR.message}
          </Text>

          <View style={styles.signOffRow}>
            <View style={styles.nameBlock}>
              <Text style={styles.name}>{DIRECTOR.name}</Text>
              <Text style={styles.role}>{DIRECTOR.role}</Text>
            </View>

            <TouchableOpacity style={styles.callBtn} activeOpacity={0.8} onPress={handleCall}>
              <MaterialIcons name="phone" size={13} color="#ffffff" />
              <Text style={styles.callText}>Call Direct</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <MaterialIcons name="location-on" size={12} color={GREEN_DARK} />
            <Text style={styles.locText} numberOfLines={1}>
              {DIRECTOR.location} • Drishtee Computer Centre
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 20, marginBottom: 18 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, marginBottom: 8, gap: 8 },
  bar: { width: 4, height: 15, backgroundColor: GREEN_DARK, borderRadius: 2 },
  title: { fontSize: 15.5, fontWeight: '700', color: COLORS?.primary || NAVY },
  card: {
    marginHorizontal: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1.2,
    borderColor: '#ffffff',
    overflow: 'hidden',
    position: 'relative',
    elevation: 4,
    shadowColor: GREEN_DARK,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
  },
  content: { position: 'relative', zIndex: 1 },
  orb: { position: 'absolute', borderRadius: 99, opacity: 0.45 },
  orbTop: { top: -38, left: -30, width: 150, height: 110, backgroundColor: '#a7f3d0' },
  orbBottom: { bottom: -32, right: -24, width: 110, height: 90, backgroundColor: GREEN_MID },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  avatarRing: {
    position: 'relative',
    padding: 2,
    borderRadius: 34,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: GREEN,
  },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: GREEN_SOFT },
  verifiedDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  headingBlock: { flex: 1 },
  headline: { fontSize: 15.5, fontWeight: '800', color: NAVY, lineHeight: 20 },
  msg: { fontSize: 12.5, lineHeight: 18, color: '#334155', marginBottom: 10 },
  signOffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(15, 23, 42, 0.08)',
  },
  nameBlock: { flex: 1 },
  name: { fontSize: 14, fontWeight: '700', color: NAVY },
  role: { fontSize: 11, fontWeight: '600', color: MUTED, marginTop: 1 },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GREEN_DARK,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
    gap: 4,
  },
  callText: { fontSize: 11, fontWeight: '700', color: '#ffffff' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  locText: { fontSize: 10.5, fontWeight: '600', color: MUTED },
});