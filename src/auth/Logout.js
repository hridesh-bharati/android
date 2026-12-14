// src/auth/Logout.js
import React, { useContext } from "react";
import { TouchableOpacity, Text, StyleSheet } from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { CommonActions, useNavigation } from "@react-navigation/native";
import { AuthContext } from "../context/AuthContext";
import { auth } from "../services/firebase";
import { AUTH_COLORS } from "./authStyles";
import { AuthSpinner, useAuthTask } from "./AuthLoader";

export default function Logout({ onPress }) {
  const { logout } = useContext(AuthContext) || {};
  const navigation = useNavigation();
  const { loading: busy, run } = useAuthTask();

  const goHome = () => {
    const state = navigation?.getState?.();
    const routeNames = state?.routeNames || [];

    if (routeNames.includes("MainTabs")) {
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: "MainTabs", state: { index: 0, routes: [{ name: "Home" }] } }],
        })
      );
      return;
    }

    if (routeNames.includes("Home")) {
      navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: "Home" }] }));
      return;
    }

    try {
      navigation.navigate("MainTabs", { screen: "Home" });
    } catch {
      navigation.navigate("Home");
    }
  };

  const handleLogout = async () => {
    if (typeof onPress === "function") return onPress();
    try {
      await run("logout", async () => {
        if (typeof logout === "function") await logout();
        else if (auth?.signOut) await auth.signOut();
      });
    } catch (error) {
      console.log("Logout error:", error);
    } finally {
      goHome();
    }
  };

  return (
    <TouchableOpacity
      style={[styles.logoutBtn, busy && styles.disabled]}
      onPress={handleLogout}
      disabled={busy}
      activeOpacity={0.8}
    >
      {busy ? (
        <AuthSpinner label="Logging out..." color="#dc2626" textStyle={styles.logoutText} />
      ) : (
        <>
          <MaterialIcons name="logout" size={18} color="#dc2626" />
          <Text style={styles.logoutText}>Logout</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: AUTH_COLORS.glassCard,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 999,
    gap: 8,
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  disabled: { opacity: 0.7 },
  logoutText: { color: "#dc2626", fontWeight: "800", fontSize: 12.5 },
});