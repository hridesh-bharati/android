// src/components/Header.js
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
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import NotificationPanel from './NotificationPanel';

const PRIMARY_COLOR = '#0284c7';
const TEXT_DARK = '#0f172a';
const TEXT_MUTED = '#64748b';
const BORDER_LIGHT = '#e2e8f0';
const MESSENGER_REAL_BLUE = '#006AFF';

const SIDEBAR_SECTIONS = [
  {
    title: 'Main Navigation',
    items: [
      { icon: 'home', label: 'Home', badgeBg: '#0284c7', screen: 'MainTabs', params: { screen: 'Home' } },
      { icon: 'menu-book', label: 'Courses', badgeBg: '#6366f1', screen: 'MainTabs', params: { screen: 'Courses' } },
      { icon: 'file-document-edit', label: 'Admission', iconType: 'community', badgeBg: '#10b981', screen: 'MainTabs', params: { screen: 'Admission' } },
    ],
  },
  {
    title: 'Student Zone & Updates',
    items: [
      { icon: 'chat', label: 'Live Chat', badgeBg: '#006AFF', screen: 'ChatScreen' },
      { icon: 'notifications-none', label: 'Notices', badgeBg: '#f59e0b' },
      { icon: 'event', label: 'Events', badgeBg: '#ec4899' },
      { icon: 'bar-chart', label: 'Results', badgeBg: '#8b5cf6' },
      { icon: 'book-open-page-variant', label: 'Study Material', iconType: 'community', badgeBg: '#14b8a6' },
      { icon: 'perm-media', label: 'Gallery', badgeBg: '#f97316', screen: 'Gallery' },
    ],
  },
  {
    title: 'Verification Center',
    items: [
      { icon: 'verified', label: 'Certificate Verification', badgeBg: '#0ea5e9', screen: 'Verification' },
    ],
  },
  {
    title: 'Our Team',
    items: [
      { icon: 'account-group', iconType: 'community', label: 'Our Team', badgeBg: '#3b82f6', screen: 'TeamScreen' },
    ],
  },
  {
    title: 'Services & Support',
    items: [
      { icon: 'payment', label: 'Fee Payment', badgeBg: '#16a34a', screen: 'FeePage' },
      { icon: 'file-document-edit-outline', label: 'Online Admission', iconType: 'community', badgeBg: '#0891b2', screen: 'MainTabs', params: { screen: 'Admission' } },
      { icon: 'headset-mic', label: 'Contact Us', badgeBg: '#e11d48', screen: 'ContactUs' },
      { icon: 'help-outline', label: 'Help & Support', badgeBg: '#7c3aed', screen: 'ContactUs' },
    ],
  },
];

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
        <Text style={[styles.sidebarItemText, { color: textColor }]}>{label}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={20} color="#94a3b8" />
    </TouchableOpacity>
  );
}

export default function Header() {
  const navigation = useNavigation();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [notificationVisible, setNotificationVisible] = useState(false);
  const { user, logout } = useContext(AuthContext);
  const { unreadCount } = useNotifications();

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

  return (
    <>
      <View style={styles.header}>
        <Image
          source={require('../../assets/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <View style={styles.searchContainer}>
          <MaterialIcons name="search" size={18} color={TEXT_MUTED} style={styles.searchIcon} />
          <TextInput
            placeholder="Search..."
            placeholderTextColor={TEXT_MUTED}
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
            <MaterialCommunityIcons name="bell-outline" size={23} color={TEXT_DARK} />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigateAnywhere('ChatScreen')}
            style={styles.iconBtn}
            activeOpacity={0.65}
          >
            <MaterialCommunityIcons name="facebook-messenger" size={23} color={MESSENGER_REAL_BLUE} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSidebarVisible(true)}
            style={styles.iconBtn}
            activeOpacity={0.65}
          >
            <MaterialIcons name="menu" size={24} color={TEXT_DARK} />
          </TouchableOpacity>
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
        onRequestClose={closeSidebar}
      >
        <View style={styles.sidebarContainer}>
          <View style={styles.profileHeader}>
            <TouchableOpacity onPress={closeSidebar} style={styles.closeTouch} activeOpacity={0.7}>
              <MaterialIcons name="arrow-back" size={22} color={TEXT_DARK} />
            </TouchableOpacity>

            <View style={styles.profileTextContainer}>
              <Text style={styles.userName}>{user?.name || user?.displayName || 'Welcome User'}</Text>
              <Text style={styles.userSubText}>{user?.email || 'Guest Account'}</Text>
            </View>
          </View>

          <ScrollView
            style={styles.sidebarScrollView}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sidebarScroll}
          >
            {SIDEBAR_SECTIONS.map((section) => (
              <View key={section.title} style={styles.sectionCard}>
                <Text style={styles.sectionHeaderLabel}>{section.title}</Text>
                {section.items.map((item, idx) => (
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

            <View style={styles.sectionCard}>
              {user ? (
                <SidebarItem
                  icon="logout"
                  label="Logout"
                  badgeBg="#ef4444"
                  textColor="#dc2626"
                  onPress={handleLogout}
                />
              ) : (
                <SidebarItem
                  icon="login"
                  label="Login"
                  badgeBg={PRIMARY_COLOR}
                  textColor={PRIMARY_COLOR}
                  onPress={() => navigateAnywhere('Login')}
                />
              )}
            </View>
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
  header: {
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  logo: {
    width: 32,
    height: 32,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    paddingHorizontal: 12,
    height: 36,
    marginHorizontal: 8,
    borderWidth: 1,
    borderColor: BORDER_LIGHT,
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
    gap: 10,
  },
  iconBtn: {
    position: 'relative',
    padding: 3,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -3,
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
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: BORDER_LIGHT,
  },
  profileTextContainer: {
    alignItems: 'flex-end',
  },
  userName: {
    color: TEXT_DARK,
    fontSize: 16,
    fontWeight: '700',
  },
  userSubText: {
    color: TEXT_MUTED,
    fontSize: 12,
    marginTop: 2,
  },
  closeTouch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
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