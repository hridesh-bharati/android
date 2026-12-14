import { initializeApp, getApps } from "firebase/app";
import {
  getDatabase,
  ref,
  push,
  set,
  update,
  remove,
  onValue,
  query,
  orderByChild,
  limitToLast,
} from "firebase/database";

const CHAT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyCrkt4YtnpVeBCuWaUebneECvZAzopPt8w",
  authDomain: "diit-chats.firebaseapp.com",
  databaseURL: "https://diit-chats-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "diit-chats",
  storageBucket: "diit-chats.firebasestorage.app",
  messagingSenderId: "1067582811732",
  appId: "1:1067582811732:web:7cf5322334935a2ff147c1",
};

const chatApp =
  getApps().find((item) => item.name === "diit-chats") ||
  initializeApp(CHAT_FIREBASE_CONFIG, "diit-chats");

export const chatDb = getDatabase(chatApp);

export const subscribeChatMessages = (chatId, onMessages, limitCount = 50) => {
  if (!chatId) return () => {};
  const messagesQuery = query(
    ref(chatDb, `chats/${chatId}/messages`),
    orderByChild("createdAt"),
    limitToLast(limitCount)
  );
  return onValue(messagesQuery, (snapshot) => {
    const raw = snapshot.val() || {};
    const items = Object.entries(raw)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    onMessages(items);
  });
};

export const sendMessageToRtdb = async (chatId, senderId, text) => {
  const cleanText = String(text || "").trim();
  if (!chatId || !senderId || !cleanText) return false;
  const now = Date.now();
  const msgRef = push(ref(chatDb, `chats/${chatId}/messages`));
  await set(msgRef, {
    senderId,
    text: cleanText,
    createdAt: now,
    edited: false,
  });
  await update(ref(chatDb, `chats/${chatId}/meta`), {
    lastMessageText: cleanText,
    lastSenderId: senderId,
    updatedAt: now,
  });
  return true;
};

export const editMessageInRtdb = async (chatId, messageId, text) => {
  const cleanText = String(text || "").trim();
  if (!chatId || !messageId || !cleanText) return false;
  await update(ref(chatDb, `chats/${chatId}/messages/${messageId}`), {
    text: cleanText,
    edited: true,
    updatedAt: Date.now(),
  });
  return true;
};

export const deleteMessageFromRtdb = async (chatId, messageId) => {
  if (!chatId || !messageId) return false;
  await remove(ref(chatDb, `chats/${chatId}/messages/${messageId}`));
  return true;
};

export const updateTypingInRtdb = async (chatId, uid, isTyping) => {
  if (!chatId || !uid) return;
  await set(ref(chatDb, `typingStatus/${chatId}/${uid}`), {
    typing: Boolean(isTyping),
    updatedAt: Date.now(),
  });
};

export const subscribeTypingInRtdb = (chatId, onTypingChange) => {
  if (!chatId) return () => {};
  return onValue(ref(chatDb, `typingStatus/${chatId}`), (snapshot) => {
    onTypingChange(snapshot.val() || {});
  });
};