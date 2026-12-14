// src/components/ChatScreen.js
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Image,
  Modal,
  Dimensions,
  Platform,
  KeyboardAvoidingView,
  FlatList,
  Alert,
  Clipboard,
  Vibration,
  StatusBar,
  Linking,
  ActivityIndicator,
  AppState,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { requireOptionalNativeModule } from "expo-modules-core";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { db, auth } from "../services/firebase";
import { uploadToCloudinary } from "../services/cloudinary";
import { chatDb } from "../services/chatRtdb";
import { useMyPresence, useUserOnline } from "../services/onlinePresence";
import {
  ref as rtdbRef,
  push as rtdbPush,
  set as rtdbSet,
  update as rtdbUpdate,
  remove as rtdbRemove,
  onValue as rtdbOnValue,
  query as rtdbQuery,
  orderByChild as rtdbOrderByChild,
  limitToLast as rtdbLimitToLast,
} from "firebase/database";
import {
  collection,
  query,
  onSnapshot,
  getDocs,
  where,
} from "firebase/firestore";
import { useAuth } from "../context/AuthContext";

const { width, height } = Dimensions.get("window");

const C = {
  primary: "#0284c7",
  primaryDark: "#0369a1",
  primarySoft: "#e0f2fe",
  bg: "#eff6ff",
  surface: "#ffffff",
  surfaceTint: "#dbeafe",
  dark: "#0f172a",
  muted: "#64748b",
  border: "#bfdbfe",
  line: "#e2e8f0",
  danger: "#dc2626",
  warning: "#d97706",
  success: "#16a34a",
  online: "#22c55e",
  waBlack: "#0b141a",
  waBar: "rgba(17, 27, 33, 0.9)",
};

const EMPTY_MENU = { visible: false, position: { x: 20, y: 180 }, message: null };
const TOP_STRIP_LIMIT = 6;
const CHAT_ROOM_ID = "general";
const URL_REGEX = /(https?:\/\/[^\s]+|www\.[^\s]+)/i;
const RING_TONE_URI =
  "https://assets.mixkit.co/active_storage/sfx/1359/1359-preview.mp3";
const MEMBER_SOURCES = [
  { col: "admissions", role: "student" },
  { col: "students", role: "student" },
  { col: "users", role: "user" },
];

const getAudioApi = () => {
  try {
    const nativeExponentAV = requireOptionalNativeModule("ExponentAV");
    if (!nativeExponentAV) return null;
    const mod = require("expo-av");
    return mod?.Audio || null;
  } catch (_) {
    return null;
  }
};

const cleanName = (val) => {
  if (typeof val !== "string") return "";
  const t = val.trim();
  if (
    !t ||
    ["undefined", "null", "member", "student"].includes(t.toLowerCase()) ||
    t.includes("@")
  ) {
    return "";
  }
  return t;
};

const pickFullName = (raw = {}) => {
  if (!raw || typeof raw !== "object") return "";
  for (const c of [raw.fullName, raw.studentName, raw.name, raw.displayName]) {
    const cleaned = cleanName(c);
    if (cleaned) return cleaned;
  }
  return "";
};

const pickRealName = (...sources) => {
  for (const src of sources) {
    if (!src) continue;
    if (typeof src === "string") {
      const n = cleanName(src);
      if (n) return n;
      continue;
    }
    const n = pickFullName(src);
    if (n) return n;
  }
  return "Student";
};

const pickPhotoField = (raw = {}) => {
  if (!raw || typeof raw !== "object") return null;
  for (const f of [
    raw.photoUrl,
    raw.photoURL,
    raw.photo,
    raw.avatar,
    raw.image,
    raw.profilePic,
  ]) {
    if (typeof f === "string" && f.trim()) return f.trim();
  }
  return null;
};

const getSafeAvatar = (photo, name) => {
  if (typeof photo === "string" && photo.trim()) return photo.trim();
  const label = cleanName(name) || "Student";
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(
    label
  )}&background=0284c7&color=fff&size=128`;
};

const toDate = (ts) => {
  if (!ts) return null;
  if (ts?.toDate) return ts.toDate();
  if (ts instanceof Date) return ts;
  if (typeof ts === "number") return new Date(ts);
  return null;
};

const formatTime = (ts) => {
  const d = toDate(ts);
  return d
    ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "Just now";
};

const formatFullDate = (ts) => {
  const d = toDate(ts);
  return d
    ? d.toLocaleString([], {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Just now";
};

const formatDuration = (sec = 0) => {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
};

const normalizeUrl = (raw) => {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

const mapMemberDoc = (docSnap, fallbackRole) => {
  const d = docSnap.data() || {};
  const realName = pickRealName(d);
  return {
    id: docSnap.id,
    uid: d.uid || d.studentId || docSnap.id,
    name: realName,
    fullName: realName,
    email: d.email || d.studentEmail || "N/A",
    photoURL: pickPhotoField(d),
    role: d.role || fallbackRole,
    branch: d.branch || d.centerCode || "N/A",
    isOnline: Boolean(d.isOnline),
  };
};

const openDeviceSettings = () => {
  Linking.openSettings().catch(() => {
    Alert.alert("Settings", "Unable to open device settings automatically.");
  });
};

function AvatarWithOnline({ uri, size = 36, uid, isAdmin = false, fallbackOnline = false }) {
  const isOnline = useUserOnline(uid, fallbackOnline);
  const dotSize = Math.max(10, Math.round(size * 0.28));

  return (
    <View style={{ width: size, height: size }}>
      <Image
        source={{ uri }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: C.primarySoft,
          borderWidth: isAdmin ? 2 : 1.5,
          borderColor: isAdmin ? C.warning : C.border,
        }}
      />
      {isOnline && (
        <View
          style={[
            styles.onlineDot,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
            },
          ]}
        />
      )}
    </View>
  );
}

const ContextMenu = ({
  visible,
  message,
  resolvedSenderName,
  onClose,
  onCopy,
  onDelete,
  onEdit,
  isAdmin,
  isMe,
  position,
}) => {
  if (!visible || !message) return null;

  const copyValue = message.imageUrl || message.url || message.message || "";
  const canEdit = Boolean(isMe && message.type !== "call");
  const canDelete = Boolean(isMe || isAdmin);
  const displaySender = pickRealName(
    resolvedSenderName,
    message.senderFullName,
    message.senderName
  );

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <TouchableOpacity style={styles.menuBackdrop} activeOpacity={1} onPress={onClose}>
        <View
          onStartShouldSetResponder={() => true}
          style={[
            styles.menuCard,
            {
              top: Math.min(Math.max(position?.y || 140, 64), height - 245),
              left: Math.min(Math.max(position?.x || 20, 16), width - 215),
            },
          ]}
        >
          <TouchableOpacity style={styles.menuRow} onPress={() => onCopy(copyValue)}>
            <MaterialIcons name="content-copy" size={17} color={C.dark} />
            <Text style={styles.menuText}>
              {message.type === "image" ? "Copy Photo Link" : "Copy"}
            </Text>
          </TouchableOpacity>

          {canEdit && (
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => {
                onClose();
                onEdit(message);
              }}
            >
              <MaterialIcons name="edit" size={17} color={C.dark} />
              <Text style={styles.menuText}>
                {message.type === "image" ? "Edit Caption" : "Edit"}
              </Text>
            </TouchableOpacity>
          )}

          {canDelete && (
            <TouchableOpacity
              style={[styles.menuRow, styles.menuDividerTop]}
              onPress={() => {
                onClose();
                onDelete(message);
              }}
            >
              <MaterialIcons name="delete-outline" size={17} color={C.danger} />
              <Text style={[styles.menuText, { color: C.danger }]}>
                Delete{isAdmin && !isMe ? " (Admin)" : ""}
              </Text>
            </TouchableOpacity>
          )}

          <View style={[styles.menuMetaRow, styles.menuDividerTop]}>
            <MaterialIcons name="access-time" size={14} color={C.muted} />
            <Text style={styles.menuMetaText}>{formatFullDate(message.timestamp)}</Text>
          </View>
          <View style={styles.menuMetaRow}>
            <MaterialIcons name="person-outline" size={14} color={C.muted} />
            <Text style={styles.menuMetaText}>
              {displaySender}
              {message.edited ? " • edited" : ""}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const MessageItem = React.memo(
  ({
    item,
    isMe,
    resolvedName,
    resolvedPhoto,
    onPressMessage,
    onLongPress,
    onOpenImage,
    onPressSenderAvatar,
  }) => {
    const isOnline = useUserOnline(item.senderId || item.senderEmail);
    const senderDisplayName = pickRealName(
      resolvedName,
      item.senderFullName,
      item.senderName
    );
    const avatarUri = getSafeAvatar(
      resolvedPhoto || item.senderPhoto,
      senderDisplayName
    );
    const detectedLink =
      item.type === "link"
        ? item.url || item.message
        : item.message?.match(URL_REGEX)?.[0] || null;

    const openExternal = async (targetUrl) => {
      if (item.uploading) return;
      const clean = normalizeUrl(targetUrl);
      if (!clean) return;
      try {
        await Linking.openURL(clean);
      } catch (_) {
        Alert.alert("Link", clean);
      }
    };

    const renderAvatarButton = () => (
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => onPressSenderAvatar(item)}
        style={styles.avatarTapWrap}
      >
        <AvatarWithOnline
          uri={avatarUri}
          size={30}
          uid={item.senderId || item.senderEmail}
          isAdmin={item.senderRole === "admin"}
          fallbackOnline={isOnline}
        />
      </TouchableOpacity>
    );

    return (
      <View style={[styles.msgRow, isMe ? styles.rowEnd : styles.rowStart]}>
        {!isMe && renderAvatarButton()}

        <TouchableOpacity
          activeOpacity={0.88}
          delayLongPress={260}
          disabled={Boolean(item.uploading)}
          onPress={() => onPressMessage(item)}
          onLongPress={(e) => onLongPress(item, e)}
          style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}
        >
          {!isMe && (
            <View style={styles.senderRow}>
              <Text style={styles.senderName} numberOfLines={1}>
                {senderDisplayName}
              </Text>
              {isOnline && <Text style={styles.onlineInlineTxt}>Online</Text>}
              {item.senderRole === "admin" && (
                <View style={styles.roleChip}>
                  <Text style={styles.roleChipText}>Admin</Text>
                </View>
              )}
            </View>
          )}

          {item.type === "call" ? (
            <View style={styles.callMsgRow}>
              <MaterialIcons
                name={item.callType === "video" ? "videocam" : "call"}
                size={18}
                color={isMe ? C.surface : C.primaryDark}
              />
              <Text style={[styles.msgText, isMe ? styles.textMe : styles.textOther]}>
                {item.message ||
                  `${item.callType === "video" ? "Video" : "Audio"} call`}
              </Text>
            </View>
          ) : item.type === "image" && item.imageUrl ? (
            <View style={styles.mediaBox}>
              <TouchableOpacity
                activeOpacity={0.9}
                delayLongPress={260}
                disabled={Boolean(item.uploading)}
                onPress={() => onOpenImage(item)}
                onLongPress={(e) => onLongPress(item, e)}
                style={styles.imageFrame}
              >
                <Image
                  source={{ uri: item.imageUrl }}
                  style={styles.attachedImage}
                  resizeMode="cover"
                />
                {item.uploading && (
                  <View style={styles.picProgressOverlay}>
                    <ActivityIndicator size="small" color={C.surface} />
                    <Text style={styles.picProgressText}>Uploading...</Text>
                  </View>
                )}
              </TouchableOpacity>
              {item.message && item.message !== "Photo" && (
                <Text
                  style={[
                    styles.msgText,
                    styles.captionText,
                    isMe ? styles.textMe : styles.textOther,
                  ]}
                >
                  {item.message}
                </Text>
              )}
            </View>
          ) : detectedLink ? (
            <View>
              <TouchableOpacity
                style={styles.linkRow}
                onPress={() => openExternal(detectedLink)}
                activeOpacity={0.8}
              >
                <MaterialIcons
                  name="link"
                  size={16}
                  color={isMe ? C.primarySoft : C.primary}
                />
                <Text
                  style={[styles.linkText, isMe ? styles.linkTextMe : styles.linkTextOther]}
                  numberOfLines={2}
                >
                  {detectedLink}
                </Text>
              </TouchableOpacity>
              {item.message && item.message !== detectedLink && (
                <Text style={[styles.msgText, isMe ? styles.textMe : styles.textOther]}>
                  {item.message}
                </Text>
              )}
            </View>
          ) : (
            <Text style={[styles.msgText, isMe ? styles.textMe : styles.textOther]}>
              {item.message}
            </Text>
          )}

          <View style={styles.metaFooter}>
            {item.uploading && (
              <Text style={[styles.editedLabel, isMe && styles.textMeSoft]}>
                sending •{" "}
              </Text>
            )}
            {!item.uploading && item.edited && (
              <Text style={[styles.editedLabel, isMe && styles.textMeSoft]}>
                edited •{" "}
              </Text>
            )}
            <Text style={[styles.timeText, isMe ? styles.timeMe : styles.timeOther]}>
              {formatTime(item.timestamp)}
            </Text>
          </View>
        </TouchableOpacity>

        {isMe && renderAvatarButton()}
      </View>
    );
  }
);

const TopStripMember = React.memo(({ member, onPress }) => {
  const pId = member.uid || member.email;
  const isOnline = useUserOnline(pId, Boolean(member.isOnline));
  return (
    <TouchableOpacity
      style={styles.topStripItem}
      onPress={() => onPress(member)}
      activeOpacity={0.78}
    >
      <AvatarWithOnline
        uri={getSafeAvatar(member.photoURL, member.name)}
        size={44}
        uid={pId}
        isAdmin={member.role === "admin"}
        fallbackOnline={Boolean(member.isOnline)}
      />
      <Text style={styles.topStripName} numberOfLines={1}>
        {member.name}
      </Text>
      {isOnline && <Text style={styles.topOnlineTag}>Online</Text>}
    </TouchableOpacity>
  );
});

const WhatsAppMembersSheet = ({
  visible,
  members,
  searchQuery,
  onChangeSearch,
  onClose,
  onSelectMember,
}) => {
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.branch && m.branch.toLowerCase().includes(q)) ||
        (m.role && m.role.toLowerCase().includes(q))
    );
  }, [members, searchQuery]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <SafeAreaView style={styles.waSheetContainer} edges={["top", "left", "right"]}>
        <View style={styles.waTopBar}>
          <TouchableOpacity style={styles.waIconBtn} onPress={onClose} activeOpacity={0.75}>
            <MaterialIcons name="arrow-back" size={20} color={C.surface} />
          </TouchableOpacity>
          <View style={styles.flexOne}>
            <Text style={styles.waTitle}>Community Members</Text>
            <Text style={styles.waSub}>{members.length} total members</Text>
          </View>
        </View>

        <View style={styles.waSearchBox}>
          <MaterialIcons name="search" size={18} color={C.primaryDark} />
          <TextInput
            style={styles.waSearchInput}
            placeholder="Search student or member..."
            placeholderTextColor={C.muted}
            value={searchQuery}
            onChangeText={onChangeSearch}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => onChangeSearch("")}>
              <MaterialIcons name="close" size={17} color={C.muted} />
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          data={filtered}
          keyExtractor={(item, idx) => `${item.uid}-${item.id}-${idx}`}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.waListContent}
          renderItem={({ item }) => {
            const pId = item.uid || item.email;
            return (
              <TouchableOpacity
                style={styles.waContactRow}
                activeOpacity={0.75}
                onPress={() => {
                  onClose();
                  onSelectMember(item);
                }}
              >
                <AvatarWithOnline
                  uri={getSafeAvatar(item.photoURL, item.name)}
                  size={46}
                  uid={pId}
                  isAdmin={item.role === "admin"}
                  fallbackOnline={Boolean(item.isOnline)}
                />
                <View style={styles.flexOne}>
                  <View style={styles.waContactTopLine}>
                    <Text style={styles.waContactName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.waContactTag}>
                      {(item.role || "student").toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.waContactSub} numberOfLines={1}>
                    {item.branch !== "N/A" ? `Branch: ${item.branch}` : item.email}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptySub}>No matching member found.</Text>
            </View>
          }
        />
      </SafeAreaView>
    </Modal>
  );
};

export default function ChatScreen({ navigation }) {
  const { user, fullName, displayName, photoURL, userProfile, isAdmin } =
    useAuth() || {};
  const currentUser = user || auth?.currentUser;
  const uid = currentUser?.uid;
  const myEmail = (currentUser?.email || "").trim().toLowerCase();

  useMyPresence(uid || myEmail);

  const flatListRef = useRef(null);
  const inputRef = useRef(null);
  const callTimerRef = useRef(null);
  const ringSoundRef = useRef(null);

  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  const [messages, setMessages] = useState([]);
  const [clearedAtMs, setClearedAtMs] = useState(0);
  const [newMessage, setNewMessage] = useState("");
  const [uploadingPic, setUploadingPic] = useState(false);
  const [memberBuckets, setMemberBuckets] = useState({
    admissions: [],
    students: [],
    users: [],
  });
  const [editingId, setEditingId] = useState(null);
  const [showMembersSheet, setShowMembersSheet] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [previewPic, setPreviewPic] = useState(null);
  const [currentPhoto, setCurrentPhoto] = useState(
    photoURL || currentUser?.photoURL || null
  );
  const [dbFullName, setDbFullName] = useState("");
  const [contextMenu, setContextMenu] = useState(EMPTY_MENU);

  const [activeCall, setActiveCall] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [facing, setFacing] = useState("front");
  const [micGranted, setMicGranted] = useState(false);

  const activeName = pickRealName(
    userProfile,
    { fullName, displayName },
    dbFullName,
    currentUser
  );

  const activeAvatar = getSafeAvatar(
    currentPhoto || photoURL || currentUser?.photoURL,
    activeName
  );

  const memberLookup = useMemo(() => {
    const byUid = new Map();
    const byEmail = new Map();
    const byId = new Map();

    [
      ...memberBuckets.admissions,
      ...memberBuckets.students,
      ...memberBuckets.users,
    ].forEach((m) => {
      if (m.id) {
        const prev = byId.get(m.id);
        const bestName = cleanName(prev?.name) || cleanName(m.name) || "Student";
        byId.set(m.id, {
          ...prev,
          ...m,
          name: bestName,
          fullName: bestName,
          photoURL: m.photoURL || prev?.photoURL || null,
          branch: m.branch !== "N/A" ? m.branch : prev?.branch || "N/A",
        });
      }
      if (m.uid) {
        const prev = byUid.get(m.uid);
        const bestName = cleanName(prev?.name) || cleanName(m.name) || "Student";
        byUid.set(m.uid, {
          ...prev,
          ...m,
          name: bestName,
          fullName: bestName,
          photoURL: m.photoURL || prev?.photoURL || null,
          branch: m.branch !== "N/A" ? m.branch : prev?.branch || "N/A",
        });
      }
      if (m.email && m.email !== "N/A") {
        const em = m.email.trim().toLowerCase();
        const prev = byEmail.get(em);
        const bestName = cleanName(prev?.name) || cleanName(m.name) || "Student";
        byEmail.set(em, {
          ...prev,
          ...m,
          name: bestName,
          fullName: bestName,
          photoURL: m.photoURL || prev?.photoURL || null,
          branch: m.branch !== "N/A" ? m.branch : prev?.branch || "N/A",
        });
      }
    });

    if (uid && cleanName(activeName)) {
      const prev = byUid.get(uid) || {};
      byUid.set(uid, {
        ...prev,
        uid,
        name: activeName,
        fullName: activeName,
        photoURL: activeAvatar,
      });
    }
    if (myEmail && cleanName(activeName)) {
      const prev = byEmail.get(myEmail) || {};
      byEmail.set(myEmail, {
        ...prev,
        uid: uid || prev.uid,
        email: myEmail,
        name: activeName,
        fullName: activeName,
        photoURL: activeAvatar,
      });
    }

    return { byUid, byEmail, byId };
  }, [memberBuckets, uid, myEmail, activeName, activeAvatar]);

  const resolveSenderInfo = useCallback(
    (msgOrObj) => {
      if (!msgOrObj) return { name: "Student", photo: null, member: null };
      const mUid = msgOrObj.senderId || msgOrObj.uid || "";
      const mId = msgOrObj.id || msgOrObj.studentId || "";
      const mEmail = (msgOrObj.senderEmail || msgOrObj.email || "")
        .trim()
        .toLowerCase();
      const matched =
        (mUid && memberLookup.byUid.get(mUid)) ||
        (mId && memberLookup.byId.get(mId)) ||
        (mEmail && mEmail !== "n/a" && memberLookup.byEmail.get(mEmail)) ||
        null;

      const resolvedName = pickRealName(
        matched,
        msgOrObj.senderFullName,
        msgOrObj.fullName,
        msgOrObj.senderName,
        msgOrObj.name
      );
      const resolvedPhoto =
        pickPhotoField(msgOrObj) ||
        msgOrObj.senderPhoto ||
        matched?.photoURL ||
        null;

      return { name: resolvedName, photo: resolvedPhoto, member: matched };
    },
    [memberLookup]
  );

  const closeMenu = useCallback(() => setContextMenu(EMPTY_MENU), []);

  const openPublicProfile = useCallback(
    (memberObj) => {
      if (!memberObj) return;
      const info = resolveSenderInfo(memberObj);
      const memberFullName = info.name;
      const memberPhoto = info.photo;
      const matched = info.member;
      const params = {
        email:
          memberObj.email && memberObj.email !== "N/A"
            ? memberObj.email
            : matched?.email && matched.email !== "N/A"
            ? matched.email
            : undefined,
        uid: memberObj.uid || matched?.uid,
        studentId: memberObj.id || matched?.id,
        member: {
          ...matched,
          ...memberObj,
          name: memberFullName,
          fullName: memberFullName,
          photoURL: memberPhoto,
        },
      };
      try {
        navigation?.navigate("Profile", params);
      } catch (_) {
        navigation?.navigate("StudentProfile", params);
      }
    },
    [navigation, resolveSenderInfo]
  );

  const handleOpenOwnProfile = useCallback(() => {
    if (!uid && !myEmail) return;
    openPublicProfile({
      id: uid || myEmail,
      uid: uid || "",
      name: activeName,
      fullName: activeName,
      email: currentUser?.email || "N/A",
      photoURL: activeAvatar,
      role: isAdmin ? "admin" : userProfile?.role || "member",
      branch: userProfile?.branch || "N/A",
    });
  }, [
    uid,
    myEmail,
    currentUser?.email,
    activeName,
    activeAvatar,
    isAdmin,
    userProfile,
    openPublicProfile,
  ]);

  const handleOpenMessageSenderProfile = useCallback(
    (msg) => {
      if (!msg) return;
      if (msg.senderId === uid) {
        handleOpenOwnProfile();
        return;
      }
      const info = resolveSenderInfo(msg);
      const matched = info.member;
      openPublicProfile({
        id: matched?.id || msg.senderId,
        uid: msg.senderId,
        name: info.name,
        fullName: info.name,
        email: matched?.email || msg.senderEmail || "N/A",
        photoURL: info.photo,
        role: matched?.role || msg.senderRole || "member",
        branch: matched?.branch || "N/A",
      });
    },
    [uid, resolveSenderInfo, handleOpenOwnProfile, openPublicProfile]
  );

  const scrollToBottom = useCallback((animated = true) => {
    requestAnimationFrame(() => {
      flatListRef.current?.scrollToEnd?.({ animated });
    });
  }, []);

  const stopIncomingRing = useCallback(async () => {
    Vibration.cancel();
    if (ringSoundRef.current) {
      try {
        await ringSoundRef.current.stopAsync();
      } catch (_) {}
      try {
        await ringSoundRef.current.unloadAsync();
      } catch (_) {}
      ringSoundRef.current = null;
    }
  }, []);

  const startIncomingRing = useCallback(async () => {
    await stopIncomingRing();
    Vibration.vibrate([0, 600, 400], true);

    const AudioApi = getAudioApi();
    if (AudioApi?.Sound?.createAsync) {
      try {
        if (AudioApi.setAudioModeAsync) {
          await AudioApi.setAudioModeAsync({
            playsInSilentModeIOS: true,
            shouldDuckAndroid: true,
            playThroughEarpieceAndroid: false,
          });
        }
        const { sound } = await AudioApi.Sound.createAsync(
          { uri: RING_TONE_URI },
          { shouldPlay: true, isLooping: true, volume: 1.0 }
        );
        ringSoundRef.current = sound;
      } catch (_) {}
    }
  }, [stopIncomingRing]);

  useEffect(() => {
    if (incomingCall?.status === "ringing" && incomingCall.callerId !== uid) {
      startIncomingRing();
    } else {
      stopIncomingRing();
    }
    return () => {
      stopIncomingRing();
    };
  }, [incomingCall, uid, startIncomingRing, stopIncomingRing]);

  const syncAndEnsureCallPermissions = useCallback(
    async (needsVideo = false, allowPrompt = true) => {
      const AudioApi = getAudioApi();
      let hasMic = true;
      let hasCam = Boolean(cameraPermission?.granted);

      if (AudioApi?.getPermissionsAsync) {
        hasMic = false;
        try {
          const curAudio = await AudioApi.getPermissionsAsync();
          hasMic = Boolean(curAudio?.granted);
          if (!hasMic && allowPrompt && AudioApi.requestPermissionsAsync) {
            const reqAudio = await AudioApi.requestPermissionsAsync();
            hasMic = Boolean(reqAudio?.granted);
          }
        } catch (_) {}
      }

      if (needsVideo && !hasCam && allowPrompt && requestCameraPermission) {
        try {
          const reqCam = await requestCameraPermission();
          hasCam = Boolean(reqCam?.granted);
        } catch (_) {}
      }

      setMicGranted(hasMic);

      if (hasMic && AudioApi?.setAudioModeAsync) {
        try {
          await AudioApi.setAudioModeAsync({
            allowsRecordingIOS: true,
            playsInSilentModeIOS: true,
            shouldDuckAndroid: true,
            playThroughEarpieceAndroid: !isSpeakerOn,
          });
        } catch (_) {}
      }

      if (!allowPrompt) {
        return needsVideo ? hasMic && hasCam : hasMic;
      }

      if (AudioApi?.getPermissionsAsync && !hasMic) {
        Alert.alert(
          "Microphone Permission Required",
          "Allow microphone permission so voice and video calls can transmit sound.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Open Settings", onPress: openDeviceSettings },
          ]
        );
        return false;
      }

      if (needsVideo && !hasCam) {
        Alert.alert(
          "Camera Permission Required",
          "Allow camera permission to show your face camera during a video call.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Open Settings", onPress: openDeviceSettings },
          ]
        );
        return false;
      }

      return true;
    },
    [cameraPermission?.granted, requestCameraPermission, isSpeakerOn]
  );

  useEffect(() => {
    syncAndEnsureCallPermissions(false, false);
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        syncAndEnsureCallPermissions(false, false);
      }
    });
    return () => sub?.remove?.();
  }, [syncAndEnsureCallPermissions]);

  useEffect(() => {
    let active = true;
    const loadProfileDetails = async () => {
      if (!myEmail && !uid) return;
      try {
        for (const src of MEMBER_SOURCES) {
          let snap = null;
          if (myEmail) {
            snap = await getDocs(
              query(collection(db, src.col), where("email", "==", myEmail))
            );
          }
          if ((!snap || snap.empty) && uid) {
            snap = await getDocs(
              query(collection(db, src.col), where("uid", "==", uid))
            );
          }
          if (!active || !snap || snap.empty) continue;
          const data = snap.docs[0].data() || {};
          const foundPhoto = pickPhotoField(data);
          const foundName = cleanName(pickFullName(data));
          if (foundPhoto) setCurrentPhoto(foundPhoto);
          if (foundName) setDbFullName(foundName);
          if (foundPhoto || foundName) return;
        }
      } catch (_) {}
    };
    loadProfileDetails();
    return () => {
      active = false;
    };
  }, [myEmail, uid]);

  useEffect(() => {
    if (!chatDb) return;

    const msgsQuery = rtdbQuery(
      rtdbRef(chatDb, `chats/${CHAT_ROOM_ID}/messages`),
      rtdbOrderByChild("timestamp"),
      rtdbLimitToLast(80)
    );

    const unsubMsgs = rtdbOnValue(
      msgsQuery,
      (snap) => {
        const raw = snap.val() || {};
        const list = Object.entries(raw)
          .map(([id, val]) => ({ id, ...val }))
          .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
        setMessages(list);
      },
      () => {}
    );

    const unsubCalls = rtdbOnValue(
      rtdbRef(chatDb, `calls/${CHAT_ROOM_ID}`),
      (snap) => {
        const callData = snap.val();
        if (!callData || callData.status === "ended") {
          setIncomingCall(null);
          setActiveCall(null);
          return;
        }
        if (callData.callerId === uid) {
          setActiveCall(callData);
          setIncomingCall(null);
        } else if (callData.status === "ringing") {
          setIncomingCall(callData);
        } else if (callData.status === "connected") {
          const acceptedIds = callData.acceptedIds || {};
          if (callData.calleeId === uid || acceptedIds[uid]) {
            setActiveCall(callData);
            setIncomingCall(null);
          }
        }
      },
      () => {}
    );

    const unsubs = MEMBER_SOURCES.map((src) =>
      onSnapshot(
        collection(db, src.col),
        (snap) => {
          const mapped = snap.docs.map((d) => mapMemberDoc(d, src.role));
          setMemberBuckets((prev) => ({ ...prev, [src.col]: mapped }));
        },
        () => {}
      )
    );

    return () => {
      if (typeof unsubMsgs === "function") unsubMsgs();
      if (typeof unsubCalls === "function") unsubCalls();
      unsubs.forEach((fn) => {
        if (typeof fn === "function") fn();
      });
    };
  }, [uid]);

  useEffect(() => {
    if (activeCall?.status === "connected") {
      setCallSeconds(0);
      callTimerRef.current = setInterval(() => {
        setCallSeconds((s) => s + 1);
      }, 1000);
    } else {
      if (callTimerRef.current) clearInterval(callTimerRef.current);
      setCallSeconds(0);
    }
    return () => {
      if (callTimerRef.current) clearInterval(callTimerRef.current);
    };
  }, [activeCall?.status]);

  useEffect(() => {
    const AudioApi = getAudioApi();
    if (!activeCall || !micGranted || !AudioApi?.setAudioModeAsync) return;
    AudioApi.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: !isSpeakerOn,
    }).catch(() => {});
  }, [activeCall, isSpeakerOn, micGranted]);

  const syncCameraStateToRtdb = useCallback(
    async (nextFacing, nextCameraOff) => {
      if (!uid || !activeCall) return;
      const isCaller = activeCall.callerId === uid;
      const patch = isCaller
        ? { callerFacing: nextFacing, callerCameraOff: nextCameraOff }
        : { calleeFacing: nextFacing, calleeCameraOff: nextCameraOff };
      try {
        await rtdbUpdate(rtdbRef(chatDb, `calls/${CHAT_ROOM_ID}`), patch);
      } catch (_) {}
    },
    [uid, activeCall]
  );

  const handleSwitchCamera = useCallback(async () => {
    const nextFacing = facing === "front" ? "back" : "front";
    setFacing(nextFacing);
    await syncCameraStateToRtdb(nextFacing, isCameraOff);
  }, [facing, isCameraOff, syncCameraStateToRtdb]);

  const handleToggleCameraOff = useCallback(async () => {
    if (isCameraOff && !cameraPermission?.granted) {
      const ok = await syncAndEnsureCallPermissions(true, true);
      if (!ok) return;
    }
    const nextOff = !isCameraOff;
    setIsCameraOff(nextOff);
    await syncCameraStateToRtdb(facing, nextOff);
  }, [
    isCameraOff,
    cameraPermission?.granted,
    syncAndEnsureCallPermissions,
    facing,
    syncCameraStateToRtdb,
  ]);

  const visibleMessages = useMemo(() => {
    if (!clearedAtMs) return messages;
    return messages.filter((m) => {
      const tsMs = toDate(m.timestamp)?.getTime();
      return tsMs ? tsMs > clearedAtMs : false;
    });
  }, [messages, clearedAtMs]);

  const communityMembers = useMemo(() => {
    const map = new Map();
    [
      ...memberBuckets.admissions,
      ...memberBuckets.students,
      ...memberBuckets.users,
    ].forEach((m) => {
      const key = m.email && m.email !== "N/A" ? m.email.toLowerCase() : m.uid;
      if (!map.has(key)) {
        map.set(key, m);
      } else {
        const prev = map.get(key);
        const bestName = cleanName(prev.name) || cleanName(m.name) || "Student";
        map.set(key, {
          ...prev,
          name: bestName,
          fullName: bestName,
          photoURL: prev.photoURL || m.photoURL,
          branch: prev.branch !== "N/A" ? prev.branch : m.branch,
          role: prev.role === "admin" || m.role === "admin" ? "admin" : prev.role,
          isOnline: Boolean(prev.isOnline || m.isOnline),
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [memberBuckets]);

  const topSixMembers = useMemo(
    () => communityMembers.slice(0, TOP_STRIP_LIMIT),
    [communityMembers]
  );

  const createChatPayload = useCallback(
    (extra) => ({
      senderId: uid,
      senderName: activeName,
      senderFullName: activeName,
      senderEmail: currentUser?.email || "",
      senderPhoto: activeAvatar,
      senderRole: isAdmin ? "admin" : "member",
      timestamp: Date.now(),
      edited: false,
      ...extra,
    }),
    [uid, activeName, currentUser?.email, activeAvatar, isAdmin]
  );

  const appendCallLogToRtdb = useCallback(
    async (callType, summaryText) => {
      if (!uid) return;
      try {
        const newRef = rtdbPush(rtdbRef(chatDb, `chats/${CHAT_ROOM_ID}/messages`));
        await rtdbSet(
          newRef,
          createChatPayload({
            type: "call",
            callType,
            message: summaryText,
          })
        );
      } catch (_) {}
    },
    [uid, createChatPayload]
  );

  const startCall = useCallback(
    async (callType = "audio", targetMember = null) => {
      if (!uid) return;
      const isVideo = callType === "video";
      const ok = await syncAndEnsureCallPermissions(isVideo, true);
      if (!ok) return;

      const roomName = `${CHAT_ROOM_ID}_${Date.now()}`;
      const payload = {
        callId: roomName,
        channelName: roomName,
        callType: isVideo ? "video" : "audio",
        status: "ringing",
        callerId: uid,
        callerName: activeName,
        callerPhoto: activeAvatar,
        callerFacing: "front",
        callerCameraOff: false,
        targetId: targetMember?.uid || null,
        targetName: targetMember?.name || "Community",
        targetPhoto: targetMember?.photoURL || null,
        acceptedIds: { [uid]: true },
        startedAt: Date.now(),
      };
      setIsMuted(false);
      setIsSpeakerOn(true);
      setIsCameraOff(false);
      setFacing("front");
      try {
        await rtdbSet(rtdbRef(chatDb, `calls/${CHAT_ROOM_ID}`), payload);
        setActiveCall({ ...payload, status: "connected" });
      } catch (_) {
        Alert.alert("Call Error", "Could not start the call. Please try again.");
      }
    },
    [uid, activeName, activeAvatar, syncAndEnsureCallPermissions]
  );

  const acceptIncomingCall = useCallback(async () => {
    if (!incomingCall || !uid) return;
    await stopIncomingRing();
    const isVideo = incomingCall.callType === "video";
    const ok = await syncAndEnsureCallPermissions(isVideo, true);
    if (!ok) return;

    const connectedPayload = {
      ...incomingCall,
      calleeId: uid,
      calleeName: activeName,
      calleePhoto: activeAvatar,
      calleeFacing: "front",
      calleeCameraOff: false,
      status: "connected",
      acceptedIds: {
        ...(incomingCall.acceptedIds || {}),
        [uid]: true,
      },
      connectedAt: Date.now(),
    };
    setIsMuted(false);
    setIsSpeakerOn(true);
    setIsCameraOff(false);
    setFacing("front");
    try {
      await rtdbUpdate(rtdbRef(chatDb, `calls/${CHAT_ROOM_ID}`), connectedPayload);
      setIncomingCall(null);
      setActiveCall(connectedPayload);
    } catch (_) {
      Alert.alert("Call Error", "Could not connect the call.");
    }
  }, [
    incomingCall,
    uid,
    activeName,
    activeAvatar,
    syncAndEnsureCallPermissions,
    stopIncomingRing,
  ]);

  const endCall = useCallback(async () => {
    await stopIncomingRing();
    const current = activeCall || incomingCall;
    const labelType = current?.callType === "video" ? "Video" : "Audio";
    const durText =
      current?.status === "connected" && callSeconds > 0
        ? `${labelType} call • ${formatDuration(callSeconds)}`
        : `${labelType} call ended`;

    setIncomingCall(null);
    setActiveCall(null);
    setIsMuted(false);
    setIsCameraOff(false);

    try {
      await rtdbUpdate(rtdbRef(chatDb, `calls/${CHAT_ROOM_ID}`), {
        status: "ended",
        endedAt: Date.now(),
      });
      if (current && current.callerId === uid) {
        await appendCallLogToRtdb(current.callType || "audio", durText);
      }
    } catch (_) {}
  }, [activeCall, incomingCall, callSeconds, appendCallLogToRtdb, stopIncomingRing, uid]);

  const handleSendMessage = async () => {
    const text = newMessage.trim();
    if (!text || !uid) return;

    const targetEditId = editingId;
    setNewMessage("");
    setEditingId(null);
    scrollToBottom(true);

    const match = text.match(URL_REGEX);
    const cleanUrl = match ? normalizeUrl(match[0]) : null;

    try {
      if (targetEditId) {
        await rtdbUpdate(
          rtdbRef(chatDb, `chats/${CHAT_ROOM_ID}/messages/${targetEditId}`),
          {
            type: cleanUrl ? "link" : "text",
            url: cleanUrl,
            message: text,
            edited: true,
            updatedAt: Date.now(),
          }
        );
      } else {
        const newRef = rtdbPush(
          rtdbRef(chatDb, `chats/${CHAT_ROOM_ID}/messages`)
        );
        await rtdbSet(
          newRef,
          createChatPayload({
            type: cleanUrl ? "link" : "text",
            url: cleanUrl,
            message: text,
          })
        );
      }
    } catch (_) {
      Alert.alert("Error", "Could not send message. Please try again.");
    }
  };

  const handleAttachPic = async () => {
    if (!uid || uploadingPic) return;
    try {
      const cur = await ImagePicker.getMediaLibraryPermissionsAsync();
      let granted = Boolean(cur?.granted);
      if (!granted) {
        const req = await ImagePicker.requestMediaLibraryPermissionsAsync();
        granted = Boolean(req?.granted);
      }
      if (!granted) {
        Alert.alert(
          "Photo Library Permission Required",
          "Allow photo library access in Settings to select and send images.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Open Settings", onPress: openDeviceSettings },
          ]
        );
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.72,
      });
      const asset = res?.assets?.[0];
      if (res?.canceled || !asset?.uri) return;

      const caption = newMessage.trim() || "Photo";
      setNewMessage("");
      setUploadingPic(true);

      const uploaded = await uploadToCloudinary(
        asset.uri,
        asset.mimeType || "image/jpeg"
      );

      if (!uploaded?.success || !uploaded?.url) {
        throw new Error(uploaded?.error || "Cloudinary upload failed");
      }

      const newRef = rtdbPush(rtdbRef(chatDb, `chats/${CHAT_ROOM_ID}/messages`));
      await rtdbSet(
        newRef,
        createChatPayload({
          type: "image",
          imageUrl: uploaded.url,
          url: uploaded.url,
          message: caption,
        })
      );
      scrollToBottom(true);
    } catch (err) {
      Alert.alert("Upload Failed", err?.message || "Could not upload photo.");
    } finally {
      setUploadingPic(false);
    }
  };

  const handleClearMyScreen = () => {
    setShowHeaderMenu(false);
    Alert.alert(
      "Clear Chat Screen",
      "Clear messages and media on your screen only? Database chats will stay intact.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear Screen",
          onPress: () => setClearedAtMs(Date.now()),
        },
      ]
    );
  };

  const handleDeleteAllChatsAdmin = () => {
    setShowHeaderMenu(false);
    if (!isAdmin) return;
    Alert.alert(
      "Delete All Chats",
      "Permanently delete all chat messages, links, and media records from the database?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete All",
          style: "destructive",
          onPress: async () => {
            try {
              await rtdbRemove(rtdbRef(chatDb, `chats/${CHAT_ROOM_ID}/messages`));
              setMessages([]);
            } catch (_) {
              Alert.alert("Error", "Could not delete chats.");
            }
          },
        },
      ]
    );
  };

  const handleCopyValue = useCallback(
    (val) => {
      if (val) {
        Clipboard.setString(String(val));
        Alert.alert("Copied", "Copied to clipboard.");
      }
      closeMenu();
    },
    [closeMenu]
  );

  const handleStartEditMessage = useCallback((msg) => {
    setEditingId(msg.id);
    setNewMessage(msg.message && msg.message !== "Photo" ? msg.message : "");
    requestAnimationFrame(() => inputRef.current?.focus?.());
  }, []);

  const handleDeleteSingleMessage = useCallback(async (msg) => {
    if (!msg?.id) return;
    try {
      await rtdbRemove(
        rtdbRef(chatDb, `chats/${CHAT_ROOM_ID}/messages/${msg.id}`)
      );
    } catch (_) {
      Alert.alert("Error", "Could not delete message.");
    }
  }, []);

  const handlePressMessage = useCallback(
    (msg) => {
      if (contextMenu.visible) {
        closeMenu();
        return;
      }
      if (msg.type === "image" && msg.imageUrl) {
        setPreviewPic(msg);
      }
    },
    [contextMenu.visible, closeMenu]
  );

  const handleLongPressMessage = useCallback((msg, event) => {
    Vibration.vibrate(25);
    const { pageX, pageY } = event?.nativeEvent || {};
    setContextMenu({
      visible: true,
      position: { x: pageX || width / 2 - 100, y: pageY || 200 },
      message: msg,
    });
  }, []);

  const renderMessageItem = useCallback(
    ({ item }) => {
      const isMe = item.senderId === uid;
      const info = resolveSenderInfo(item);
      return (
        <MessageItem
          item={item}
          isMe={isMe}
          resolvedName={info.name}
          resolvedPhoto={info.photo}
          onPressMessage={handlePressMessage}
          onLongPress={handleLongPressMessage}
          onOpenImage={(m) => setPreviewPic(m)}
          onPressSenderAvatar={handleOpenMessageSenderProfile}
        />
      );
    },
    [
      uid,
      resolveSenderInfo,
      handlePressMessage,
      handleLongPressMessage,
      handleOpenMessageSenderProfile,
    ]
  );

  const menuSenderInfo = useMemo(
    () => resolveSenderInfo(contextMenu.message),
    [contextMenu.message, resolveSenderInfo]
  );

  const previewSenderInfo = useMemo(
    () => resolveSenderInfo(previewPic),
    [previewPic, resolveSenderInfo]
  );

  const callPeerInfo = useMemo(() => {
    const c = activeCall || incomingCall;
    if (!c) {
      return {
        name: "Member",
        avatar: getSafeAvatar(null, "Member"),
        cameraLabel: "Camera active",
      };
    }
    const isCallerMe = c.callerId === uid;
    const name = isCallerMe ? c.targetName || "Community" : c.callerName || "Member";
    const rawPhoto = isCallerMe ? c.targetPhoto : c.callerPhoto;
    const peerOff = isCallerMe ? c.calleeCameraOff : c.callerCameraOff;
    const peerFacing = isCallerMe ? c.calleeFacing : c.callerFacing;

    return {
      name,
      avatar: getSafeAvatar(rawPhoto, name),
      cameraLabel: peerOff
        ? "Camera off"
        : peerFacing === "back"
        ? "Back camera on"
        : "Front camera on",
    };
  }, [activeCall, incomingCall, uid]);

  const isVideoCallMode = activeCall?.callType === "video";
  const isVideoActive =
    isVideoCallMode && !isCameraOff && Boolean(cameraPermission?.granted);

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right", "bottom"]}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 12}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerProfileTouch}
            onPress={handleOpenOwnProfile}
            activeOpacity={0.8}
          >
            <AvatarWithOnline
              uri={activeAvatar}
              size={40}
              uid={uid || myEmail}
              isAdmin={Boolean(isAdmin)}
              fallbackOnline={Boolean(uid || myEmail)}
            />
            <View style={styles.headerTitleCol}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {activeName}
              </Text>
              <Text style={styles.headerSub} numberOfLines={1}>
                {communityMembers.length} community members
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerIconBtn}
              onPress={() => startCall("audio")}
              activeOpacity={0.75}
            >
              <MaterialIcons name="call" size={21} color={C.primaryDark} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.headerIconBtn}
              onPress={() => startCall("video")}
              activeOpacity={0.75}
            >
              <MaterialIcons name="videocam" size={22} color={C.primaryDark} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.headerIconBtn}
              onPress={() => setShowMembersSheet(true)}
              activeOpacity={0.75}
            >
              <MaterialIcons name="groups" size={22} color={C.primaryDark} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.headerIconBtn}
              onPress={() => setShowHeaderMenu((prev) => !prev)}
              activeOpacity={0.75}
            >
              <MaterialIcons name="more-vert" size={22} color={C.dark} />
            </TouchableOpacity>
          </View>
        </View>

        {showHeaderMenu && (
          <View style={styles.dropdownMenu}>
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setShowHeaderMenu(false);
                startCall("audio");
              }}
            >
              <MaterialIcons name="call" size={18} color={C.primaryDark} />
              <Text style={styles.dropdownText}>Start Audio Call</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setShowHeaderMenu(false);
                startCall("video");
              }}
            >
              <MaterialIcons name="videocam" size={18} color={C.primaryDark} />
              <Text style={styles.dropdownText}>Start Video Call</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setShowHeaderMenu(false);
                setShowMembersSheet(true);
              }}
            >
              <MaterialIcons name="people-outline" size={18} color={C.dark} />
              <Text style={styles.dropdownText}>
                All Members ({communityMembers.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.dropdownItem} onPress={handleClearMyScreen}>
              <MaterialIcons name="cleaning-services" size={18} color={C.dark} />
              <Text style={styles.dropdownText}>Clear My Screen</Text>
            </TouchableOpacity>

            {isAdmin && (
              <TouchableOpacity
                style={[styles.dropdownItem, styles.menuDividerTop]}
                onPress={handleDeleteAllChatsAdmin}
              >
                <MaterialIcons name="delete-forever" size={18} color={C.danger} />
                <Text style={[styles.dropdownText, { color: C.danger }]}>
                  Delete All Chats (Admin)
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {topSixMembers.length > 0 && (
          <View style={styles.topStrip}>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={topSixMembers}
              keyExtractor={(item, idx) => `${item.uid}-${item.id}-${idx}`}
              contentContainerStyle={styles.topStripContent}
              renderItem={({ item }) => (
                <TopStripMember member={item} onPress={openPublicProfile} />
              )}
            />
          </View>
        )}

        <FlatList
          ref={flatListRef}
          data={visibleMessages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessageItem}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollToBottom(true)}
          onScrollBeginDrag={() => {
            if (showHeaderMenu) setShowHeaderMenu(false);
          }}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialIcons name="forum" size={42} color={C.border} />
              <Text style={styles.emptyTitle}>No messages yet</Text>
              <Text style={styles.emptySub}>Say hello to start the conversation.</Text>
            </View>
          }
        />

        {editingId && (
          <View style={styles.editBar}>
            <MaterialIcons name="edit" size={16} color={C.primaryDark} />
            <Text style={styles.editBarText}>Editing message</Text>
            <TouchableOpacity
              onPress={() => {
                setEditingId(null);
                setNewMessage("");
              }}
            >
              <MaterialIcons name="close" size={18} color={C.muted} />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.inputRow}>
          <TouchableOpacity
            style={styles.attachBtn}
            onPress={handleAttachPic}
            disabled={uploadingPic}
            activeOpacity={0.75}
          >
            {uploadingPic ? (
              <ActivityIndicator size="small" color={C.primary} />
            ) : (
              <MaterialIcons name="photo-library" size={22} color={C.primaryDark} />
            )}
          </TouchableOpacity>

          <TextInput
            ref={inputRef}
            style={styles.input}
            placeholder="Type a message..."
            placeholderTextColor={C.muted}
            value={newMessage}
            onChangeText={setNewMessage}
            onFocus={() => {
              if (showHeaderMenu) setShowHeaderMenu(false);
              scrollToBottom(true);
            }}
            multiline
            maxLength={1200}
          />

          <TouchableOpacity
            style={[
              styles.sendBtn,
              (!newMessage.trim() || !uid) && styles.sendBtnDisabled,
            ]}
            onPress={handleSendMessage}
            disabled={!newMessage.trim() || !uid}
            activeOpacity={0.8}
          >
            <MaterialIcons
              name={editingId ? "check" : "send"}
              size={20}
              color={C.surface}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Incoming Community Call Screen */}
      <Modal
        visible={Boolean(incomingCall)}
        transparent
        animationType="slide"
        onRequestClose={endCall}
      >
        <View style={styles.waCallScreen}>
          <View style={styles.waCallTopInfo}>
            <Text style={styles.waCallBadge}>
              {incomingCall?.callType === "video"
                ? "INCOMING COMMUNITY VIDEO CALL"
                : "INCOMING COMMUNITY VOICE CALL"}
            </Text>
            <Image
              source={{ uri: callPeerInfo.avatar }}
              style={styles.waCallBigAvatar}
            />
            <Text style={styles.waCallBigName}>{callPeerInfo.name}</Text>
            <Text style={styles.waCallSubStatus}>Community Call • Ringing</Text>
          </View>

          <View style={styles.waCallBottomRow}>
            <TouchableOpacity
              style={[styles.waCircleBtn, { backgroundColor: C.danger }]}
              onPress={endCall}
            >
              <MaterialIcons name="call-end" size={28} color={C.surface} />
              <Text style={styles.waCircleLabel}>Decline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.waCircleBtn, { backgroundColor: C.success }]}
              onPress={acceptIncomingCall}
            >
              <MaterialIcons
                name={incomingCall?.callType === "video" ? "videocam" : "call"}
                size={28}
                color={C.surface}
              />
              <Text style={styles.waCircleLabel}>Accept</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Full-Screen Audio / Video Call View */}
      <Modal
        visible={Boolean(activeCall)}
        animationType="fade"
        onRequestClose={endCall}
        statusBarTranslucent
      >
        <View style={styles.waCallScreen}>
          {isVideoActive ? (
            <CameraView
              key={`${facing}-${activeCall?.callId || "room"}`}
              style={styles.fullCameraBg}
              facing={facing}
            />
          ) : (
            <View style={styles.audioStageBg} />
          )}

          <View style={styles.waCallHeader}>
            <View style={styles.flexOne}>
              <Text style={styles.waCallHeaderTitle} numberOfLines={1}>
                {callPeerInfo.name}
              </Text>
              <Text style={styles.waCallHeaderSub}>
                {isVideoCallMode
                  ? `Video call (${facing === "back" ? "Back cam" : "Front cam"})`
                  : "Voice call"}{" "}
                - {formatDuration(callSeconds)}
              </Text>
            </View>

            {isVideoCallMode && (
              <TouchableOpacity
                style={styles.waHeaderCamBtn}
                onPress={handleSwitchCamera}
              >
                <MaterialIcons name="cameraswitch" size={24} color={C.surface} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.peerStageCard}>
            <Image
              source={{ uri: callPeerInfo.avatar }}
              style={styles.peerStageAvatar}
            />
            <View style={styles.flexOne}>
              <Text style={styles.peerStageName} numberOfLines={1}>
                {callPeerInfo.name}
              </Text>
              <Text style={styles.peerStageStatus} numberOfLines={1}>
                {isVideoCallMode ? callPeerInfo.cameraLabel : "Voice connected"}
              </Text>
            </View>
          </View>

          {!isVideoActive && (
            <View style={styles.waCallCenter}>
              <Image
                source={{ uri: callPeerInfo.avatar }}
                style={styles.waCallBigAvatar}
              />
              <Text style={styles.waCallBigName}>{callPeerInfo.name}</Text>
              <Text style={styles.waCallSubStatus}>
                {isVideoCallMode && !cameraPermission?.granted
                  ? "Allow camera permission to show your face"
                  : isVideoCallMode && isCameraOff
                  ? "Your camera is turned off"
                  : isMuted
                  ? "Microphone muted"
                  : "Call room active"}
              </Text>
              {isVideoCallMode && !cameraPermission?.granted && (
                <TouchableOpacity
                  style={styles.enableCamBtn}
                  onPress={() => syncAndEnsureCallPermissions(true, true)}
                >
                  <Text style={styles.enableCamBtnText}>Enable Camera</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {isVideoCallMode && (
            <View style={styles.pipCard}>
              <Image source={{ uri: activeAvatar }} style={styles.pipAvatar} />
              <Text style={styles.pipName} numberOfLines={1}>
                You • {facing === "back" ? "Back" : "Front"}
              </Text>
            </View>
          )}

          <View style={styles.waDock}>
            <TouchableOpacity
              style={[styles.waDockBtn, isSpeakerOn && styles.waDockBtnActive]}
              onPress={() => setIsSpeakerOn((s) => !s)}
            >
              <MaterialIcons
                name={isSpeakerOn ? "volume-up" : "hearing"}
                size={24}
                color={C.surface}
              />
              <Text style={styles.waDockText}>
                {isSpeakerOn ? "Speaker" : "Earpiece"}
              </Text>
            </TouchableOpacity>

            {isVideoCallMode && (
              <TouchableOpacity
                style={styles.waDockBtn}
                onPress={handleSwitchCamera}
              >
                <MaterialIcons name="flip-camera-android" size={24} color={C.surface} />
                <Text style={styles.waDockText}>
                  {facing === "back" ? "Front" : "Back"}
                </Text>
              </TouchableOpacity>
            )}

            {isVideoCallMode && (
              <TouchableOpacity
                style={[styles.waDockBtn, isCameraOff && styles.waDockBtnWarn]}
                onPress={handleToggleCameraOff}
              >
                <MaterialIcons
                  name={isCameraOff ? "videocam-off" : "videocam"}
                  size={24}
                  color={C.surface}
                />
                <Text style={styles.waDockText}>
                  {isCameraOff ? "Cam Off" : "Camera"}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.waDockBtn, isMuted && styles.waDockBtnWarn]}
              onPress={() => setIsMuted((m) => !m)}
            >
              <MaterialIcons
                name={isMuted ? "mic-off" : "mic"}
                size={24}
                color={C.surface}
              />
              <Text style={styles.waDockText}>{isMuted ? "Unmute" : "Mute"}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.waDockBtn, { backgroundColor: C.danger }]}
              onPress={endCall}
            >
              <MaterialIcons name="call-end" size={24} color={C.surface} />
              <Text style={styles.waDockText}>End</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ContextMenu
        visible={contextMenu.visible}
        message={contextMenu.message}
        resolvedSenderName={menuSenderInfo.name}
        onClose={closeMenu}
        onCopy={handleCopyValue}
        onDelete={handleDeleteSingleMessage}
        onEdit={handleStartEditMessage}
        isAdmin={Boolean(isAdmin)}
        isMe={Boolean(contextMenu.message?.senderId === uid)}
        position={contextMenu.position}
      />

      {/* WhatsApp-Style Full-Screen Image Preview */}
      <Modal
        visible={Boolean(previewPic)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewPic(null)}
        statusBarTranslucent
      >
        <View style={styles.waViewerScreen}>
          <View style={styles.waViewerTopBar}>
            <TouchableOpacity
              style={styles.waViewerBtn}
              onPress={() => setPreviewPic(null)}
            >
              <MaterialIcons name="arrow-back" size={22} color={C.surface} />
            </TouchableOpacity>
            <View style={styles.flexOne}>
              <Text style={styles.waViewerTitle} numberOfLines={1}>
                {previewSenderInfo.name}
              </Text>
              <Text style={styles.waViewerSub} numberOfLines={1}>
                {formatFullDate(previewPic?.timestamp)}
              </Text>
            </View>
            {previewPic?.imageUrl && (
              <TouchableOpacity
                style={styles.waViewerBtn}
                onPress={() => handleCopyValue(previewPic.imageUrl)}
              >
                <MaterialIcons name="content-copy" size={20} color={C.surface} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.waViewerStage}>
            {previewPic?.imageUrl && (
              <Image
                source={{ uri: previewPic.imageUrl }}
                style={styles.waViewerImage}
                resizeMode="contain"
              />
            )}
          </View>

          {previewPic?.message && previewPic.message !== "Photo" && (
            <View style={styles.waViewerCaptionBar}>
              <Text style={styles.waViewerCaptionText}>{previewPic.message}</Text>
            </View>
          )}
        </View>
      </Modal>

      <WhatsAppMembersSheet
        visible={showMembersSheet}
        members={communityMembers}
        searchQuery={memberSearch}
        onChangeSearch={setMemberSearch}
        onClose={() => setShowMembersSheet(false)}
        onSelectMember={openPublicProfile}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  flexOne: { flex: 1 },
  onlineDot: {
    position: "absolute",
    right: 0,
    bottom: 0,
    backgroundColor: C.online,
    borderWidth: 2,
    borderColor: C.surface,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: C.surface,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  headerProfileTouch: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 10,
  },
  headerTitleCol: { flex: 1 },
  headerTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: C.dark,
  },
  headerSub: {
    fontSize: 12,
    color: C.muted,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  headerIconBtn: {
    padding: 6,
    borderRadius: 20,
  },
  dropdownMenu: {
    position: "absolute",
    top: 62,
    right: 12,
    zIndex: 30,
    backgroundColor: C.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    paddingVertical: 4,
    minWidth: 215,
    elevation: 6,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  dropdownText: {
    fontSize: 14,
    fontWeight: "500",
    color: C.dark,
  },
  topStrip: {
    backgroundColor: C.surface,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    paddingVertical: 8,
  },
  topStripContent: {
    paddingHorizontal: 12,
    gap: 14,
  },
  topStripItem: {
    alignItems: "center",
    width: 60,
  },
  topStripName: {
    fontSize: 11,
    color: C.dark,
    marginTop: 4,
    fontWeight: "500",
  },
  topOnlineTag: {
    fontSize: 9.5,
    color: C.success,
    fontWeight: "700",
    marginTop: 1,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
  },
  msgRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    maxWidth: "85%",
  },
  rowStart: { alignSelf: "flex-start" },
  rowEnd: { alignSelf: "flex-end" },
  avatarTapWrap: { marginHorizontal: 6, marginBottom: 2 },
  bubble: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
  },
  bubbleMe: {
    backgroundColor: C.primary,
    borderColor: C.primaryDark,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: C.surface,
    borderColor: C.line,
    borderBottomLeftRadius: 4,
  },
  senderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 2,
  },
  senderName: {
    fontSize: 12,
    fontWeight: "700",
    color: C.primaryDark,
    flexShrink: 1,
  },
  onlineInlineTxt: {
    fontSize: 10,
    fontWeight: "700",
    color: C.success,
  },
  roleChip: {
    backgroundColor: "#fef3c7",
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
  },
  roleChipText: {
    fontSize: 9,
    fontWeight: "700",
    color: C.warning,
  },
  callMsgRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  msgText: {
    fontSize: 14.5,
    lineHeight: 20,
  },
  textMe: { color: C.surface },
  textOther: { color: C.dark },
  textMeSoft: { color: C.primarySoft },
  captionText: { marginTop: 6 },
  mediaBox: { width: Math.min(width * 0.62, 240) },
  imageFrame: {
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: C.surfaceTint,
  },
  attachedImage: {
    width: "100%",
    height: 170,
  },
  picProgressOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  picProgressText: {
    color: C.surface,
    fontSize: 12,
    fontWeight: "600",
  },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 4,
  },
  linkText: {
    fontSize: 13.5,
    textDecorationLine: "underline",
    flexShrink: 1,
  },
  linkTextMe: { color: C.primarySoft },
  linkTextOther: { color: C.primaryDark },
  metaFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 3,
  },
  editedLabel: { fontSize: 10, color: C.muted },
  timeText: { fontSize: 10 },
  timeMe: { color: C.primarySoft },
  timeOther: { color: C.muted },
  editBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: C.primarySoft,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  editBarText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "600",
    color: C.primaryDark,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: C.surface,
    borderTopWidth: 1,
    borderTopColor: C.line,
    gap: 8,
  },
  attachBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 14.5,
    color: C.dark,
    maxHeight: 110,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: { backgroundColor: "#94a3b8" },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: C.dark },
  emptySub: { fontSize: 13, color: C.muted },
  menuBackdrop: { flex: 1, backgroundColor: "rgba(15, 23, 42, 0.25)" },
  menuCard: {
    position: "absolute",
    width: 205,
    backgroundColor: C.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    paddingVertical: 4,
    elevation: 8,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  menuText: { fontSize: 14, fontWeight: "500", color: C.dark },
  menuDividerTop: {
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  menuMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  menuMetaText: { fontSize: 11, color: C.muted, flexShrink: 1 },
  waCallScreen: {
    flex: 1,
    backgroundColor: C.waBlack,
    justifyContent: "space-between",
    paddingTop: 52,
    paddingBottom: 34,
    paddingHorizontal: 18,
  },
  fullCameraBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width,
    height,
  },
  audioStageBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#0f293a",
  },
  waCallTopInfo: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  waCallBadge: {
    color: "#93c5fd",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: 16,
  },
  waCallHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    zIndex: 5,
  },
  waCallHeaderTitle: {
    color: C.surface,
    fontSize: 17,
    fontWeight: "700",
  },
  waCallHeaderSub: {
    color: "#cbd5e1",
    fontSize: 12.5,
    marginTop: 2,
  },
  waHeaderCamBtn: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
  },
  peerStageCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    alignSelf: "flex-start",
    marginTop: 10,
    backgroundColor: "rgba(15, 23, 42, 0.68)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
    maxWidth: "72%",
    zIndex: 5,
  },
  peerStageAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.primarySoft,
  },
  peerStageName: {
    color: C.surface,
    fontSize: 13.5,
    fontWeight: "700",
  },
  peerStageStatus: {
    color: "#bae6fd",
    fontSize: 11,
    marginTop: 1,
  },
  waCallCenter: {
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
  },
  waCallBigAvatar: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.35)",
    backgroundColor: C.primarySoft,
    marginBottom: 14,
  },
  waCallBigName: {
    color: C.surface,
    fontSize: 22,
    fontWeight: "700",
  },
  waCallSubStatus: {
    color: "#cbd5e1",
    fontSize: 14,
    marginTop: 4,
  },
  enableCamBtn: {
    marginTop: 14,
    backgroundColor: C.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  enableCamBtnText: {
    color: C.surface,
    fontWeight: "700",
    fontSize: 13,
  },
  pipCard: {
    position: "absolute",
    right: 16,
    bottom: 126,
    backgroundColor: "rgba(15, 23, 42, 0.82)",
    borderRadius: 14,
    padding: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    width: 96,
    zIndex: 6,
  },
  pipAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginBottom: 4,
  },
  pipName: {
    color: C.surface,
    fontSize: 11,
    fontWeight: "600",
  },
  waDock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 24,
    zIndex: 6,
  },
  waDockBtn: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 16,
    minWidth: 62,
    gap: 3,
  },
  waDockBtnActive: {
    backgroundColor: C.primaryDark,
  },
  waDockBtnWarn: {
    backgroundColor: C.warning,
  },
  waDockText: {
    color: C.surface,
    fontSize: 11,
    fontWeight: "600",
  },
  waCallBottomRow: {
    flexDirection: "row",
    justifyContent: "space-evenly",
    alignItems: "center",
    marginBottom: 24,
  },
  waCircleBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  waCircleLabel: {
    color: C.surface,
    fontSize: 10,
    fontWeight: "700",
  },
  waViewerScreen: {
    flex: 1,
    backgroundColor: "#000000",
    justifyContent: "space-between",
  },
  waViewerTopBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 46,
    paddingBottom: 12,
    paddingHorizontal: 12,
    backgroundColor: C.waBar,
    zIndex: 10,
  },
  waViewerBtn: {
    padding: 6,
    borderRadius: 20,
  },
  waViewerTitle: {
    color: C.surface,
    fontSize: 15,
    fontWeight: "700",
  },
  waViewerSub: {
    color: "#cbd5e1",
    fontSize: 11.5,
    marginTop: 1,
  },
  waViewerStage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  waViewerImage: {
    width,
    height: height * 0.72,
  },
  waViewerCaptionBar: {
    backgroundColor: C.waBar,
    paddingHorizontal: 16,
    paddingVertical: 14,
    paddingBottom: 28,
  },
  waViewerCaptionText: {
    color: C.surface,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  waSheetContainer: { flex: 1, backgroundColor: C.bg },
  waTopBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: C.primaryDark,
  },
  waIconBtn: { padding: 4 },
  waTitle: { fontSize: 16, fontWeight: "700", color: C.surface },
  waSub: { fontSize: 12, color: C.primarySoft },
  waSearchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.surface,
    margin: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    gap: 8,
  },
  waSearchInput: {
    flex: 1,
    paddingVertical: 9,
    fontSize: 14,
    color: C.dark,
  },
  waListContent: { paddingHorizontal: 12, paddingBottom: 24, gap: 8 },
  waContactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: C.surface,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
  },
  waContactTopLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  waContactName: { fontSize: 14.5, fontWeight: "700", color: C.dark, flex: 1 },
  waContactTag: {
    fontSize: 10,
    fontWeight: "700",
    color: C.primaryDark,
    backgroundColor: C.primarySoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  waContactSub: { fontSize: 12, color: C.muted, marginTop: 2 },
});