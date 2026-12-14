// src/dashboard/admin/AdminDashboard.js
import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  StyleSheet,
  View,
  SafeAreaView,
  TouchableOpacity,
  Text,
  BackHandler,
  PanResponder,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import AdminDashboardContent from "./Dashboard";
import Attendance from "./studentManagement/AttendanceConsol/Attendance";
import Analytics from "./Analytics";
import AdminSettings from "./AdminSettings";
import AdminProfileContent from "./system/Profile";
import StudentManagement from "./studentManagement/StudentManagement";
import StudentProfile from "./studentManagement/StudentProfile";
import AdmissionProvider from "./studentManagement/AdmissionProvider";
import AdaptiveAdminQueries from "./Queries/AdaptiveAdminQueries";
import ExamNavigator from "./examManagement/ExamNavigator";
import AdminPracticeNavigator from "./practice/AdminPracticeNavigator";
import NotesUpload from "./notes/NotesUpload";
import GalleryScreen from "../../components/gallery/GalleryScreen";
import CreateOffer from "./offers/CreateOffer";
import DeleteOffer from "./offers/DeleteOffer";
import QuickInquiryWidget from "./enquery/QuickInquiryWidget";
import AdminList from "./system/AdminList";

const SWIPE_TABS = ["dashboard", "admitted", "attendance", "analytics"];

const BOTTOM_NAV_ITEMS = [
  { id: "dashboard", label: "Home", icon: "home-variant" },
  { id: "admitted", label: "Students", icon: "account-group" },
  { id: "attendance", label: "Attendance", icon: "calendar-check" },
  { id: "analytics", label: "Analytics", icon: "chart-bar" },
];

export default function AdminDashboard({ route, navigation }) {
  const initialTab = route?.params?.initialTab || "dashboard";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [historyStack, setHistoryStack] = useState([initialTab]);
  const [studentRouteParams, setStudentRouteParams] = useState(null);

  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;

  const openRoute = useCallback((screenName, params = null) => {
    if (!screenName) return;
    setStudentRouteParams(screenName === "StudentProfile" ? params || null : null);
    setActiveTab((prev) => {
      if (prev !== screenName) {
        setHistoryStack((stack) => [...stack, screenName]);
      }
      return screenName;
    });
  }, []);

  const swipeBy = useCallback(
    (delta) => {
      const idx = SWIPE_TABS.indexOf(activeTabRef.current);
      if (idx === -1) return;
      const nextIdx = idx + delta;
      if (nextIdx >= 0 && nextIdx < SWIPE_TABS.length) {
        openRoute(SWIPE_TABS[nextIdx]);
      }
    },
    [openRoute]
  );

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 28 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
      onPanResponderRelease: (_, g) => {
        if (g.dx < -45) swipeBy(1);
        else if (g.dx > 45) swipeBy(-1);
      },
    })
  ).current;

  const goBackInternal = useCallback(() => {
    if (historyStack.length > 1) {
      const nextStack = historyStack.slice(0, -1);
      const previousTab = nextStack[nextStack.length - 1] || "dashboard";
      setHistoryStack(nextStack);
      setStudentRouteParams(null);
      setActiveTab(previousTab);
      return true;
    }

    if (activeTab !== "dashboard") {
      setHistoryStack(["dashboard"]);
      setStudentRouteParams(null);
      setActiveTab("dashboard");
      return true;
    }

    return false;
  }, [historyStack, activeTab]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", goBackInternal);
    return () => sub.remove();
  }, [goBackInternal]);

  const renderContent = () => {
    if (activeTab === "StudentProfile") {
      return (
        <AdmissionProvider>
          <StudentProfile
            route={{ params: studentRouteParams || {} }}
            navigation={{
              goBack: () => {
                if (!goBackInternal()) navigation?.goBack?.();
              },
              navigate: openRoute,
            }}
          />
        </AdmissionProvider>
      );
    }

    switch (activeTab) {
      case "admitted":
        return (
          <AdmissionProvider>
            <StudentManagement viewMode="admitted" onNavigate={openRoute} />
          </AdmissionProvider>
        );
      case "attendance":
        return <Attendance onNavigate={openRoute} />;
      case "analytics":
        return <Analytics onNavigate={openRoute} />;
      case "new_adm":
        return (
          <AdmissionProvider>
            <StudentManagement viewMode="new_adm" onNavigate={openRoute} />
          </AdmissionProvider>
        );
      case "queries":
        return <AdaptiveAdminQueries onNavigate={openRoute} />;
      case "enquiries":
        return <QuickInquiryWidget onNavigate={openRoute} />;
      case "exams":
        return <ExamNavigator />;
      case "tests":
        return <AdminPracticeNavigator />;
      case "notes_upload":
        return <NotesUpload />;
      case "gallery":
        return <GalleryScreen navigation={{ navigate: openRoute }} />;
      case "create_offers":
        return <CreateOffer navigation={{ navigate: openRoute }} />;
      case "delete_offers":
        return <DeleteOffer />;
      case "admin_list":
        return <AdminList />;
      case "settings":
        return <AdminSettings onNavigate={openRoute} />;
      case "profile":
      case "admin_profile":
        return <AdminProfileContent />;
      default:
        return (
          <AdmissionProvider>
            <AdminDashboardContent activeTab={activeTab} onNavigate={openRoute} />
          </AdmissionProvider>
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.screenContainer} {...panResponder.panHandlers}>
        <View style={styles.contentArea}>{renderContent()}</View>

        <View style={styles.floatingNavWrap}>
          <View style={styles.telegramFloatingBar}>
            {BOTTOM_NAV_ITEMS.map((item) => {
              const isSelected = activeTab === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.navItemBtn}
                  activeOpacity={0.78}
                  onPress={() => openRoute(item.id)}
                >
                  <View style={[styles.combinedGlassPill, isSelected && styles.activeCombinedPill]}>
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={20}
                      color={isSelected ? "#1d4ed8" : "#0f172a"}
                    />
                    <Text
                      style={[
                        styles.navLabel,
                        {
                          color: isSelected ? "#1d4ed8" : "#0f172a",
                          fontWeight: isSelected ? "800" : "600",
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#ffffff" },
  screenContainer: { flex: 1, backgroundColor: "#ffffff", position: "relative" },
  contentArea: { flex: 1, backgroundColor: "#ffffff" },
  floatingNavWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 6,
    backgroundColor: "transparent",
  },
  telegramFloatingBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.88)",
    borderRadius: 40,
    paddingVertical: 6,
    paddingHorizontal: 8,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6,
  },
  navItemBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  combinedGlassPill: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 40,
    backgroundColor: "rgba(255, 255, 255, 0.35)",
    gap: 2,
    width: "96%",
  },
  activeCombinedPill: {
    backgroundColor: "rgba(219, 234, 254, 0.85)",
  },
  navLabel: {
    fontSize: 10.5,
  },
});