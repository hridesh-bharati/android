// src/screens/CoursesScreen.js
import React, { useState, useRef, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Dimensions,
  Platform,
  Animated,
  Modal,
  Pressable,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

const { height } = Dimensions.get('window');
const GRADIENT = ['#0284c7', '#2563eb', '#4f46e5'];

const CATEGORIES = [
  { id: 'all', label: 'All Courses', short: 'All', icon: 'apps', color: '#2563eb' },
  { id: 'computer', label: 'Computer (ADCA/+)', short: 'ADCA/+', icon: 'computer', color: '#4f46e5' },
  { id: 'diploma', label: 'Diploma', short: 'Diplomas', icon: 'school', color: '#059669' },
  { id: 'certification', label: 'Certificate', short: 'Certs', icon: 'verified', color: '#d97706' },
  { id: 'nielit', label: 'NIELIT', short: 'NIELIT', icon: 'domain', color: '#0d9488' },
  { id: 'programming', label: 'Programming', short: 'Coding', icon: 'code', color: '#7c3aed' },
  { id: 'advanced', label: 'Advanced', short: 'Advanced', icon: 'stars', color: '#0284c7' },
];

const COURSES = [
  { id: '0', name: 'ADCA+', description: 'Advanced Diploma in Computer Applications+ — 18-month program covering Web Development and Python.', duration: '18 Months', level: 'Diploma', icon: 'computer', color: '#2563eb', category: 'computer' },
  { id: '1', name: 'ADCA', description: 'Advanced Diploma in Computer Applications — 15-month essential software and IT skills course.', duration: '15 Months', level: 'Diploma', icon: 'desktop-windows', color: '#4f46e5', category: 'computer' },
  { id: '2', name: 'DCA', description: 'Diploma in Computer Applications for office and foundational computing.', duration: '12 Months', level: 'Diploma', icon: 'storage', color: '#059669', category: 'diploma' },
  { id: '3', name: 'DCAA', description: 'Diploma in Computer Applications & Accountancy.', duration: '6 Months', level: 'Diploma', icon: 'calculate', color: '#d97706', category: 'diploma' },
  { id: '13', name: 'DTP', description: 'Diploma in Desktop Publishing and print layout design.', duration: '6 Months', level: 'Diploma', icon: 'palette', color: '#e11d48', category: 'diploma' },
  { id: '26', name: 'CDTP', description: 'Certificate in Desktop Publishing.', duration: '3 Months', level: 'Certificate', icon: 'brush', color: '#0891b2', category: 'certification' },
  { id: '5', name: 'CCA', description: 'Certificate in Computer fundamentals and daily tools.', duration: '3 Months', level: 'Certificate', icon: 'laptop', color: '#ea580c', category: 'certification' },
  { id: '6', name: 'CAC', description: 'Certificate in Accounting Course.', duration: '3 Months', level: 'Certificate', icon: 'receipt-long', color: '#db2777', category: 'certification' },
  { id: '14', name: 'CCC', description: 'Course on Computer Concepts.', duration: '3 Months', level: 'Certificate', icon: 'verified', color: '#0d9488', category: 'nielit' },
  { id: '15', name: 'O LEVEL', description: 'NIELIT O Level — IT foundation program.', duration: '12 Months', level: 'Advanced', icon: 'school', color: '#4f46e5', category: 'advanced' },
  { id: '16', name: 'DBI', description: 'Diploma in Information Technology & Business Intelligence.', duration: '6 Months', level: 'Diploma', icon: 'insights', color: '#2563eb', category: 'diploma' },
  { id: '17', name: 'C', description: 'Certificate in C Programming.', duration: '2 Months', level: 'Certificate', icon: 'code', color: '#7c3aed', category: 'programming' },
  { id: '18', name: 'C++', description: 'Object-Oriented Programming with C++.', duration: '3 Months', level: 'Certificate', icon: 'terminal', color: '#059669', category: 'programming' },
  { id: '19', name: 'Python', description: 'Professional Python Programming.', duration: '4 Months', level: 'Certificate', icon: 'data-object', color: '#d97706', category: 'programming' },
  { id: '20', name: 'JavaScript', description: 'Modern JavaScript (ES6+) for interactive apps.', duration: '3 Months', level: 'Certificate', icon: 'javascript', color: '#dc2626', category: 'programming' },
  { id: '21', name: 'TypeScript', description: 'Type-safe JavaScript for scalable applications.', duration: '2 Months', level: 'Certificate', icon: 'code', color: '#0284c7', category: 'programming' },
];

const CHART_CATS = CATEGORIES.filter((c) => ['diploma', 'programming', 'certification', 'computer'].includes(c.id));

const IconBox = ({ name, color, size = 22, boxSize = 44, radius = 14 }) => (
  <View style={[styles.center, { width: boxSize, height: boxSize, borderRadius: radius, backgroundColor: `${color}16` }]}>
    <MaterialIcons name={name} size={size} color={color} />
  </View>
);

export default function CoursesScreen({ navigation }) {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const searchAnim = useRef(new Animated.Value(0)).current;
  const sheetAnim = useRef(new Animated.Value(height)).current;

  const counts = useMemo(() => {
    const map = { all: COURSES.length };
    for (const c of COURSES) map[c.category] = (map[c.category] || 0) + 1;
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COURSES.filter(
      (c) => (category === 'all' || c.category === category) &&
        (!q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
    );
  }, [category, query]);

  const activeCat = CATEGORIES.find((c) => c.id === category) || CATEGORIES[0];
  const viewPct = Math.round((filtered.length / COURSES.length) * 100);

  const toggleSearch = () => {
    const next = !searchOpen;
    if (next) {
      setSearchOpen(true);
      Animated.timing(searchAnim, { toValue: 1, duration: 180, useNativeDriver: false }).start();
    } else {
      setQuery('');
      Animated.timing(searchAnim, { toValue: 0, duration: 180, useNativeDriver: false }).start(() => setSearchOpen(false));
    }
  };

  const openSheet = () => {
    setSheetOpen(true);
    Animated.spring(sheetAnim, { toValue: 0, damping: 22, stiffness: 190, useNativeDriver: true }).start();
  };

  const closeSheet = () => {
    Animated.timing(sheetAnim, { toValue: height, duration: 220, useNativeDriver: true }).start(() => setSheetOpen(false));
  };

  const renderCourse = ({ item }) => (
    <View style={styles.courseCard}>
      <IconBox name={item.icon} color={item.color} size={24} boxSize={48} radius={15} />
      <View style={styles.flex1}>
        <View style={styles.between}>
          <Text numberOfLines={1} style={styles.courseTitle}>{item.name}</Text>
          <View style={[styles.row, styles.pill, { backgroundColor: '#eff6ff' }]}>
            <MaterialIcons name="schedule" size={12} color="#2563eb" />
            <Text style={styles.durationText}>{item.duration}</Text>
          </View>
        </View>
        <Text numberOfLines={2} style={styles.courseDesc}>{item.description}</Text>
        <View style={styles.between}>
          <Text style={[styles.levelPill, { color: item.color, backgroundColor: `${item.color}14` }]}>
            {item.level}
          </Text>
          <TouchableOpacity
            style={[styles.row, styles.enrollBtn, { backgroundColor: item.color }]}
            onPress={() => navigation.navigate('Admission', { courseName: item.name, courseId: item.id })}
            activeOpacity={0.85}
          >
            <Text style={styles.enrollText}>Enroll</Text>
            <MaterialIcons name="arrow-forward" size={14} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const OverviewCard = () => (
    <View style={styles.catalogBox}>
      <View style={styles.between}>
        <View>
          <Text style={styles.catalogTitle}>Course Catalog</Text>
          <Text style={styles.catalogSub}>{activeCat.label} • {filtered.length} of {COURSES.length}</Text>
        </View>
        <View style={styles.row}>
          {category !== 'all' && (
            <TouchableOpacity onPress={() => setCategory('all')} style={styles.resetChip}>
              <Text style={styles.resetText}>Reset</Text>
            </TouchableOpacity>
          )}
          <View style={styles.pctChip}><Text style={styles.pctText}>{viewPct}%</Text></View>
        </View>
      </View>

      <View style={[styles.row, styles.catalogInner]}>
        <View style={[styles.center, styles.ring]}>
          <Text style={styles.ringNum}>{filtered.length}</Text>
          <Text style={styles.ringSub}>Courses</Text>
        </View>
        <View style={[styles.flex1, { gap: 7 }]}>
          {CHART_CATS.map((cat) => {
            const count = counts[cat.id] || 0;
            const pct = Math.max(12, Math.round((count / COURSES.length) * 100));
            return (
              <View key={cat.id} style={{ gap: 3 }}>
                <View style={styles.between}>
                  <Text style={styles.barName}>{cat.short}</Text>
                  <Text style={styles.barCount}>{count}</Text>
                </View>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: cat.color }]} />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <LinearGradient colors={GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.topGradient}>
        <View style={[styles.between, { paddingHorizontal: 16 }]}>
          <View style={[styles.row, styles.flex1, { gap: 10 }]}>
            <View style={[styles.center, styles.brandBox]}>
              <MaterialIcons name="school" size={20} color="#fff" />
            </View>
            <View>
              <Text style={styles.headerTitle}>All Computer Courses</Text>
              <Text style={styles.headerSub}>Drishtee Computer Centre</Text>
            </View>
          </View>
          <View style={[styles.row, { gap: 8 }]}>
            <TouchableOpacity onPress={toggleSearch} style={[styles.center, styles.glassBtn]} activeOpacity={0.75}>
              <MaterialIcons name={searchOpen ? 'close' : 'search'} size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={openSheet} style={[styles.center, styles.glassBtn]} activeOpacity={0.75}>
              <MaterialIcons name="tune" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {searchOpen && (
          <Animated.View
            style={{
              opacity: searchAnim,
              maxHeight: searchAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 52] }),
              overflow: 'hidden',
              paddingHorizontal: 16,
              paddingTop: 10,
            }}
          >
            <View style={[styles.row, styles.searchBox]}>
              <MaterialIcons name="search" size={18} color="#64748b" />
              <TextInput
                autoFocus
                value={query}
                onChangeText={setQuery}
                placeholder="Search course or skill..."
                placeholderTextColor="#94a3b8"
                style={styles.searchInput}
              />
              {!!query && (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <MaterialIcons name="cancel" size={18} color="#64748b" />
                </TouchableOpacity>
              )}
            </View>
          </Animated.View>
        )}
      </LinearGradient>

      <View style={styles.curvedBody}>
        <FlatList
          data={filtered}
          renderItem={renderCourse}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={OverviewCard}
          ListEmptyComponent={
            <View style={[styles.center, { paddingVertical: 56 }]}>
              <MaterialIcons name="search-off" size={52} color="#94a3b8" />
              <Text style={styles.emptyTitle}>No Courses Found</Text>
              <Text style={styles.emptySub}>Try another keyword or category filter</Text>
            </View>
          }
        />
      </View>

      <Modal animationType="fade" transparent visible={sheetOpen} onRequestClose={closeSheet} statusBarTranslucent>
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeSheet} />
          <Animated.View style={[styles.sheet, { transform: [{ translateY: sheetAnim }] }]}>
            <View style={styles.handle} />
            <View style={[styles.between, styles.sheetHead]}>
              <Text style={styles.sheetTitle}>Select Course Category</Text>
              <TouchableOpacity onPress={closeSheet} style={[styles.center, styles.closeBtn]}>
                <MaterialIcons name="close" size={18} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ paddingHorizontal: 14, paddingTop: 10 }} showsVerticalScrollIndicator={false}>
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => { setCategory(cat.id); closeSheet(); }}
                    style={[styles.row, styles.sheetRow, active && styles.sheetRowActive]}
                    activeOpacity={0.8}
                  >
                    <IconBox name={cat.icon} color={active ? '#fff' : cat.color} size={20} boxSize={38} radius={13} />
                    <View style={[styles.flex1, { marginLeft: 12 }]}>
                      <Text style={[styles.sheetLabel, active && { color: '#2563eb' }]}>{cat.label}</Text>
                      <Text style={styles.sheetCount}>{counts[cat.id] || 0} Courses Available</Text>
                    </View>
                    {active && <MaterialIcons name="check-circle" size={20} color="#2563eb" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#2563eb' },
  flex1: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  center: { justifyContent: 'center', alignItems: 'center' },
  topGradient: { paddingTop: 55, paddingBottom: 26 },
  brandBox: { width: 38, height: 38, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#fff' },
  headerSub: { fontSize: 11.5, color: 'rgba(255,255,255,0.85)', fontWeight: '600' },
  glassBtn: { width: 36, height: 36, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)' },
  searchBox: { backgroundColor: '#fff', paddingHorizontal: 12, height: 38, borderRadius: 16 },
  searchInput: { flex: 1, fontSize: 13, color: '#0f172a', paddingHorizontal: 8, paddingVertical: 0 },
  curvedBody: { flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 30, borderTopRightRadius: 30, marginTop: -12, overflow: 'hidden' },
  listContent: { paddingHorizontal: 14, paddingTop: 16, paddingBottom: 95 },
  catalogBox: { backgroundColor: '#fff', borderRadius: 30, padding: 16, marginBottom: 14 },
  catalogInner: { gap: 14, backgroundColor: '#f8fafc', borderRadius: 24, padding: 12, marginTop: 12 },
  catalogTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  catalogSub: { fontSize: 11.5, color: '#64748b', fontWeight: '600', marginTop: 2 },
  pctChip: { backgroundColor: '#eff6ff', paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999 },
  pctText: { fontSize: 11, fontWeight: '800', color: '#2563eb' },
  resetChip: { backgroundColor: '#fef2f2', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, marginRight: 6 },
  resetText: { fontSize: 11, fontWeight: '800', color: '#dc2626' },
  ring: { width: 82, height: 82, borderRadius: 41, backgroundColor: '#eff6ff', borderWidth: 6, borderColor: '#2563eb' },
  ringNum: { fontSize: 18, fontWeight: '900', color: '#0f172a', lineHeight: 20 },
  ringSub: { fontSize: 10, fontWeight: '700', color: '#64748b' },
  barName: { fontSize: 11, fontWeight: '700', color: '#334155' },
  barCount: { fontSize: 11, fontWeight: '800', color: '#64748b' },
  barTrack: { height: 7, borderRadius: 999, backgroundColor: '#e2e8f0', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
  courseCard: { backgroundColor: '#fff', borderRadius: 22, padding: 14, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  courseTitle: { fontSize: 14.5, fontWeight: '800', color: '#0f172a', flex: 1, marginRight: 8 },
  pill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, gap: 4 },
  durationText: { fontSize: 10.5, fontWeight: '700', color: '#2563eb' },
  courseDesc: { fontSize: 12, color: '#475569', marginTop: 5, marginBottom: 10, lineHeight: 17 },
  levelPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  enrollBtn: { paddingHorizontal: 13, paddingVertical: 6, borderRadius: 999, gap: 4 },
  enrollText: { color: '#fff', fontSize: 11.5, fontWeight: '800' },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginTop: 10 },
  emptySub: { fontSize: 12, color: '#64748b', marginTop: 4 },
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: height * 0.72, paddingBottom: Platform.OS === 'ios' ? 32 : 18 },
  handle: { width: 38, height: 4, borderRadius: 2, backgroundColor: '#cbd5e1', alignSelf: 'center', marginVertical: 10 },
  sheetHead: { paddingHorizontal: 18, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  sheetTitle: { fontSize: 15.5, fontWeight: '800', color: '#0f172a' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f1f5f9' },
  sheetRow: { paddingVertical: 11, paddingHorizontal: 12, borderRadius: 16, marginBottom: 6 },
  sheetRowActive: { backgroundColor: '#eff6ff' },
  sheetLabel: { fontSize: 14, fontWeight: '700', color: '#334155' },
  sheetCount: { fontSize: 11, color: '#64748b', marginTop: 1 },
});