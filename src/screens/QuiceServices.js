import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';

const TAB_ROUTES = ['Home', 'Courses', 'Admission', 'Notes'];

const SERVICES = [
  { title: 'Online Admission', icon: 'edit-document', color: '#2563eb', cardBg: '#eff6ff', badgeBg: '#bfdbfe', route: 'Admission' },
  { title: 'Fee Payment', icon: 'payment', color: '#dc2626', cardBg: '#fef2f2', badgeBg: '#fecaca', route: 'FeePage' },
  { title: 'Study Material', icon: 'menu-book', color: '#059669', cardBg: '#ecfdf5', badgeBg: '#a7f3d0', route: 'Notes' },
  { title: 'Test Paper', icon: 'quiz', color: '#7c3aed', cardBg: '#f5f3ff', badgeBg: '#ddd6fe', route: 'PracticeNavigator' },
  { title: 'Exams', icon: 'event-note', color: '#db2777', cardBg: '#fdf2f8', badgeBg: '#fbcfe8', route: 'ExamNavigator' },
  { title: 'Results', icon: 'bar-chart', color: '#d97706', cardBg: '#fffbeb', badgeBg: '#fde68a', route: 'Verification' },
  { title: 'Gallery', icon: 'image', color: '#0284c7', cardBg: '#f0f9ff', badgeBg: '#bae6fd', route: 'Gallery' },
  { title: 'Contact Us', icon: 'headset-mic', color: '#0d9488', cardBg: '#f0fdfa', badgeBg: '#99f6e4', route: 'ContactUs' },
];

export default function QuickServices() {
  const navigation = useNavigation();

  const onSelect = (route) => {
    if (!route) return;
    if (TAB_ROUTES.includes(route)) {
      navigation.navigate('MainTabs', { screen: route });
    } else {
      navigation.navigate(route);
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Quick Services</Text>
      <View style={styles.row}>
        {SERVICES.map(({ title, icon, color, cardBg, badgeBg, route }) => (
          <TouchableOpacity
            key={route}
            style={styles.item}
            activeOpacity={0.75}
            onPress={() => onSelect(route)}
          >
            <View style={[styles.card, { backgroundColor: cardBg }]}>
              <View style={[styles.badge, { backgroundColor: badgeBg }]}>
                <MaterialIcons name={icon} size={26} color={color} />
              </View>
              <Text style={styles.label} numberOfLines={2}>{title}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 14 },
  title: { fontSize: 16, fontWeight: '700', color: '#071e3d', marginBottom: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  item: { width: '25%', paddingHorizontal: 5, marginBottom: 8 },
  card: {
    borderRadius: 14,
    paddingVertical: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 78,
    borderWidth: 1,
    borderColor: '#ffffff',
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  badge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  label: { fontSize: 10, color: '#0f172a', textAlign: 'center', fontWeight: '700' },
});