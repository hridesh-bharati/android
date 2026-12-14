import React, { useState, useContext } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Image,
  TouchableOpacity,
  Modal,
  ScrollView,
  Platform,
  Dimensions,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import NotificationPanel from './NotificationPanel';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HEADER_HEIGHT = 192;
const TOP_BAR_HEIGHT = Platform.OS === 'ios' ? 44 : (StatusBar.currentHeight || 28) + 8;

const PRIMARY_COLOR = '#0284c7';
const TEXT_DARK = '#0f172a';
const TEXT_MUTED = '#64748b';
const BORDER_LIGHT = '#e2e8f0';
const SIDEBAR_TOP_GRADIENT = ['#1e3a8a', '#1d4ed8', '#0284c7'];

const HEADER_ICON_COLORS = {
  search: '#1d4ed8',
  bell: '#ffffff',
  chat: '#e0f2fe',
  menu: '#ffffff',
};

const SIDEBAR_SECTIONS = [
  {
    title: 'Main Navigation',
    items: [
      { icon: 'home', label: 'Home', badgeBg: '#0284c7', screen: 'MainTabs', params: { screen: 'Home' } },
      { icon: 'info-outline', label: 'About', badgeBg: '#0ea5e9', screen: 'AboutScreen' },
      { icon: 'menu-book', label: 'Courses', badgeBg: '#6366f1', screen: 'MainTabs', params: { screen: 'Courses' } },
      { icon: 'file-document-edit', label: 'Admission', iconType: 'community', badgeBg: '#10b981', screen: 'MainTabs', params: { screen: 'Admission' } },
    ],
  },
  {
    title: 'Student Zone & Updates',
    items: [
      { icon: 'bar-chart', label: 'Results', badgeBg: '#8b5cf6' },
      { icon: 'book-open-page-variant', label: 'Study Material', iconType: 'community', badgeBg: '#14b8a6' },
      { icon: 'perm-media', label: 'Gallery', badgeBg: '#f97316', screen: 'Gallery' },
    ],
  },
  {
    title: 'Verification & Team',
    items: [
      { icon: 'verified', label: 'Certificate Verification', badgeBg: '#0ea5e9', screen: 'Verification' },
      { icon: 'account-group', iconType: 'community', label: 'Our Team', badgeBg: '#3b82f6', screen: 'TeamScreen' },
    ],
  },
  {
    title: 'Account & Security',
    items: [
      { icon: 'manage-accounts', label: 'Account', badgeBg: '#0284c7', screen: 'Account' },
    ],
  },
  {
    title: 'Services & Settings',
    items: [
      { icon: 'payment', label: 'Fee Payment', badgeBg: '#16a34a', screen: 'FeePage' },
      { icon: 'help-outline', label: 'Help & Support', badgeBg: '#7c3aed', screen: 'ContactUs' },
      { icon: 'settings', label: 'Settings', badgeBg: '#334155', screen: 'SettingsScreen' },
    ],
  },
];

const toText = (val, fallback = '') => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  try {
    return JSON.stringify(val);
  } catch {
    return fallback;
  }
};

function VectorIcon({ name, iconType = 'material', size = 18, color = '#ffffff', style }) {
  const IconComponent = iconType === 'community' ? MaterialCommunityIcons : MaterialIcons;
  return <IconComponent name={name} size={size} color={color} style={style} />;
}

function SidebarItem({ icon, label, iconType, badgeBg = PRIMARY_COLOR, textColor = TEXT_DARK, onPress }) {
  return (
    <TouchableOpacity style={styles.sidebarItem} activeOpacity={0.7} onPress={onPress}>
      <View style={styles.sidebarLeft}>
        <View style={[styles.iconBadge, { backgroundColor: badgeBg }]}>
          <VectorIcon name={icon} iconType={iconType} size={18} color="#ffffff" />
        </View>
        <Text style={[styles.sidebarItemText, { color: textColor }]}>{toText(label)}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={20} color="#94a3b8" />
    </TouchableOpacity>
  );
}

export default function Header({ searchValue = '', onSearchChange, scrolled = false }) {
  const navigation = useNavigation();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [notificationVisible, setNotificationVisible] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchValue);
  const { user, logout } = useContext(AuthContext) || {};
  const { unreadCount } = useNotifications() || {};

  const queryText = typeof onSearchChange === 'function' ? searchValue : localSearch;
  const handleQueryChange = (val) => {
    if (typeof onSearchChange === 'function') onSearchChange(val);
    else setLocalSearch(val);
  };

  const closeSidebar = () => setSidebarVisible(false);

  const navigateAnywhere = (screenName, params) => {
    if (!screenName) return;
    closeSidebar();
    const targetNav = navigation.getParent() || navigation;
    targetNav.navigate(screenName, params);
  };

  const handleLogout = async () => {
    try {
      if (logout) await logout();
      closeSidebar();
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'MainTabs', state: { routes: [{ name: 'Home' }] } }],
        })
      );
    } catch (error) {
      console.log('Logout error:', error);
    }
  };

  const badgeCount = Number(unreadCount) || 0;

  return (
    <>
      <StatusBar
        barStyle={scrolled ? 'dark-content' : 'light-content'}
        backgroundColor="transparent"
        translucent
      />

      {scrolled && <View style={styles.topWhiteBar} pointerEvents="none" />}

      <View style={styles.headerWrapper}>
        <Svg
          width={SCREEN_WIDTH}
          height={HEADER_HEIGHT}
          viewBox={`0 0 ${SCREEN_WIDTH} ${HEADER_HEIGHT}`}
          style={styles.svgCurve}
        >
          <Defs>
            <SvgLinearGradient id="drishteeBlueGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#072a6c" />
              <Stop offset="55%" stopColor="#1d4ed8" />
              <Stop offset="100%" stopColor="#38bdf8" />
            </SvgLinearGradient>
          </Defs>

          <Path
            d={`M0,0 L${SCREEN_WIDTH},0 L${SCREEN_WIDTH},${HEADER_HEIGHT - 34}
               C${SCREEN_WIDTH * 0.72},${HEADER_HEIGHT + 8} ${SCREEN_WIDTH * 0.34},${HEADER_HEIGHT - 46} 0,${HEADER_HEIGHT - 12} Z`}
            fill="url(#drishteeBlueGrad)"
          />

          <Path
            d={`M0,${HEADER_HEIGHT - 26}
               C${SCREEN_WIDTH * 0.38},${HEADER_HEIGHT - 54} ${SCREEN_WIDTH * 0.74},${HEADER_HEIGHT - 4} ${SCREEN_WIDTH},${HEADER_HEIGHT - 36}
               L${SCREEN_WIDTH},${HEADER_HEIGHT} L0,${HEADER_HEIGHT} Z`}
            fill="#eff6ff"
            opacity={0.75}
          />
        </Svg>

        <View style={styles.contentOverlay}>
          {/* Top Row: Left Logo | Center Brand | Right Messenger */}
          <View style={styles.brandTopRow}>
            <View style={styles.logoWrap}>
              <Image
                source={require('../../assets/logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

            <View style={styles.instaBrandPill}>
              <Text style={styles.brandText} numberOfLines={1}>
                Drishtee Computer Center
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => navigateAnywhere('ChatScreen')}
              style={styles.iconBtn}
              activeOpacity={0.65}
            >
              <MaterialCommunityIcons
                name="facebook-messenger"
                size={23}
                color={HEADER_ICON_COLORS.chat}
              />
            </TouchableOpacity>
          </View>

          {/* Bottom Row: Wide Search Box + Bell + Menu */}
          <View style={styles.header}>
            <View style={styles.searchContainer}>
              <MaterialIcons
                name="search"
                size={18}
                color={HEADER_ICON_COLORS.search}
                style={styles.searchIcon}
              />
              <TextInput
                placeholder="Search..."
                placeholderTextColor={TEXT_MUTED}
                value={queryText}
                onChangeText={handleQueryChange}
                autoFocus={false}
                style={styles.searchInput}
              />
            </View>

            <View style={styles.headerRight}>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => setNotificationVisible(true)}
                activeOpacity={0.65}
              >
                <MaterialCommunityIcons
                  name="bell-outline"
                  size={23}
                  color={HEADER_ICON_COLORS.bell}
                />
                {badgeCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {badgeCount > 9 ? '9+' : toText(badgeCount)}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setSidebarVisible(true)}
                style={styles.iconBtn}
                activeOpacity={0.65}
              >
                <MaterialIcons
                  name="menu"
                  size={24}
                  color={HEADER_ICON_COLORS.menu}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      <NotificationPanel
        visible={notificationVisible}
        onClose={() => setNotificationVisible(false)}
      />

      <Modal
        visible={sidebarVisible}
        transparent={false}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent
        onRequestClose={closeSidebar}
      >
        <View style={styles.sidebarContainer}>
          <LinearGradient
            colors={SIDEBAR_TOP_GRADIENT}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.profileHeader}
          >
            <View style={styles.sidebarTopBrandRow}>
              <View style={styles.sidebarBrandPill}>
                <Text style={styles.sidebarBrandText} numberOfLines={1}>
                  Drishtee Computer Center
                </Text>
              </View>
            </View>

            <View style={styles.profileHeaderRow}>
              <TouchableOpacity onPress={closeSidebar} style={styles.closeTouch} activeOpacity={0.7}>
                <MaterialIcons name="arrow-back" size={22} color="#ffffff" />
              </TouchableOpacity>

              <View style={styles.profileTextContainer}>
                <Text style={styles.userName}>
                  {toText(user?.name || user?.displayName, 'Welcome User')}
                </Text>
                <Text style={styles.userSubText}>
                  {toText(user?.email, 'Guest Account')}
                </Text>
              </View>
            </View>
          </LinearGradient>

          <ScrollView
            style={styles.sidebarScrollView}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sidebarScroll}
          >
            {SIDEBAR_SECTIONS.map((section) => (
              <View key={section.title} style={styles.sectionCard}>
                <Text style={styles.sectionHeaderLabel}>{toText(section.title)}</Text>
                {(section.items || []).map((item, idx) => (
                  <View
                    key={item.label}
                    style={idx < section.items.length - 1 ? styles.itemDivider : null}
                  >
                    <SidebarItem
                      icon={item.icon}
                      label={item.label}
                      iconType={item.iconType}
                      badgeBg={item.badgeBg}
                      onPress={() => navigateAnywhere(item.screen, item.params)}
                    />
                  </View>
                ))}
              </View>
            ))}

            {user && (
              <View style={styles.sectionCard}>
                <SidebarItem
                  icon="logout"
                  label="Logout"
                  badgeBg="#ef4444"
                  textColor="#dc2626"
                  onPress={handleLogout}
                />
              </View>
            )}
          </ScrollView>

          <View style={styles.sidebarFooter}>
            <Text style={styles.footerText}>Version 1.0.0</Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  topWhiteBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: TOP_BAR_HEIGHT,
    backgroundColor: '#ffffff',
    zIndex: 99,
    elevation: 10,
  },
  headerWrapper: {
    width: '100%',
    height: HEADER_HEIGHT,
    position: 'relative',
    backgroundColor: 'transparent',
  },
  svgCurve: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  contentOverlay: {
    flex: 1,
    paddingTop: 55,
    paddingHorizontal: 12,
    justifyContent: 'flex-start',
  },
  brandTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  instaBrandPill: {
    paddingHorizontal: 14,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  brandText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.4,
    textShadowColor: 'rgba(7, 42, 108, 0.35)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
    overflow: 'hidden',
  },
  logo: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 20,
    paddingHorizontal: 12,
    height: 38,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    color: TEXT_DARK,
    fontSize: 13,
    paddingVertical: 0,
    ...Platform.select({
      android: { textAlignVertical: 'center', includeFontPadding: false },
    }),
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    position: 'relative',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#ef4444',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '700',
  },
  sidebarContainer: {
    flex: 1,
    width: '100%',
    backgroundColor: '#f4f6f9',
    justifyContent: 'space-between',
    paddingTop: 0,
    marginTop: 0,
  },
  profileHeader: {
    paddingTop: 55,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  sidebarTopBrandRow: {
    alignItems: 'center',
    marginBottom: 10,
  },
  sidebarBrandPill: {
    paddingHorizontal: 14,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  sidebarBrandText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.4,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileTextContainer: {
    alignItems: 'flex-end',
  },
  userName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  userSubText: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 12,
    marginTop: 2,
  },
  closeTouch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarScrollView: {
    flex: 1,
  },
  sidebarScroll: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 16,
  },
  sectionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    marginBottom: 12,
    overflow: 'hidden',
  },
  sectionHeaderLabel: {
    color: TEXT_MUTED,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.4,
    paddingTop: 12,
    paddingBottom: 6,
    paddingHorizontal: 16,
  },
  itemDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  sidebarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBadge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  sidebarItemText: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  sidebarFooter: {
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: BORDER_LIGHT,
  },
  footerText: {
    color: '#94a3b8',
    fontSize: 11,
  },
});