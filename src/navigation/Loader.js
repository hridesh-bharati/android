// src/components/Loader.js
import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Easing } from 'react-native';

const GPayLoader = ({
  size = 11,
  gap = 8,
  color = '#2563eb',
  style,
}) => {
  const dots = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];

  useEffect(() => {
    const loops = dots.map((anim, index) => {
      const sequence = Animated.sequence([
        Animated.delay(index * 120),
        Animated.parallel([
          Animated.timing(anim, {
            toValue: 1,
            duration: 380,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(anim, {
          toValue: 0,
          duration: 380,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.delay(Math.max(0, (dots.length - 1 - index) * 120 + 140)),
      ]);

      return Animated.loop(sequence);
    });

    loops.forEach((loop) => loop.start());
    return () => {
      loops.forEach((loop) => loop.stop());
    };
  }, [dots]);

  return (
    <View style={[styles.row, { gap }, style]} accessibilityRole="progressbar">
      {dots.map((anim, idx) => {
        const translateY = anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -size * 0.75],
        });
        const scale = anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.82, 1.18],
        });
        const opacity = anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.45, 1],
        });

        return (
          <Animated.View
            key={idx}
            style={{
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: color,
              opacity,
              transform: [{ translateY }, { scale }],
            }}
          />
        );
      })}
    </View>
  );
};

export default function Loader({
  fullScreen = false,
  color = '#2563eb',
  dotSize = 11,
  style,
}) {
  if (!fullScreen) {
    return <GPayLoader size={dotSize} color={color} style={style} />;
  }

  return (
    <View style={[styles.fullScreen, style]}>
      <GPayLoader size={dotSize} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
});