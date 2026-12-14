// src/auth/AuthLoader.js
import React, { useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { AUTH_COLORS, authStyles as styles } from "./authStyles";

export function useAuthTask() {
  const [loading, setLoading] = useState(false);
  const [activeKey, setActiveKey] = useState(null);
  const busyRef = useRef(false);

  const run = async (key, fn) => {
    if (busyRef.current || loading) return undefined;
    busyRef.current = true;
    setLoading(true);
    setActiveKey(key);
    try {
      return await fn();
    } finally {
      busyRef.current = false;
      setLoading(false);
      setActiveKey(null);
    }
  };

  return { loading, activeKey, run };
}

export function AuthSpinner({
  label,
  size = "small",
  color = AUTH_COLORS.white,
  textStyle = styles.submitButtonText,
}) {
  return (
    <View style={styles.loaderRow}>
      <ActivityIndicator size={size} color={color} />
      {label ? <Text style={textStyle}>{label}</Text> : null}
    </View>
  );
}