// src/dashboard/student/StudentSidebar.js
import React, { useEffect, useRef, useState } from "react";
import {
  StyleSheet, Text, View, Modal, TouchableOpacity,
  ScrollView, Dimensions, Animated, Platform, Alert,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { auth } from "../../services/firebase";

const { width } = Dimensions.get("window");

const C = {
  primary: "#0284c7", primarySoft: "#e0f2fe", white: "#ffffff",
  dark: "#0f172a", text: "#334155", line: "#f1f5f9",
  soft: "#f8fafc", danger: "#ef4444", dangerSoft: "#fef2f2",
};

const MENU_ITEMS = [
  { id: "dashboard", icon: "dashboard", label: "Dashboard", color: "#0284c7" },
  { id: "profile", icon: "person", label: "My Profile", color: "#2563eb" },
  { id: "exams", route: "ExamNavigator", icon: "assignment", label: "Main Exams", color: "#e11d48" },
  { id: "practice", route: "PracticeNavigator", icon: "quiz", label: "Practice Test", color: "#0d9488" },
  { id: "certificate", route: "CertificateNavigator", icon: "card-membership", label: "Certificates", color: "#d97706" },
  { id: "account", route: "PrivecySecurity", icon: "security", label: "Privacy & Security", color: "#475569" },
];

export default function StudentSidebar({ open, setOpen, navigation, activeTab, setActiveTab }) {
  const slideX = useRef(new Animated.Value(-width)).current;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setVisible(true);
      slideX.setValue(-width);
      Animated.timing(slideX, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
    } else if (visible) {
      Animated.timing(slideX, {
        toValue: -width,
        duration: 180,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setVisible(false);
      });
    }
  }, [open, visible, slideX]);

  const closeDrawer = () => {
    setOpen(false);
    Animated.timing(slideX, {
      toValue: -width,
      duration: 180,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setVisible(false);
    });
  };

  const onPressItem = (item) => {
    if (setActiveTab && (item.id === "dashboard" || item.id === "profile")) {
      setActiveTab(item.id);
      closeDrawer();
      return;
    }
    if (item.route && navigation?.navigate) {
      closeDrawer();
      navigation.navigate(item.route);
      return;
    }
    closeDrawer();
  };

  const onLogout = async () => {
    closeDrawer();
    try {
      await auth?.signOut?.();
    } catch (_) {
      Alert.alert("Logout Error", "Could not sign out right now.");
    }
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={closeDrawer}>
      <Animated.View style={[s.screen, { transform: [{ translateX: slideX }] }]}>
        <View style={s.header}>
          <View style={s.row}>
            <View style={s.logoBox}>
              <MaterialIcons name="school" size={21} color={C.primary} />
            </View>
            <Text style={s.title}>Student Menu</Text>
          </View>
          <TouchableOpacity style={s.closeBtn} onPress={closeDrawer}>
            <MaterialIcons name="close" size={20} color={C.text} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.list}>
          {MENU_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[s.item, active && s.activeItem]}
                onPress={() => onPressItem(item)}
                activeOpacity={0.75}
              >
                <View style={[s.iconBox, { backgroundColor: `${item.color}15` }]}>
                  <MaterialIcons name={item.icon} size={20} color={item.color} />
                </View>
                <Text style={[s.label, active && s.activeLabel]}>{item.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={s.footer}>
          <TouchableOpacity style={s.logoutBtn} onPress={onLogout} activeOpacity={0.8}>
            <MaterialIcons name="logout" size={19} color={C.danger} />
            <Text style={s.logoutTxt}>Log Out</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1, width, backgroundColor: C.white,
    paddingTop: Platform.OS === "ios" ? 48 : 22, justifyContent: "space-between",
  },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 18, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: C.line,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  logoBox: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: C.primarySoft, alignItems: "center", justifyContent: "center",
  },
  title: { fontSize: 17, fontWeight: "800", color: C.dark },
  closeBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: C.soft, alignItems: "center", justifyContent: "center",
  },
  list: { paddingHorizontal: 16, paddingVertical: 14, gap: 6 },
  item: {
    flexDirection: "row", alignItems: "center",
    paddingVertical: 12, paddingHorizontal: 12, borderRadius: 14,
  },
  activeItem: { backgroundColor: C.primarySoft },
  iconBox: {
    width: 38, height: 38, borderRadius: 19,
    alignItems: "center", justifyContent: "center", marginRight: 12,
  },
  label: { flex: 1, fontSize: 14.5, fontWeight: "600", color: C.text },
  activeLabel: { color: C.primary, fontWeight: "800" },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: C.line },
  logoutBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: C.dangerSoft, paddingVertical: 13, borderRadius: 14,
  },
  logoutTxt: { fontSize: 14, fontWeight: "700", color: C.danger },
});