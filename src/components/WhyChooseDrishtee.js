// src/components/WhyChooseDrishtee.js
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { COLORS, FONTS } from '../constants/theme';

const FEATURES = [
  { title: 'ISO Certified', sub: 'ISO 9001:2015 Certified Institute', icon: 'verified', color: '#2563eb', bg: '#eff6ff', badge: '#dbeafe' },
  { title: 'Experienced Faculty', sub: 'Highly Qualified & Experienced', icon: 'co-present', color: '#7c3aed', bg: '#f5f3ff', badge: '#ede9fe' },
  { title: '100% Placement', sub: 'Practical Oriented Training', icon: 'group', color: '#059669', bg: '#ecfdf5', badge: '#d1fae5' },
  { title: 'Student Support', sub: 'Always Here to Help You', icon: 'support-agent', color: '#d97706', bg: '#fffbeb', badge: '#fef3c7' },
];

export default function WhyChooseDrishtee() {
  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.tagline}>
          WHY CHOOSE <Text style={{ color: COLORS.danger }}>DRISHTEE</Text>
        </Text>
        <Text style={styles.title}>
          Upgrade Your <Text style={{ color: COLORS.secondary }}>Skills</Text>
        </Text>
      </View>

      <View style={styles.box}>
        {FEATURES.map(({ title, sub, icon, color, bg, badge }) => (
          <View key={title} style={[styles.card, { backgroundColor: bg }]}>
            <View style={[styles.circle, { backgroundColor: badge }]}>
              <MaterialIcons name={icon} size={23} color={color} />
            </View>
            <Text style={styles.itemTitle} numberOfLines={2}>{title}</Text>
            <Text style={styles.itemSub} numberOfLines={2}>{sub}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 18, marginBottom: 20 },
  header: { marginBottom: 12 },
  tagline: { fontSize: 10, fontWeight: '800', fontFamily: FONTS.bold, color: COLORS.darkGray, letterSpacing: 1, marginBottom: 2 },
  title: { fontSize: 18, fontWeight: '900', fontFamily: FONTS.bold, color: COLORS.darkGray },
  box: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 1,
    borderColor: '#ffffff',
    borderRadius: 20,
    padding: 10,
    flexDirection: 'row',
    gap: 6,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  card: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  circle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 7,
  },
  itemTitle: {
    fontSize: 10,
    fontWeight: '700',
    fontFamily: FONTS.bold,
    color: '#071e3d',
    textAlign: 'center',
    marginBottom: 3,
    minHeight: 26,
  },
  itemSub: {
    fontSize: 8.5,
    fontFamily: FONTS.regular,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 11,
  },
});