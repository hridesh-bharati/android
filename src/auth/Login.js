// src/auth/Login.js
import React, { useState, useContext } from "react";
import {
  Text,
  View,
  TextInput,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import FontAwesome from "react-native-vector-icons/FontAwesome";
import { AuthContext, ADMIN_EMAILS } from "../context/AuthContext";
import { AUTH_COLORS, AUTH_THEMES, authStyles as styles } from "./authStyles";
import { AuthSpinner, useAuthTask } from "./AuthLoader";

const THEME = AUTH_THEMES.login;
const SAFE_ADMIN_EMAILS = Array.isArray(ADMIN_EMAILS) ? ADMIN_EMAILS : ["hridesh027@gmail.com"];

export default function Login({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [focusedField, setFocusedField] = useState(null);
  const { loading, activeKey, run } = useAuthTask();

  const { login, loginWithGoogle, loginWithGithub } = useContext(AuthContext) || {};

  const goPanel = (userEmail, userRole) => {
    const cleanEmail = (userEmail || "").trim().toLowerCase();
    const isAdmin = SAFE_ADMIN_EMAILS.includes(cleanEmail) || userRole === "admin";
    navigation.reset({ index: 0, routes: [{ name: isAdmin ? "AdminPanel" : "StudentPanel" }] });
  };

  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      return Alert.alert("Error", "Please enter email and password");
    }
    if (typeof login !== "function") {
      return Alert.alert("Config Error", "login method is missing in AuthContext");
    }

    try {
      const resUser = await run("email", () => login(cleanEmail, password));
      goPanel(resUser?.email || cleanEmail, resUser?.role);
    } catch (error) {
      Alert.alert("Login Failed", error?.message || "Could not log in");
    }
  };

  const handleSocialLogin = async (provider) => {
    const fn = provider === "Google" ? loginWithGoogle : loginWithGithub;
    if (typeof fn !== "function") {
      return Alert.alert(
        `${provider} Sign-In Unavailable`,
        `${provider} login method is not available in AuthContext.`
      );
    }

    try {
      const resUser = await run(provider, () => fn());
      goPanel(resUser?.email, resUser?.role);
    } catch (error) {
      Alert.alert(`${provider} Sign-In Failed`, error?.message || "Authentication failed");
    }
  };

  const socialProviders = [
    { key: "Google", icon: "google", size: 16 },
    { key: "GitHub", icon: "github", size: 17 },
  ];

  return (
    <LinearGradient
      colors={[THEME.gradTop, THEME.gradMid, THEME.gradBottom]}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={styles.wrapper}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <View style={styles.curveTopRight} pointerEvents="none" />
      <View style={styles.curveMidLeft} pointerEvents="none" />
      <View style={styles.curveBottomRight} pointerEvents="none" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerContainer}>
            <Text style={styles.systemTitle}>LOGIN SYSTEM</Text>
            <Text style={styles.brandSubtitle}>Sign in to continue</Text>
          </View>

          <View style={styles.form}>
            {[
              {
                key: "email",
                label: "Email",
                placeholder: "Enter your email",
                icon: "mail-outline",
                value: email,
                onChangeText: setEmail,
                keyboardType: "email-address",
                autoCapitalize: "none",
                secureTextEntry: false,
              },
              {
                key: "password",
                label: "Password",
                placeholder: "Enter your password",
                icon: "lock-outline",
                value: password,
                onChangeText: setPassword,
                secureTextEntry: true,
              },
            ].map((field) => {
              const active = focusedField === field.key;
              return (
                <View key={field.key} style={styles.inputGroup}>
                  <Text style={[styles.fieldLabel, active && styles.fieldLabelActive]}>
                    {field.label}
                  </Text>
                  <View style={[styles.underlineInputRow, active && styles.underlineActive]}>
                    <TextInput
                      style={styles.textInput}
                      placeholder={field.placeholder}
                      placeholderTextColor={AUTH_COLORS.whiteMuted}
                      autoCapitalize={field.autoCapitalize}
                      keyboardType={field.keyboardType}
                      secureTextEntry={field.secureTextEntry}
                      editable={!loading}
                      value={field.value}
                      onChangeText={field.onChangeText}
                      onFocus={() => setFocusedField(field.key)}
                      onBlur={() => setFocusedField(null)}
                    />
                    <MaterialIcons
                      name={field.icon}
                      size={18}
                      color={active ? AUTH_COLORS.white : AUTH_COLORS.whiteSoft}
                    />
                  </View>
                </View>
              );
            })}

            <Pressable
              style={styles.forgotPassContainer}
              disabled={loading}
              onPress={() => navigation.navigate("ForgotPassword")}
            >
              <Text style={styles.forgotPassText}>Forgot Password?</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.submitButton,
                { backgroundColor: THEME.accentPink },
                loading && { opacity: 0.85 },
                pressed && !loading && { opacity: 0.88, transform: [{ scale: 0.99 }] },
              ]}
              onPress={handleLogin}
              disabled={loading}
            >
              {activeKey === "email" ? (
                <AuthSpinner label="LOGGING IN..." />
              ) : (
                <Text style={styles.submitButtonText}>LOGIN</Text>
              )}
            </Pressable>

            <View style={styles.socialRow}>
              {socialProviders.map((p) => (
                <Pressable
                  key={p.key}
                  style={({ pressed }) => [
                    styles.socialPill,
                    loading && { opacity: 0.65 },
                    pressed && !loading && { opacity: 0.75 },
                  ]}
                  onPress={() => handleSocialLogin(p.key)}
                  disabled={loading}
                >
                  {activeKey === p.key ? (
                    <AuthSpinner />
                  ) : (
                    <FontAwesome name={p.icon} size={p.size} color={AUTH_COLORS.white} />
                  )}
                  <Text style={styles.socialPillText}>{p.key}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>Don&apos;t have an account? </Text>
              <Pressable disabled={loading} onPress={() => navigation.navigate("Signup")}>
                <Text style={styles.switchLink}>Sign Up</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}