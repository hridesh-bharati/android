// src/components/ui/GlassCard.js
import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export function GlassCard({ children, style, colors = ['#ffffff', '#f0f9ff', '#e0f2fe'] }) {
  return (
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.glassCard, style]}
    >
      {children}
    </LinearGradient>
  );
}

export function SkeletonLoader({ count = 3 }) {
  const pulse = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.55, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.skeletonContainer}>
      {Array.from({ length: count }).map((_, i) => (
        <Animated.View key={i} style={[styles.skeletonWrap, { opacity: pulse }]}>
          <LinearGradient
            colors={['#f8fafc', '#eef6ff', '#e0f2fe']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.skeletonCard}
          >
            <View style={styles.skeletonLineLong} />
            <View style={styles.skeletonLineShort} />
          </LinearGradient>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  glassCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ffffff',
    padding: 14,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 3,
    marginBottom: 10,
  },
  skeletonContainer: {
    gap: 10,
    width: '100%',
  },
  skeletonWrap: {
    borderRadius: 14,
    overflow: 'hidden',
    elevation: 1,
  },
  skeletonCard: {
    height: 75,
    borderRadius: 14,
    padding: 14,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  skeletonLineLong: {
    width: '70%',
    height: 14,
    backgroundColor: '#cbd5e1',
    borderRadius: 6,
  },
  skeletonLineShort: {
    width: '40%',
    height: 10,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
  },
});