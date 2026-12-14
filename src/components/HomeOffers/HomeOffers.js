// src/components/HomeOffers.js
import React, { useEffect, useRef, useState, useMemo } from "react";
import { StyleSheet, Text, View, ActivityIndicator, Animated, TouchableOpacity, Easing } from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { db } from "../../services/firebase";
import { collection, query, orderBy, onSnapshot, limit } from "firebase/firestore";

const RED = "#dc2626";
const SKY = "#0284c7";
const AMBER = "#d97706";
const BLACK = "#0f172a";
const WHITE = "#ffffff";
const MUTED = "#475569";

const GLASS_THEMES = [
  { cardBg: "rgba(239, 246, 255, 0.85)", top: "#93c5fd", bottom: "#7dd3fc" },
  { cardBg: "rgba(224, 242, 254, 0.85)", top: "#60a5fa", bottom: "#bae6fd" },
  { cardBg: "rgba(240, 249, 255, 0.88)", top: "#7dd3fc", bottom: "#bfdbfe" },
];

const formatDate = (timestamp) => {
  if (!timestamp?.toDate) return "Starts Soon • Drishtee";
  try {
    const formatted = timestamp.toDate().toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    return `${formatted} • Drishtee`;
  } catch {
    return "Starts Soon • Drishtee";
  }
};

function usePulseLoop(duration = 550, minVal = 0.2, useNativeDriver = true) {
  const anim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: minVal, duration, easing: Easing.inOut(Easing.ease), useNativeDriver }),
        Animated.timing(anim, { toValue: 1, duration, easing: Easing.inOut(Easing.ease), useNativeDriver }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim, duration, minVal, useNativeDriver]);

  return anim;
}

function BlinkingLiveBadge() {
  const opacity = usePulseLoop(550, 0.2, true);
  return (
    <View style={styles.liveTag}>
      <Animated.View style={[styles.bubble, { opacity }]} />
      <Text style={styles.liveText}>LIVE</Text>
    </View>
  );
}

function SequentialMarquee({ titleText, offerText }) {
  const [trackWidth, setTrackWidth] = useState(0);
  const [itemWidth, setItemWidth] = useState(0);
  const [currentText, setCurrentText] = useState(titleText);
  const translateX = useRef(new Animated.Value(0)).current;
  const phaseRef = useRef("title");

  const activeText = offerText ? currentText : titleText;

  useEffect(() => {
    if (!offerText) {
      phaseRef.current = "title";
      setCurrentText(titleText);
    }
  }, [titleText, offerText]);

  useEffect(() => {
    if (!trackWidth || !itemWidth) return;

    const startX = trackWidth;
    const endX = -itemWidth - 16;
    const distance = Math.max(120, startX - endX);
    const duration = Math.max(3800, distance * 22);

    translateX.setValue(startX);

    const anim = Animated.timing(translateX, {
      toValue: endX,
      duration,
      easing: Easing.linear,
      useNativeDriver: true,
    });

    anim.start(({ finished }) => {
      if (!finished) return;
      if (offerText && phaseRef.current === "title") {
        phaseRef.current = "offer";
        setCurrentText(offerText);
      } else {
        phaseRef.current = "title";
        setCurrentText(titleText);
      }
    });

    return () => anim.stop();
  }, [trackWidth, itemWidth, activeText, titleText, offerText, translateX]);

  return (
    <View style={styles.marqueeViewport} onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}>
      <Animated.View style={{ flexDirection: "row", alignItems: "center", transform: [{ translateX }] }}>
        <Text style={styles.title} numberOfLines={1} onLayout={(e) => setItemWidth(e.nativeEvent.layout.width)}>
          {activeText}
        </Text>
      </Animated.View>
    </View>
  );
}

function ClaimOfferLabel() {
  const colorAnim = usePulseLoop(600, 0, false);
  const color = colorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [BLACK, WHITE],
  });

  return <Animated.Text style={[styles.ctaText, { color }]}>Claim Offer</Animated.Text>;
}

export default function HomeOffers({ onClaimPress }) {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "offers"), orderBy("createdAt", "desc"), limit(5));
    return onSnapshot(
      q,
      (snap) => {
        setOffers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, []);

  const marqueeOfferText = useMemo(
    () => offers.map((o) => o.caption || o.details || "").filter(Boolean).join("   •   "),
    [offers]
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" color={RED} />
      </View>
    );
  }

  if (!offers.length) return null;

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <View style={styles.bar} />
        <MaterialIcons name="campaign" size={18} color={RED} />
        <SequentialMarquee titleText="Updates & Announcements" offerText={marqueeOfferText} />
      </View>

      <View style={styles.list}>
        {offers.map((item, index) => {
          const { id, caption, details, createdAt } = item;
          const theme = GLASS_THEMES[index % GLASS_THEMES.length];

          return (
            <View key={item.id} style={[styles.glassCard, { backgroundColor: theme.cardBg }]}>
              <View style={[styles.orbBase, styles.orbTop, { backgroundColor: theme.top }]} />
              <View style={[styles.orbBase, styles.orbBottom, { backgroundColor: theme.bottom }]} />

              <View style={styles.topRow}>
                <BlinkingLiveBadge />
                <View style={styles.dateChip}>
                  <MaterialIcons name="local-offer" size={12} color={AMBER} />
                  <Text style={styles.dateText}>Limited Seats</Text>
                </View>
              </View>

              <Text style={styles.caption} numberOfLines={2}>{caption}</Text>
              {details ? <Text style={styles.details} numberOfLines={3}>{details}</Text> : null}

              <View style={styles.bottomRow}>
                <View style={styles.metaRow}>
                  <MaterialIcons name="event" size={13} color={SKY} />
                  <Text style={styles.metaText}>{formatDate(createdAt)}</Text>
                </View>

                <TouchableOpacity style={styles.ctaPill} activeOpacity={0.8} onPress={() => onClaimPress?.(item)}>
                  <ClaimOfferLabel />
                  <MaterialIcons name="arrow-forward" size={13} color={WHITE} />
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginVertical: 24,
    paddingHorizontal: 14,
  },
  center: { padding: 16, alignItems: "center" },
  header: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 },
  bar: { width: 4, height: 16, backgroundColor: RED, borderRadius: 2 },
  marqueeViewport: { flex: 1, overflow: "hidden" },
  title: { fontSize: 15, fontWeight: "800", color: BLACK },
  list: { gap: 10 },
  glassCard: {
    borderRadius: 18,
    padding: 14,
    overflow: "hidden",
    position: "relative",
    shadowColor: "#1d4ed8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  orbBase: { position: "absolute", width: 120, height: 90, borderRadius: 60, opacity: 0.28 },
  orbTop: { top: -30, left: -22 },
  orbBottom: { bottom: -34, right: -22 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  liveTag: { flexDirection: "row", alignItems: "center", backgroundColor: RED, paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 99, gap: 5 },
  bubble: { width: 6, height: 6, borderRadius: 3, backgroundColor: WHITE },
  liveText: { fontSize: 9.5, fontWeight: "900", color: WHITE, letterSpacing: 0.6 },
  dateChip: { flexDirection: "row", alignItems: "center", backgroundColor: "#fef3c7", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, gap: 4 },
  dateText: { fontSize: 10.5, fontWeight: "700", color: AMBER },
  caption: { fontSize: 14, fontWeight: "800", color: BLACK, lineHeight: 19 },
  details: { fontSize: 12, fontWeight: "500", color: MUTED, lineHeight: 17, marginTop: 4 },
  bottomRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: "rgba(15, 23, 42, 0.06)" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontSize: 11, fontWeight: "600", color: MUTED },
  ctaPill: { flexDirection: "row", alignItems: "center", backgroundColor: SKY, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 10, gap: 4 },
  ctaText: { fontSize: 11.5, fontWeight: "700" },
});