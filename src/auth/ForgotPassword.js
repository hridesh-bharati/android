// src/auth/ForgotPassword.js
import React, { useState } from "react";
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
import { resetPassword } from "../firebase/auth";
import { AUTH_COLORS, AUTH_THEMES, authStyles as styles } from "./authStyles";
import { AuthSpinner, useAuthTask } from "./AuthLoader";

const THEME = AUTH_THEMES.forgot;

export default function ForgotPassword({ navigation }) {
  const [email, setEmail] = useState("");
  const [focusedField, setFocusedField] = useState(null);
  const { loading, run } = useAuthTask();

  const handleReset = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      return Alert.alert("Error", "Please enter your registered email address");
    }

    try {
      await run("reset", () => resetPassword(cleanEmail));
      Alert.alert("Success", "Password reset instructions have been sent to your email.");
      navigation.navigate("Login");
    } catch (error) {
      Alert.alert("Error", error?.message || "Could not send reset email");
    }
  };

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
            <Text style={styles.systemTitle}>FORGOT PASSWORD</Text>
            <Text style={styles.brandSubtitle}>Enter your email to receive recovery link</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text
                style={[styles.fieldLabel, focusedField === "email" && styles.fieldLabelActive]}
              >
                Email
              </Text>
              <View
                style={[
                  styles.underlineInputRow,
                  focusedField === "email" && styles.underlineActive,
                ]}
              >
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter your email"
                  placeholderTextColor={AUTH_COLORS.whiteMuted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  editable={!loading}
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setFocusedField("email")}
                  onBlur={() => setFocusedField(null)}
                />
                <MaterialIcons
                  name="mail-outline"
                  size={18}
                  color={focusedField === "email" ? AUTH_COLORS.white : AUTH_COLORS.whiteSoft}
                />
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.submitButton,
                { backgroundColor: THEME.accentPink },
                loading && { opacity: 0.85 },
                pressed && !loading && { opacity: 0.88, transform: [{ scale: 0.99 }] },
              ]}
              onPress={handleReset}
              disabled={loading}
            >
              {loading ? (
                <AuthSpinner label="SENDING..." />
              ) : (
                <Text style={styles.submitButtonText}>SEND RESET LINK</Text>
              )}
            </Pressable>

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>Remembered your password? </Text>
              <Pressable disabled={loading} onPress={() => navigation.navigate("Login")}>
                <Text style={styles.switchLink}>Login</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}