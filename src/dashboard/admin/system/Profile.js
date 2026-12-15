// src/dashboard/admin/Profile.js
// ✅ Pure mobile (iOS + Android) — no web code

import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import * as ImagePicker from "expo-image-picker";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { updateProfile } from "firebase/auth";
import { db, auth } from "../../../services/firebase";
import { uploadToCloudinary } from "../../../services/cloudinary";
import { useAuth } from "../../../context/AuthContext";

const C = {
  primary: "#1a73e8",
  primarySoft: "#e8f0fe",
  dark: "#1f2937",
  success: "#1e8e3e",
  white: "#ffffff",
  gray: "#5f6368",
  bg: "#eaf2ff",
  danger: "#d93025",
  black: "#000000",
};

const getInitialForm = (user, userProfile) => ({
  name: userProfile?.name || user?.displayName || "",
  phone: userProfile?.phone || "",
  about: userProfile?.about || "",
  photoURL:
    userProfile?.photoURL ||
    userProfile?.photoUrl ||
    user?.photoURL ||
    user?.photoUrl ||
    "",
});

export default function AdminProfile() {
  const { user, userProfile, isAdmin } = useAuth();
  const [loading, setLoading] = useState({ saving: false, img: false });
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState(() => getInitialForm(user, userProfile));

  const isUserAdmin =
    isAdmin || user?.email?.toLowerCase() === "hridesh027@gmail.com";

  useEffect(() => {
    if (user || userProfile) {
      setForm(getInitialForm(user, userProfile));
    }
  }, [userProfile, user]);

  if (!user || !isUserAdmin) {
    return (
      <View style={styles.center}>
        <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
        <MaterialIcons name="lock-outline" size={44} color={C.danger} />
        <Text style={styles.unauthTitle}>Unauthorized Access</Text>
        <Text style={styles.unauthSub}>
          Please log in with an administrator account.
        </Text>
      </View>
    );
  }

  const avatarUri =
    form.photoURL || "https://ui-avatars.com/api/?name=Admin&background=1a73e8&color=fff";

  const pickImageNative = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Please allow access to your photo library to change your profile picture."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.length) return;
      await uploadImg(result.assets[0].uri, result.assets[0].mimeType);
    } catch (e) {
      Alert.alert("Error", "Could not open image picker.");
    }
  };

  const uploadImg = async (uri, mimeType) => {
    setLoading((p) => ({ ...p, img: true }));
    try {
      const result = await uploadToCloudinary(uri, mimeType);
      if (!result.success) throw new Error(result.error || "Upload failed");

      const secureUrl = result.url;
      await updateDoc(doc(db, "users", user.uid), { photoURL: secureUrl });
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { photoURL: secureUrl });
      }

      setForm((prev) => ({ ...prev, photoURL: secureUrl }));
      Alert.alert("Success", "Profile photo updated successfully!");
    } catch (e) {
      Alert.alert("Error", e.message || "Image upload failed");
    } finally {
      setLoading((p) => ({ ...p, img: false }));
    }
  };

  const saveProfile = async () => {
    setLoading((p) => ({ ...p, saving: true }));
    try {
      await updateDoc(doc(db, "users", user.uid), {
        ...form,
        updatedAt: serverTimestamp(),
      });
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: form.name });
      }
      setEdit(false);
      Alert.alert("Success", "Profile saved successfully!");
    } catch (e) {
      Alert.alert("Error", e.message || "Could not save profile");
    } finally {
      setLoading((p) => ({ ...p, saving: false }));
    }
  };

  return (
    <LinearGradient colors={["#dbeafe", "#eff6ff", C.bg]} style={styles.page}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <LinearGradient
            colors={["#0d47a1", "#1976d2", "#42a5f5"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.header}
          >
            <TouchableOpacity
              style={styles.avatarBox}
              onPress={() => edit && pickImageNative()}
              activeOpacity={edit ? 0.8 : 1}
              disabled={!edit}
            >
              <Image source={{ uri: avatarUri }} style={styles.avatar} />
              {edit && (
                <View style={styles.camBadge}>
                  {loading.img ? (
                    <ActivityIndicator size="small" color={C.white} />
                  ) : (
                    <MaterialIcons name="camera-alt" size={14} color={C.white} />
                  )}
                </View>
              )}
            </TouchableOpacity>

            <Text style={styles.name} numberOfLines={1}>
              {form.name || "Administrator"}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {user.email}
            </Text>
          </LinearGradient>

          <View style={styles.body}>
            <Field
              label="Full Name"
              val={form.name}
              edit={edit}
              on={(v) => setForm({ ...form, name: v })}
            />
            <Field
              label="About / Bio"
              val={form.about}
              edit={edit}
              on={(v) => setForm({ ...form, about: v })}
              textarea
            />
            <Field
              label="Phone Number"
              val={form.phone}
              edit={edit}
              on={(v) => setForm({ ...form, phone: v })}
              keyboardType="phone-pad"
            />

            {!edit ? (
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => setEdit(true)}
                activeOpacity={0.85}
              >
                <MaterialIcons name="edit" size={16} color={C.white} />
                <Text style={styles.btnText}>Edit Profile</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.row}>
                <TouchableOpacity
                  style={[styles.flex, styles.btn, { backgroundColor: C.success }]}
                  onPress={saveProfile}
                  disabled={loading.saving}
                  activeOpacity={0.85}
                >
                  {loading.saving ? (
                    <ActivityIndicator size="small" color={C.white} />
                  ) : (
                    <Text style={styles.btnText}>Save</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.flex, styles.btn, styles.cancelBtn]}
                  onPress={() => {
                    setEdit(false);
                    setForm(getInitialForm(user, userProfile));
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.btnText, { color: C.dark }]}>Cancel</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const Field = ({ label, val, edit, on, textarea, keyboardType }) => (
  <View>
    <Text style={styles.label}>{label}</Text>
    {edit ? (
      <TextInput
        style={[styles.input, textarea && styles.area]}
        value={val}
        onChangeText={on}
        multiline={textarea}
        keyboardType={keyboardType || "default"}
        placeholder={`Enter ${label.toLowerCase()}...`}
        placeholderTextColor="#94a3b8"
      />
    ) : (
      <Text style={styles.val}>{val || "---"}</Text>
    )}
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { flex: 1, minHeight: "100%" },
  center: { flex: 1, minHeight: "100%", justifyContent: "center", alignItems: "center", backgroundColor: C.bg, padding: 20 },
  unauthTitle: { color: C.danger, fontWeight: "800", fontSize: 15, marginTop: 8 },
  unauthSub: { color: C.gray, fontSize: 12, marginTop: 4, textAlign: "center" },

  scroll: { flexGrow: 1, minHeight: "100%", paddingTop: 120, paddingHorizontal: 16, paddingBottom: 32, alignItems: "center" },
  card: { width: "100%", maxWidth: 380, backgroundColor: C.white, borderRadius: 18, overflow: "hidden", elevation: 3 },

  header: { alignItems: "center", padding: 22 },
  avatarBox: { position: "relative", marginBottom: 10 },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: C.primarySoft },
  camBadge: { position: "absolute", bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: C.primary, justifyContent: "center", alignItems: "center", elevation: 2 },
  name: { fontSize: 16, fontWeight: "800", color: C.white },
  email: { fontSize: 11, color: C.primarySoft, marginTop: 2 },

  body: { padding: 16, gap: 14 },
  label: { fontSize: 10, fontWeight: "800", color: C.gray, textTransform: "uppercase", marginBottom: 4 },
  input: { backgroundColor: "#f8fafc", borderRadius: 10, paddingHorizontal: 12, height: 42, fontSize: 13, color: C.black },
  area: { height: 74, paddingTop: 10, textAlignVertical: "top" },
  val: { fontSize: 13, fontWeight: "700", color: C.black, paddingVertical: 6 },

  primaryBtn: { flexDirection: "row", gap: 6, backgroundColor: C.primary, height: 42, borderRadius: 21, justifyContent: "center", alignItems: "center", marginTop: 4 },
  row: { flexDirection: "row", gap: 8, marginTop: 4 },
  btn: { height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center" },
  cancelBtn: { backgroundColor: "#f1f5f9" },
  btnText: { color: C.white, fontSize: 12, fontWeight: "800" },
});