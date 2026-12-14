// src/dashboard/admin/studentManagement/StudentQuickActions.js
import React, { memo } from "react";
import { StyleSheet, View, Text, TouchableOpacity } from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { navigate } from "../../../services/NavigationService";
import { GLASS } from "./studentTheme";

const StudentQuickActions = memo(({ studentData }) => {
  const actions = [
    {
      label: "CERTIFICATE",
      icon: "verified",
      color: GLASS.primary,
      bg: GLASS.pill,
      screen: "certificate",
      disabled: studentData?.certificateDisabled,
    },
    {
      label: "FEES REPORT",
      icon: "currency-exchange",
      color: GLASS.sky,
      bg: GLASS.tint,
      screen: "FeePage",
      params: { email: studentData?.email },
    },
    {
      label: "EXAM DATA",
      icon: "assignment",
      color: "#2563eb",
      bg: GLASS.card,
      screen: "test-records",
    },
  ];

  const handleNavigate = (action) => {
    if (action.disabled) return;
    navigate(action.screen, action.params || { email: studentData?.email });
  };

  return (
    <View style={styles.row}>
      {actions.map((action) => (
        <View key={action.label} style={styles.actionWrapper}>
          <TouchableOpacity
            style={[
              styles.circleButton,
              {
                backgroundColor: action.disabled ? GLASS.dangerSoft : action.bg,
              },
            ]}
            onPress={() => handleNavigate(action)}
            activeOpacity={0.8}
          >
            <MaterialIcons
              name={action.disabled ? "lock" : action.icon}
              size={22}
              color={action.disabled ? GLASS.danger : action.color}
            />
          </TouchableOpacity>
          <Text style={styles.actionText} numberOfLines={1}>
            {action.label}
          </Text>
        </View>
      ))}
    </View>
  );
});

export default StudentQuickActions;

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 16,
    paddingHorizontal: 8,
    gap: 10,
  },
  actionWrapper: { alignItems: "center", flex: 1 },
  circleButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  actionText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: GLASS.ink,
    marginTop: 6,
    letterSpacing: 0.3,
    textAlign: "center",
  },
});