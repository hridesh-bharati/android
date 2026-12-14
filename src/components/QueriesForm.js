// src/components/QueriesForm.js
import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  ActivityIndicator,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { db } from "../services/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { sendEmailNotification, supportTemplate } from "../services/emailService";

const T = {
  gradStart: "#0b63ce",
  gradMid: "#0c8599",
  gradEnd: "#0d9488",
  white: "#ffffff",
  ink: "#1e293b",
  subInk: "#64748b",
  muted: "#94a3b8",
  line: "#cbd5e1",
  tealAccent: "#0d9488",
  blueAccent: "#0b63ce",
  softTint: "#f0fdfa",
};

const FIELDS = [
  { name: "fullName", label: "Your Name", hint: "Full Name", icon: "person-outline", keyboard: "default", cap: "words" },
  { name: "mobile", label: "Mobile Number", hint: "Mobile Number", icon: "phone-iphone", keyboard: "phone-pad", maxLength: 10 },
  { name: "email", label: "Email Address", hint: "Email Address", icon: "mail-outline", keyboard: "email-address", cap: "none" },
  { name: "title", label: "Subject / Course", hint: "Subject / Course Query", icon: "menu-book", keyboard: "default", cap: "sentences" },
];

const INITIAL_FORM = {
  fullName: "",
  mobile: "",
  email: "",
  title: "",
  query: "",
};

export default function QueriesForm() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);

  const setField = (key, value) =>
    setFormData((prev) => ({ ...prev, [key]: value }));

  const clearForm = () => {
    setFormData(INITIAL_FORM);
    setFocusedField(null);
  };

  const handleSubmit = async () => {
    const hasEmpty = Object.values(formData).some((v) => !String(v).trim());
    if (hasEmpty) {
      Alert.alert(
        "Missing Fields",
        "Please fill out all sections before submitting your query."
      );
      return;
    }

    try {
      setLoading(true);
      const payload = {
        fullName: formData.fullName.trim(),
        mobile: formData.mobile.trim(),
        email: formData.email.trim().toLowerCase(),
        title: formData.title.trim(),
        query: formData.query.trim(),
      };

      await addDoc(collection(db, "studentQueries"), {
        ...payload,
        timestamp: serverTimestamp(),
        status: "pending",
      });

      await sendEmailNotification(
        "hridesh027@gmail.com",
        `New Inquiry: ${payload.title}`,
        supportTemplate(payload)
      );

      Alert.alert("Success", "Your query has been dispatched successfully.");
      clearForm();
    } catch (err) {
      console.error("Support submit error:", err);
      Alert.alert("Error", err?.message || "System Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={[T.gradStart, T.gradMid, T.gradEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={s.gradientBg}
    >
      <SafeAreaView edges={["top"]} style={s.safe}>
        <StatusBar barStyle="light-content" backgroundColor={T.gradStart} />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={s.flex}
        >
          <ScrollView
            contentContainerStyle={s.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={s.header}>
              <Text style={s.headerTitle}>Help & Support</Text>
              <Text style={s.headerSub}>Send a query and get quick assistance</Text>
            </View>

            <View style={s.card}>
              {FIELDS.map((f) => {
                const isFocused = focusedField === f.name;
                const val = formData[f.name];

                return (
                  <View key={f.name} style={s.rowBlock}>
                    <Text style={[s.smallLabel, isFocused && s.smallLabelActive]}>
                      {f.label}
                    </Text>

                    <View style={[s.underlineWrap, isFocused && s.underlineActive]}>
                      <TextInput
                        style={s.underlineInput}
                        placeholder={f.hint}
                        placeholderTextColor={T.ink}
                        keyboardType={f.keyboard}
                        maxLength={f.maxLength}
                        autoCapitalize={f.cap || "none"}
                        value={val}
                        onChangeText={(txt) => setField(f.name, txt)}
                        onFocus={() => setFocusedField(f.name)}
                        onBlur={() => setFocusedField(null)}
                      />
                      {val.length > 0 ? (
                        <Pressable onPress={() => setField(f.name, "")} hitSlop={8}>
                          <MaterialIcons name="close" size={18} color={T.subInk} />
                        </Pressable>
                      ) : (
                        <MaterialIcons
                          name={f.icon}
                          size={18}
                          color={isFocused ? T.tealAccent : T.subInk}
                        />
                      )}
                    </View>
                  </View>
                );
              })}

              <View style={s.messageBlock}>
                <Text
                  style={[
                    s.smallLabel,
                    focusedField === "query" && s.smallLabelActive,
                  ]}
                >
                  Your Message
                </Text>
                <View
                  style={[
                    s.messageBox,
                    focusedField === "query" && s.messageBoxActive,
                  ]}
                >
                  <TextInput
                    style={s.messageInput}
                    placeholder="Write your query details..."
                    placeholderTextColor={T.muted}
                    multiline
                    numberOfLines={3}
                    value={formData.query}
                    onChangeText={(txt) => setField("query", txt)}
                    onFocus={() => setFocusedField("query")}
                    onBlur={() => setFocusedField(null)}
                  />
                </View>
              </View>

              <View style={s.inlineActions}>
                <Pressable
                  onPress={clearForm}
                  disabled={loading}
                  style={({ pressed }) => [
                    s.clearBtn,
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <Text style={s.clearBtnText}>Clear</Text>
                </Pressable>

                <LinearGradient
                  colors={[T.gradStart, T.gradEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={s.pillBtnGrad}
                >
                  <Pressable
                    onPress={handleSubmit}
                    disabled={loading}
                    style={({ pressed }) => [
                      s.pillBtn,
                      pressed && { opacity: 0.88 },
                    ]}
                  >
                    {loading ? (
                      <ActivityIndicator color={T.white} size="small" />
                    ) : (
                      <Text style={s.pillBtnText}>SEND</Text>
                    )}
                  </Pressable>
                </LinearGradient>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  gradientBg: { flex: 1 },
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 34,
  },
  header: {
    paddingHorizontal: 4,
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: T.white,
    letterSpacing: 0.3,
  },
  headerSub: {
    fontSize: 13,
    fontWeight: "500",
    color: "rgba(255,255,255,0.9)",
    marginTop: 4,
  },
  card: {
    backgroundColor: T.white,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 7,
  },
  rowBlock: {
    marginBottom: 18,
  },
  messageBlock: {
    marginBottom: 22,
  },
  smallLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: T.tealAccent,
    marginBottom: 4,
  },
  smallLabelActive: {
    color: T.blueAccent,
    fontWeight: "700",
  },
  underlineWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: T.line,
    paddingBottom: 8,
  },
  underlineActive: {
    borderBottomColor: T.blueAccent,
    borderBottomWidth: 1.5,
  },
  underlineInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: T.ink,
    paddingVertical: 2,
    marginRight: 10,
  },
  messageBox: {
    marginTop: 4,
    backgroundColor: T.softTint,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ccfbf1",
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 88,
  },
  messageBoxActive: {
    borderColor: T.blueAccent,
    backgroundColor: T.white,
  },
  messageInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: T.ink,
    textAlignVertical: "top",
    lineHeight: 20,
  },
  inlineActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 2,
  },
  clearBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: T.softTint,
    borderWidth: 1,
    borderColor: "#99f6e4",
  },
  clearBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: T.blueAccent,
  },
  pillBtnGrad: {
    borderRadius: 999,
    shadowColor: T.gradStart,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  pillBtn: {
    paddingHorizontal: 26,
    height: 44,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
    minWidth: 120,
  },
  pillBtnText: {
    color: T.white,
    fontSize: 12.5,
    fontWeight: "800",
    letterSpacing: 1,
  },
});