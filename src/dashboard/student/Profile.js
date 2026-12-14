// src/dashboard/student/Profile.js
import React, { useEffect, useState, useMemo, useCallback, useRef } from "react";
import {
  StyleSheet, Text, View, Image, ImageBackground, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator, Alert, Share,
  Modal, Clipboard, Switch,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import {
  collection, doc, getDocs, onSnapshot, or, query,
  setDoc, deleteDoc, serverTimestamp, where,
} from "firebase/firestore";
import { db, auth } from "../../services/firebase";
import { uploadToCloudinary } from "../../services/cloudinary";
import { useAuth, ADMIN_EMAILS } from "../../context/AuthContext";
import { useMyPresence, useUserOnline } from "../../services/onlinePresence";

const WALLPAPER_KEY = "@drishtee_profile_wallpaper";
const COOLDOWN_KEY = "@drishtee_profile_cooldown_meta";
const ABOUT_MAX = 20;
const COOLDOWN_MS = 15 * 24 * 60 * 60 * 1000;

const C = {
  white: "#FFFFFF", bg: "#F4F7FB", ink: "#0F172A", sub: "#64748B",
  border: "#E2E8F0", soft: "#EFF6FF", ice: "#F8FAFC",
  navy: "#1D4ED8", sky: "#0EA5E9", indigo: "#4F46E5",
  amber: "#D97706", danger: "#DC2626", online: "#22C55E",
};

const safe = (v) => {
  if (v === null || v === undefined) return "—";
  const s = String(v).trim();
  return !s || ["undefined", "null"].includes(s.toLowerCase()) ? "—" : s;
};

const pickName = (r = {}) =>
  [r.fullName, r.name, r.studentName, r.displayName]
    .find((x) => typeof x === "string" && x.trim() && x.trim().toLowerCase() !== "undefined")
    ?.trim() || "Member";

const pickPhoto = (r = {}) =>
  [r.photoUrl, r.photoURL, r.photo, r.avatar, r.image]
    .find((x) => typeof x === "string" && x.trim())
    ?.trim() || "";

const getAvatar = (photo, name) =>
  photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "U")}&background=1D4ED8&color=fff`;

const toMs = (ts) => {
  if (!ts) return 0;
  if (typeof ts === "number") return ts;
  if (ts?.toMillis) return ts.toMillis();
  if (ts?.seconds) return ts.seconds * 1000;
  const p = Date.parse(ts);
  return Number.isNaN(p) ? 0 : p;
};

const getCooldown = (lastMs) => {
  const valid = toMs(lastMs);
  if (!valid || Date.now() - valid >= COOLDOWN_MS) return { locked: false, label: "" };
  const rem = COOLDOWN_MS - (Date.now() - valid);
  const d = Math.floor(rem / 86400000);
  const h = Math.ceil((rem % 86400000) / 3600000);
  return { locked: true, label: d > 0 ? `${d}d ${h}h left` : `${h}h left` };
};

const maskId = (val) => {
  const d = String(val || "").replace(/\D/g, "");
  return d.length >= 4 ? `********${d.slice(-4)}` : "—";
};

const maskMobile = (val) => {
  const d = safe(val).replace(/\D/g, "");
  return d.length < 4 ? "••••••••••" : `${d.slice(0, 2)}••••••${d.slice(-2)}`;
};

const maskEmail = (val) => {
  const s = safe(val);
  if (!s.includes("@")) return "••••••@••••.com";
  const [u, dom] = s.split("@");
  return `${u.slice(0, 2)}••••••@${dom}`;
};

const Row = ({ icon, label, value, last, blur }) => (
  <View style={[s.row, !last && s.line]}>
    <View style={s.rowIcon}><MaterialIcons name={icon} size={18} color={C.navy} /></View>
    <View style={s.f1}>
      <Text style={s.lbl}>{label}</Text>
      <Text style={[s.val, blur && s.blurVal]} numberOfLines={1}>{safe(value)}</Text>
    </View>
  </View>
);

const Card = ({ title, icon, rows, right }) => (
  <View style={s.card}>
    <View style={s.cardHead}>
      <View style={s.headBadge}><MaterialIcons name={icon} size={17} color={C.navy} /></View>
      <Text style={[s.cardTitle, s.f1]}>{title}</Text>
      {right}
    </View>
    {rows.map((r, i) => <Row key={r.label} {...r} last={i === rows.length - 1} />)}
  </View>
);

export default function Profile({ route, navigation, onBackToDashboard }) {
  const { user, fullName, displayName, photoURL, userProfile, role, isAdmin: ctxAdmin } = useAuth() || {};
  const me = user || auth.currentUser;
  const myUid = me?.uid || "";
  const myEmail = (me?.email || "").trim().toLowerCase();
  const myName = pickName({ fullName: userProfile?.fullName || fullName, name: userProfile?.name, displayName: displayName || me?.displayName });
  const myPhoto = getAvatar(pickPhoto({ photoURL, photoUrl: userProfile?.photoUrl || userProfile?.photoURL || me?.photoURL }), myName);

  useMyPresence(myUid);

  const isViewerAdmin = Boolean(
    ctxAdmin || role === "admin" || (myEmail && (Array.isArray(ADMIN_EMAILS) ? ADMIN_EMAILS : []).includes(myEmail))
  );

  const params = route?.params || {};
  const paramMember = params.member || params.profile || null;
  const targetEmail = (params.email || paramMember?.email || myEmail || "").trim().toLowerCase();
  const targetParamId = String(params.studentId || params.uid || paramMember?.uid || paramMember?.id || "").trim();

  const [student, setStudent] = useState(paramMember || null);
  const [loading, setLoading] = useState(!paramMember);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [localBg, setLocalBg] = useState("");
  const [localMeta, setLocalMeta] = useState({ wallpaperUpdatedAt: 0, aboutUpdatedAt: 0 });
  const docRefRef = useRef(null);

  const [resolvedUid, setResolvedUid] = useState(
    paramMember?.uid && paramMember.uid !== "—" ? String(paramMember.uid).trim() : ""
  );
  const [followersList, setFollowersList] = useState([]);
  const [followingList, setFollowingList] = useState([]);
  const [requestsList, setRequestsList] = useState([]);
  const [isFollower, setIsFollower] = useState(false);
  const [isRequested, setIsRequested] = useState(false);
  const [relBusy, setRelBusy] = useState(false);
  const [sheetMode, setSheetMode] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);

  const [isPrivate, setIsPrivate] = useState(Boolean(paramMember?.isPrivate));
  const [savingPriv, setSavingPriv] = useState(false);
  const [editingAbout, setEditingAbout] = useState(false);
  const [aboutText, setAboutText] = useState("");
  const [savingAbout, setSavingAbout] = useState(false);

  const isOwnProfile = useMemo(() => {
    if (myUid && ((targetParamId && targetParamId === myUid) || (resolvedUid && resolvedUid === myUid))) return true;
    const docMail = (student?.email || "").trim().toLowerCase();
    return Boolean(myEmail && (targetEmail === myEmail || (docMail && docMail === myEmail)));
  }, [myUid, myEmail, targetParamId, resolvedUid, targetEmail, student?.email]);

  const targetUid = useMemo(() => {
    if (isOwnProfile && myUid) return myUid;
    if (resolvedUid) return resolvedUid;
    if (student?.uid) return String(student.uid).trim();
    return targetParamId || "";
  }, [isOwnProfile, myUid, resolvedUid, student?.uid, targetParamId]);

  const isTargetOnline = useUserOnline(targetUid, isOwnProfile ? Boolean(myUid) : Boolean(student?.isOnline));

  const canSeeFull = isOwnProfile || isViewerAdmin || !isPrivate || isFollower;
  const relation = isFollower ? "following" : isRequested ? "requested" : "none";
  const wallpaper = student?.wallpaperUrl || (isOwnProfile ? localBg : "");

  const bgCooldown = useMemo(
    () => getCooldown(student?.wallpaperUpdatedAt || (isOwnProfile ? localMeta.wallpaperUpdatedAt : 0)),
    [student?.wallpaperUpdatedAt, isOwnProfile, localMeta.wallpaperUpdatedAt]
  );

  const aboutCooldown = useMemo(
    () => getCooldown(student?.aboutUpdatedAt || (isOwnProfile ? localMeta.aboutUpdatedAt : 0)),
    [student?.aboutUpdatedAt, isOwnProfile, localMeta.aboutUpdatedAt]
  );

  useEffect(() => {
    AsyncStorage.getItem(WALLPAPER_KEY).then((v) => v && setLocalBg(v)).catch(() => {});
    AsyncStorage.getItem(COOLDOWN_KEY)
      .then((raw) => {
        if (!raw) return;
        const p = JSON.parse(raw);
        setLocalMeta({ wallpaperUpdatedAt: toMs(p?.wallpaperUpdatedAt), aboutUpdatedAt: toMs(p?.aboutUpdatedAt) });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!targetEmail && !targetParamId) return setLoading(false);
    let unsubDoc = () => {};
    let active = true;

    const attachDoc = (ref) => {
      docRefRef.current = ref;
      unsubDoc = onSnapshot(
        ref,
        (snap) => {
          if (!active) return;
          if (!snap.exists()) {
            setStudent(null);
            return setLoading(false);
          }
          const data = snap.data() || {};
          if (data.uid) setResolvedUid(String(data.uid).trim());
          if (typeof data.isPrivate === "boolean") setIsPrivate(data.isPrivate);
          setStudent({ id: snap.id, ...data });
          setLoading(false);
        },
        () => active && setLoading(false)
      );
    };

    const lookupId = targetEmail || targetParamId;
    attachDoc(doc(db, "admissions", lookupId));

    const conds = [
      ...(targetEmail ? [where("email", "==", targetEmail), where("id", "==", targetEmail)] : []),
      ...(targetParamId ? [where("uid", "==", targetParamId), where("id", "==", targetParamId)] : []),
    ];

    if (conds.length) {
      getDocs(query(collection(db, "admissions"), or(...conds)))
        .then((snap) => {
          if (!active || snap.empty) return;
          const match = snap.docs[0];
          if (match.id !== lookupId) {
            unsubDoc();
            attachDoc(match.ref);
          }
        })
        .catch(() => {});
    }

    return () => { active = false; unsubDoc(); };
  }, [targetEmail, targetParamId]);

  useEffect(() => {
    if (!targetUid) {
      setFollowersList([]); setFollowingList([]); setRequestsList([]);
      setIsFollower(false); setIsRequested(false);
      return undefined;
    }
    const uFol = onSnapshot(collection(db, "users", targetUid, "followers"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setFollowersList(list);
      setIsFollower(Boolean(myUid && list.some((x) => x.id === myUid)));
    }, () => {});
    const uFing = onSnapshot(collection(db, "users", targetUid, "following"), (snap) => {
      setFollowingList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    }, () => {});
    const uReq = onSnapshot(collection(db, "users", targetUid, "followRequests"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setRequestsList(list);
      setIsRequested(Boolean(myUid && list.some((x) => x.id === myUid)));
    }, () => {});
    return () => { uFol(); uFing(); uReq(); };
  }, [targetUid, myUid]);

  const savePatch = useCallback(async (patch) => {
    const refs = [];
    if (docRefRef.current) refs.push(docRefRef.current);
    if (targetEmail) refs.push(doc(db, "admissions", targetEmail));
    if (targetUid) refs.push(doc(db, "users", targetUid));
    const unique = Array.from(new Map(refs.map((r) => [r.path, r])).values());
    await Promise.all(unique.map((r) => setDoc(r, { ...patch, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {})));
  }, [targetEmail, targetUid]);

  const saveCooldown = async (patch) => {
    setLocalMeta((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(COOLDOWN_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const warnCooldown = (title, label) => {
    Alert.alert(`${title} Locked`, `You can update ${title.toLowerCase()} once every 15 days (${label}).`);
  };

  const pickWallpaper = async () => {
    if (!isOwnProfile || uploadingBg) return;
    if (bgCooldown.locked) return warnCooldown("Wallpaper", bgCooldown.label);

    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") return Alert.alert("Permission Required", "Allow gallery access.");
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.85,
      });
      const asset = res.canceled ? null : res.assets?.[0];
      if (!asset?.uri) return;

      setUploadingBg(true);
      const up = await uploadToCloudinary(asset.uri, asset.mimeType || "image/jpeg");
      if (!up.success || !up.url) throw new Error(up.error || "Upload failed");

      const nowMs = Date.now();
      setLocalBg(up.url);
      AsyncStorage.setItem(WALLPAPER_KEY, up.url).catch(() => {});
      await saveCooldown({ wallpaperUpdatedAt: nowMs });
      await savePatch({ wallpaperUrl: up.url, wallpaperUpdatedAt: nowMs });
      setStudent((p) => (p ? { ...p, wallpaperUrl: up.url, wallpaperUpdatedAt: nowMs } : p));
    } catch (e) {
      Alert.alert("Upload Error", e?.message || "Could not update wallpaper.");
    } finally {
      setUploadingBg(false);
    }
  };

  const openAboutEditor = () => {
    if (!isOwnProfile) return;
    if (aboutCooldown.locked) return warnCooldown("About", aboutCooldown.label);
    setAboutText(String(student?.about || "Available").slice(0, ABOUT_MAX));
    setEditingAbout(true);
  };

  const handleSaveAbout = async () => {
    if (!isOwnProfile || savingAbout) return;
    if (aboutCooldown.locked) return warnCooldown("About", aboutCooldown.label);
    const cleaned = aboutText.trim().slice(0, ABOUT_MAX) || "Available";
    const nowMs = Date.now();
    setSavingAbout(true);
    try {
      await saveCooldown({ aboutUpdatedAt: nowMs });
      await savePatch({ about: cleaned, aboutUpdatedAt: nowMs });
      setStudent((p) => (p ? { ...p, about: cleaned, aboutUpdatedAt: nowMs } : p));
      setEditingAbout(false);
    } catch {
      Alert.alert("Error", "Could not save about.");
    } finally {
      setSavingAbout(false);
    }
  };

  const handleFollowAction = async () => {
    if (!myUid) return Alert.alert("Login Required", "Please sign in first.");
    if (!targetUid || isOwnProfile || relBusy) return;
    setRelBusy(true);
    try {
      const reqRef = doc(db, "users", targetUid, "followRequests", myUid);
      const folRef = doc(db, "users", targetUid, "followers", myUid);
      const fingRef = doc(db, "users", myUid, "following", targetUid);
      if (relation === "none") {
        await setDoc(reqRef, { uid: myUid, name: myName, fullName: myName, photoUrl: myPhoto, status: "pending", createdAt: serverTimestamp() });
        setIsRequested(true);
      } else if (relation === "requested") {
        await deleteDoc(reqRef);
        setIsRequested(false);
      } else {
        await deleteDoc(folRef);
        await deleteDoc(fingRef).catch(() => {});
        setIsFollower(false);
      }
    } catch (e) {
      Alert.alert("Follow Error", e?.message || "Could not update follow status.");
    } finally {
      setRelBusy(false);
    }
  };

  const handleAcceptRequest = async (item) => {
    if (!targetUid || !item?.id) return;
    const itemName = pickName(item);
    await setDoc(doc(db, "users", targetUid, "followers", item.id), { uid: item.id, name: itemName, fullName: itemName, photoUrl: item.photoUrl || "", createdAt: serverTimestamp() });
    await setDoc(doc(db, "users", item.id, "following", targetUid), { uid: targetUid, name: student?.name || "Member", fullName: student?.name || "Member", photoUrl: student?.photoUrl || "", createdAt: serverTimestamp() }).catch(() => {});
    await deleteDoc(doc(db, "users", targetUid, "followRequests", item.id));
  };

  const handleDeclineRequest = async (reqId) => {
    if (targetUid && reqId) await deleteDoc(doc(db, "users", targetUid, "followRequests", reqId)).catch(() => {});
  };

  const handleTogglePrivate = async (nextVal) => {
    if (!isOwnProfile || savingPriv) return;
    setIsPrivate(nextVal);
    setSavingPriv(true);
    try {
      await savePatch({ isPrivate: nextVal });
    } catch {
      setIsPrivate(!nextVal);
      Alert.alert("Error", "Could not update privacy.");
    } finally {
      setSavingPriv(false);
    }
  };

  const openMember = (item) => {
    setSheetMode(null);
    const itemName = pickName(item);
    const nextParams = {
      uid: item.uid || item.id,
      email: item.email,
      member: { uid: item.uid || item.id, name: itemName, fullName: itemName, photoUrl: item.photoUrl },
    };
    if (navigation?.push) navigation.push("Profile", nextParams);
    else navigation?.navigate?.("Profile", nextParams);
  };

  const sections = useMemo(() => {
    if (!student || !canSeeFull) return [];
    const rawMobile = student.mobile || student.phone || student.contact;
    const rawEmail = student.email || student.studentEmail || (isOwnProfile ? user?.email : "");
    return [
      {
        title: "Basic & Family Info", icon: "badge",
        rows: [
          { icon: "person", label: "Full Name", value: pickName(student) },
          { icon: "face", label: "Father's Name", value: student.fatherName },
          { icon: "face-3", label: "Mother's Name", value: student.motherName },
          { icon: "cake", label: "Date of Birth", value: student.dob },
          { icon: "wc", label: "Gender", value: student.gender },
          { icon: "category", label: "Category", value: student.category },
        ],
      },
      {
        title: "Contact & Verification", icon: "contact-phone",
        rows: [
          { icon: "phone", label: "Mobile Number", value: isOwnProfile ? rawMobile : maskMobile(rawMobile), blur: !isOwnProfile && safe(rawMobile) !== "—" },
          { icon: "mail", label: "Email Address", value: isOwnProfile ? rawEmail : maskEmail(rawEmail), blur: !isOwnProfile && safe(rawEmail) !== "—" },
          { icon: "fingerprint", label: "ID Number", value: maskId(student.aadharNo) },
        ],
      },
      {
        title: "Academic & Enrollment", icon: "school",
        rows: [
          { icon: "menu-book", label: "Enrolled Course", value: student.course || student.program },
          { icon: "domain", label: "Study Center / Branch", value: student.branch || student.centerCode },
          { icon: "event-available", label: "Admission Date", value: student.admissionDate },
          { icon: "workspace-premium", label: "Qualification", value: student.qualification },
          { icon: "verified", label: "Status", value: (student.status || "pending").toUpperCase() },
        ],
      },
      {
        title: "Address Details", icon: "home",
        rows: [
          { icon: "place", label: "Full Address", value: student.address },
          { icon: "holiday-village", label: "Village / Town", value: student.village },
          { icon: "markunread-mailbox", label: "Post Office", value: student.post },
          { icon: "local-police", label: "Police Station", value: student.thana },
          { icon: "location-city", label: "District", value: student.city },
          { icon: "map", label: "State", value: student.state },
          { icon: "pin-drop", label: "Pincode", value: student.pincode },
        ],
      },
    ];
  }, [student, canSeeFull, isOwnProfile, user?.email]);

  if (loading) {
    return <View style={s.center}><ActivityIndicator size="small" color={C.navy} /></View>;
  }

  if (!student) {
    return (
      <View style={s.center}>
        <MaterialIcons name="person-off" size={34} color={C.amber} />
        <Text style={s.emptyTitle}>Profile Not Synced</Text>
        <Text style={s.emptySub}>{targetEmail || "Account not linked"}</Text>
      </View>
    );
  }

  const displayNameText = pickName(student);
  const avatar = getAvatar(pickPhoto(student), displayNameText);
  const followLabel = relation === "following" ? "Following" : relation === "requested" ? "Requested" : "Follow";
  const shareHandle = `@${displayNameText.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "") || "drishtee.member"}`;
  const shareLink = `https://drishteeindia.com/profile/${encodeURIComponent(targetUid || student.regNo || shareHandle.slice(1))}`;

  const btns = isOwnProfile
    ? [
        {
          icon: "dashboard",
          label: "Dashboard",
          primary: true,
          onPress: () => (onBackToDashboard ? onBackToDashboard() : navigation?.navigate?.("StudentPanel")),
        },
        {
          icon: "wallpaper",
          label: uploadingBg ? "Uploading..." : bgCooldown.locked ? bgCooldown.label : "Wallpaper",
          disabled: uploadingBg,
          onPress: pickWallpaper,
        },
      ]
    : [
        ...(targetUid
          ? [{
              icon: relation === "none" ? "person-add" : "check",
              label: followLabel,
              primary: relation === "none",
              disabled: relBusy,
              onPress: handleFollowAction,
            }]
          : []),
        { icon: "share", label: "Share", onPress: () => setShareOpen(true) },
      ];

  const sharePill = (
    <View style={s.coverTop}>
      <TouchableOpacity style={s.sharePill} onPress={() => setShareOpen(true)}>
        <MaterialIcons name="share" size={14} color={C.white} />
        <Text style={s.pillTxt}>Share</Text>
      </TouchableOpacity>
    </View>
  );

  const sheetItems = sheetMode === "followers" ? followersList : sheetMode === "following" ? followingList : requestsList;
  const sheetTitle = sheetMode === "followers"
    ? `Followers (${followersList.length})`
    : sheetMode === "following"
    ? `Following (${followingList.length})`
    : `Requests (${requestsList.length})`;

  return (
    <View style={s.root}>
      <View style={s.pWhiteBar} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.headCard}>
          {wallpaper ? (
            <ImageBackground source={{ uri: wallpaper }} style={s.cover} resizeMode="cover">
              {sharePill}
            </ImageBackground>
          ) : (
            <LinearGradient colors={[C.navy, C.indigo, C.sky]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.cover}>
              {sharePill}
            </LinearGradient>
          )}

          <View style={s.idBody}>
            <View style={s.topIdentityRow}>
              <View style={s.avatarBox}>
                <View style={s.avatarWrap}>
                  <Image source={{ uri: avatar }} style={s.avatar} resizeMode="cover" />
                </View>
                {isTargetOnline && <View style={s.onlineDot} />}
              </View>

              <View style={s.statusRow}>
                {isTargetOnline && (
                  <View style={s.onlineBadge}>
                    <View style={s.onlineMiniDot} />
                    <Text style={s.onlineTxt}>Online</Text>
                  </View>
                )}
                <View style={s.handlePill}>
                  <Text style={s.handleTxt} numberOfLines={1}>{shareHandle}</Text>
                </View>
              </View>
            </View>

            <Text style={s.name}>{displayNameText}</Text>
            {canSeeFull && (
              <Text style={s.meta}>
                {[student.course || student.program, student.branch || student.centerCode].filter(Boolean).join(" · ")}
              </Text>
            )}

            <View style={s.btnRow}>
              {btns.map((b) => (
                <TouchableOpacity
                  key={b.label}
                  style={[s.btn, b.primary ? s.btnPri : s.btnSec]}
                  disabled={b.disabled}
                  onPress={b.onPress}
                >
                  <MaterialIcons name={b.icon} size={16} color={b.primary ? C.white : C.ink} />
                  <Text style={[s.btnTxt, b.primary ? s.txtPri : s.txtSec]}>{b.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {canSeeFull && Boolean(targetUid) && (
              <View style={s.statsRow}>
                {[
                  { key: "followers", n: followersList.length, l: "Followers" },
                  { key: "following", n: followingList.length, l: "Following" },
                  { key: "requests", n: requestsList.length, l: "Requests" },
                ].map((st) => (
                  <TouchableOpacity key={st.key} style={s.statBox} onPress={() => setSheetMode(st.key)}>
                    <Text style={s.statNum}>{st.n}</Text>
                    <Text style={s.statLbl}>{st.l}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>

        <View style={s.list}>
          <View style={s.card}>
            <View style={s.aboutTop}>
              <Text style={s.cardTitle}>About</Text>
              {isOwnProfile && !editingAbout && (
                <TouchableOpacity onPress={openAboutEditor}>
                  <Text style={[s.linkTxt, aboutCooldown.locked && s.txtMuted]}>
                    {aboutCooldown.locked ? aboutCooldown.label : "Edit"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            {editingAbout ? (
              <View style={s.gap8}>
                <TextInput
                  style={s.input}
                  value={aboutText}
                  maxLength={ABOUT_MAX}
                  onChangeText={(t) => setAboutText(t.slice(0, ABOUT_MAX))}
                  placeholder="Max 20 chars..."
                  placeholderTextColor={C.sub}
                />
                <View style={s.aboutFoot}>
                  <Text style={s.count}>{aboutText.length}/{ABOUT_MAX} · 15d</Text>
                  <View style={s.row6}>
                    <TouchableOpacity style={s.smallSec} onPress={() => setEditingAbout(false)}>
                      <Text style={s.txtSec}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.smallPri} disabled={savingAbout} onPress={handleSaveAbout}>
                      <Text style={s.txtPri}>{savingAbout ? "..." : "Save"}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ) : (
              <Text style={s.val} numberOfLines={1}>{safe(student.about || "Available")}</Text>
            )}
          </View>

          {isOwnProfile && (
            <View style={s.card}>
              <View style={s.aboutTop}>
                <View style={s.f1}>
                  <Text style={s.cardTitle}>Private Profile</Text>
                  <Text style={s.lbl}>Show only Pic, Name & About to non-followers</Text>
                </View>
                <Switch
                  value={isPrivate}
                  disabled={savingPriv}
                  onValueChange={handleTogglePrivate}
                  trackColor={{ false: C.border, true: C.soft }}
                  thumbColor={isPrivate ? C.navy : C.white}
                />
              </View>
            </View>
          )}

          {sections.map((sec) => <Card key={sec.title} {...sec} />)}
        </View>
      </ScrollView>

      <Modal visible={shareOpen} transparent animationType="fade" onRequestClose={() => setShareOpen(false)}>
        <View style={s.centerBackdrop}>
          <View style={s.shareCard}>
            <View style={s.sheetHead}>
              <Text style={s.sheetTitle}>Share Profile</Text>
              <TouchableOpacity onPress={() => setShareOpen(false)}>
                <MaterialIcons name="close" size={20} color={C.ink} />
              </TouchableOpacity>
            </View>
            <View style={s.shareBox}>
              <Image source={{ uri: avatar }} style={s.shareAvatar} />
              <Text style={s.shareName}>{displayNameText}</Text>
              <Text style={s.shareHandle}>{shareHandle}</Text>
            </View>
            <View style={s.rowEnd}>
              <TouchableOpacity style={s.smallSec} onPress={() => { Clipboard.setString(shareLink); Alert.alert("Copied", "Link copied."); }}>
                <Text style={s.txtSec}>Copy Link</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.smallPri} onPress={() => Share.share({ title: displayNameText, message: `${displayNameText} (${shareHandle})\n${shareLink}`, url: shareLink }).catch(() => {})}>
                <Text style={s.txtPri}>Share</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(sheetMode)} transparent animationType="slide" onRequestClose={() => setSheetMode(null)}>
        <View style={s.sheetBackdrop}>
          <View style={s.sheetCard}>
            <View style={s.sheetHead}>
              <Text style={s.sheetTitle}>{sheetTitle}</Text>
              <TouchableOpacity onPress={() => setSheetMode(null)}>
                <MaterialIcons name="close" size={20} color={C.ink} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {sheetItems.length === 0 ? (
                <Text style={s.emptySub}>No records found.</Text>
              ) : (
                sheetItems.map((item) => {
                  const itemName = pickName(item);
                  return (
                    <View key={item.id} style={s.reqRow}>
                      <TouchableOpacity style={s.flexRow} onPress={() => openMember(item)}>
                        <Image source={{ uri: getAvatar(item.photoUrl, itemName) }} style={s.reqAvatar} />
                        <Text style={s.reqName} numberOfLines={1}>{itemName}</Text>
                      </TouchableOpacity>
                      {sheetMode === "requests" && isOwnProfile && (
                        <View style={s.row6}>
                          <TouchableOpacity style={s.acceptBtn} onPress={() => handleAcceptRequest(item)}>
                            <Text style={s.txtPri}>Accept</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={s.declineBtn} onPress={() => handleDeclineRequest(item.id)}>
                            <Text style={s.declineTxt}>Decline</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  pWhiteBar: { height: 44, backgroundColor: C.white },
  scroll: { paddingBottom: 78 },
  f1: { flex: 1 },
  flexRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  row6: { flexDirection: "row", gap: 6 },
  rowEnd: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
  gap8: { gap: 8 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: C.bg, padding: 24 },
  emptyTitle: { fontSize: 15, fontWeight: "800", color: C.ink, marginTop: 8 },
  emptySub: { fontSize: 12, color: C.sub, marginTop: 4, textAlign: "center", paddingVertical: 8 },

  headCard: { backgroundColor: C.white, borderBottomLeftRadius: 22, borderBottomRightRadius: 22, overflow: "hidden", borderBottomWidth: 1, borderBottomColor: C.border },
  cover: { height: 200, width: "100%" },
  coverTop: { flex: 1, alignItems: "flex-start", padding: 12 },
  sharePill: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(15,23,42,0.55)", paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  pillTxt: { fontSize: 10.5, fontWeight: "700", color: C.white },

  idBody: { paddingHorizontal: 16, paddingBottom: 16 },
  topIdentityRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 8 },
  avatarBox: { width: 96, height: 96, marginTop: -48 },
  avatarWrap: { width: 96, height: 96, borderRadius: 48, borderWidth: 4, borderColor: C.white, backgroundColor: C.soft, overflow: "hidden" },
  avatar: { width: "100%", height: "100%" },
  onlineDot: { position: "absolute", right: 3, bottom: 3, width: 18, height: 18, borderRadius: 9, backgroundColor: C.online, borderWidth: 3, borderColor: C.white },

  statusRow: { flexDirection: "row", alignItems: "center", gap: 6, maxWidth: "68%" },
  onlineBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#DCFCE7", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  onlineMiniDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.online },
  onlineTxt: { fontSize: 10.5, fontWeight: "800", color: "#15803D" },
  handlePill: { backgroundColor: C.soft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  handleTxt: { fontSize: 11, fontWeight: "700", color: C.navy },

  name: { fontSize: 20, fontWeight: "800", color: C.ink },
  meta: { fontSize: 12.5, color: "#475569", fontWeight: "600", marginTop: 2 },

  btnRow: { flexDirection: "row", gap: 8, marginTop: 14 },
  btn: { flex: 1, height: 38, borderRadius: 999, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingHorizontal: 10 },
  btnPri: { backgroundColor: C.navy },
  btnSec: { backgroundColor: C.ice, borderWidth: 1, borderColor: C.border },
  btnTxt: { fontSize: 11.5, fontWeight: "700" },
  txtPri: { color: C.white, fontSize: 12, fontWeight: "700" },
  txtSec: { color: C.ink, fontSize: 12, fontWeight: "700" },
  txtMuted: { color: C.sub, fontSize: 11.5, fontWeight: "700" },

  statsRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  statBox: { flex: 1, backgroundColor: C.ice, borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingVertical: 8, alignItems: "center" },
  statNum: { fontSize: 14.5, fontWeight: "800", color: C.ink },
  statLbl: { fontSize: 10.5, color: C.sub, fontWeight: "600" },

  list: { padding: 14, gap: 12 },
  card: { backgroundColor: C.white, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: C.border, gap: 6 },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 9, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  headBadge: { width: 28, height: 28, borderRadius: 8, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 14, fontWeight: "800", color: C.ink },
  aboutTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  linkTxt: { fontSize: 11.5, fontWeight: "700", color: C.navy },
  aboutFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  count: { fontSize: 11, color: C.sub, fontWeight: "700" },
  input: { height: 38, borderRadius: 10, borderWidth: 1, borderColor: C.navy, paddingHorizontal: 10, fontSize: 13, color: C.ink, backgroundColor: C.ice },
  smallPri: { backgroundColor: C.navy, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  smallSec: { backgroundColor: C.soft, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },

  row: { flexDirection: "row", alignItems: "center", paddingVertical: 11, gap: 12 },
  line: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.border },
  rowIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" },
  lbl: { fontSize: 11, color: C.sub, fontWeight: "600" },
  val: { fontSize: 13.5, color: C.ink, fontWeight: "700", marginTop: 1 },
  blurVal: { color: C.sub, letterSpacing: 0.6 },

  centerBackdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.45)", justifyContent: "center", alignItems: "center", padding: 20 },
  shareCard: { width: "100%", maxWidth: 340, backgroundColor: C.white, borderRadius: 18, padding: 14, gap: 12 },
  shareBox: { backgroundColor: C.ice, borderRadius: 14, padding: 14, alignItems: "center", gap: 4, borderWidth: 1, borderColor: C.border },
  shareAvatar: { width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: C.navy },
  shareName: { fontSize: 15, fontWeight: "800", color: C.ink },
  shareHandle: { fontSize: 12, fontWeight: "700", color: C.navy },

  sheetBackdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.42)", justifyContent: "flex-end" },
  sheetCard: { backgroundColor: C.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 14, minHeight: "55%", maxHeight: "88%", gap: 10 },
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  sheetTitle: { fontSize: 14.5, fontWeight: "800", color: C.ink },
  reqRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  reqAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.soft },
  reqName: { flex: 1, fontSize: 13, fontWeight: "700", color: C.ink },
  acceptBtn: { backgroundColor: C.navy, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  declineBtn: { backgroundColor: "#FEE2E2", paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  declineTxt: { color: C.danger, fontSize: 11.5, fontWeight: "700" },
});