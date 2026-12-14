// src/services/onlinePresence.js
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import {
  ref as rtdbRef,
  set as rtdbSet,
  onValue as rtdbOnValue,
  onDisconnect as rtdbOnDisconnect,
  serverTimestamp as rtdbServerTimestamp,
} from "firebase/database";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { chatDb } from "./chatRtdb";
import { db } from "./firebase";

const ACTIVE_WINDOW_MS = 2 * 60 * 1000;

export function toPresenceKey(idOrEmail) {
  if (!idOrEmail || typeof idOrEmail !== "string") return "";
  const cleaned = idOrEmail.trim().toLowerCase();
  if (!cleaned || cleaned === "n/a" || cleaned === "undefined" || cleaned === "null") {
    return "";
  }
  // RTDB forbids: . # $ [ ] and control chars
  return cleaned.replace(/[.#$[\]\x00-\x1F\x7F]/g, "_");
}

function getPresenceRef(idOrEmail) {
  const key = toPresenceKey(idOrEmail);
  if (!chatDb || !key) return null;
  return rtdbRef(chatDb, `chats/presence/${key}`);
}

export async function setMyOnlineStatus(uidOrEmail, isOnline = true) {
  const key = toPresenceKey(uidOrEmail);
  if (!key) return;

  const pRef = getPresenceRef(uidOrEmail);
  if (pRef) {
    try {
      if (isOnline) {
        await rtdbOnDisconnect(pRef).set({
          online: false,
          lastSeen: rtdbServerTimestamp(),
        });
        await rtdbSet(pRef, {
          online: true,
          lastSeen: rtdbServerTimestamp(),
          updatedAt: Date.now(),
        });
      } else {
        await rtdbSet(pRef, {
          online: false,
          lastSeen: rtdbServerTimestamp(),
          updatedAt: Date.now(),
        });
      }
    } catch (_) {}
  }

  // Sync Firestore only when a valid Firebase Auth UID (no "@") is passed
  if (db && !String(uidOrEmail).includes("@")) {
    setDoc(
      doc(db, "users", String(uidOrEmail).trim()),
      { isOnline: Boolean(isOnline), lastSeen: serverTimestamp() },
      { merge: true }
    ).catch(() => {});
  }
}

export function subscribeUserOnline(uidOrEmail, callback) {
  if (typeof callback !== "function") return () => {};
  const pRef = getPresenceRef(uidOrEmail);
  if (!pRef) {
    callback(false);
    return () => {};
  }

  return rtdbOnValue(
    pRef,
    (snap) => {
      const val = snap.val();
      if (!val) return callback(false);
      const recent =
        typeof val.lastSeen === "number" && Date.now() - val.lastSeen < ACTIVE_WINDOW_MS;
      callback(Boolean(val.online) || recent);
    },
    () => callback(false)
  );
}

export function useMyPresence(uidOrEmail) {
  useEffect(() => {
    const key = toPresenceKey(uidOrEmail);
    if (!key) return undefined;

    setMyOnlineStatus(uidOrEmail, true);
    const sub = AppState.addEventListener("change", (state) => {
      setMyOnlineStatus(uidOrEmail, state === "active");
    });

    return () => {
      sub?.remove?.();
      setMyOnlineStatus(uidOrEmail, false);
    };
  }, [uidOrEmail]);
}

export function useUserOnline(uidOrEmail, fallbackOnline = false) {
  const [online, setOnline] = useState(Boolean(fallbackOnline));

  useEffect(() => {
    const key = toPresenceKey(uidOrEmail);
    if (!key) {
      setOnline(Boolean(fallbackOnline));
      return undefined;
    }

    return subscribeUserOnline(uidOrEmail, (isNowOnline) => {
      setOnline(Boolean(isNowOnline || fallbackOnline));
    });
  }, [uidOrEmail, fallbackOnline]);

  return online;
}