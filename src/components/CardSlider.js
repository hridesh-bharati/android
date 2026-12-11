// src/components/CardSlider.js
import React, { useRef, useEffect, useState } from 'react';
import { StyleSheet, View, ScrollView, Image } from 'react-native';
import { COLORS } from '../constants/theme';

const SLIDES = [
  { id: 2, file: require('../../assets/ehack.avif') },
  { id: 3, file: require('../../assets/cpp.avif') },
  { id: 4, file: require('../../assets/office.avif') },
  { id: 5, file: require('../../assets/js.avif') },
  { id: 6, file: require('../../assets/coding.avif') },
  { id: 7, file: require('../../assets/ai.avif') },
  { id: 8, file: require('../../assets/tail.avif') },
  { id: 9, file: require('../../assets/ppt.avif') },
  { id: 10, file: require('../../assets/python.avif') },
  { id: 11, file: require('../../assets/ai1.avif') },
  { id: 12, file: require('../../assets/ps1.avif') },
];

const CARD_WIDTH = 180;
const GAP = 15;
const STEP = CARD_WIDTH + GAP;
const LOOP_SLIDES = [...SLIDES, ...SLIDES];

export default function CardSlider() {
  const sliderRef = useRef(null);
  const posRef = useRef(0);
  const [activeDot, setActiveDot] = useState(0);

  useEffect(() => {
    const maxScroll = SLIDES.length * STEP;

    const timer = setInterval(() => {
      if (!sliderRef.current) return;
      const next = posRef.current + STEP;

      if (next >= maxScroll) {
        posRef.current = 0;
        sliderRef.current.scrollTo({ x: 0, animated: false });
      } else {
        posRef.current = next;
        sliderRef.current.scrollTo({ x: next, animated: true });
      }
    }, 2800);

    return () => clearInterval(timer);
  }, []);

  const handleScroll = (e) => {
    const x = e.nativeEvent.contentOffset.x;
    posRef.current = x;
    const dot = Math.round(x / STEP) % SLIDES.length;
    if (dot !== activeDot) setActiveDot(dot);
  };

  return (
    <View style={styles.wrap}>
      <ScrollView
        ref={sliderRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.list}
        decelerationRate="fast"
      >
        {LOOP_SLIDES.map((slide, idx) => (
          <View key={`${slide.id}-${idx}`} style={styles.card}>
            <Image source={slide.file} style={styles.image} resizeMode="cover" />
          </View>
        ))}
      </ScrollView>

      <View style={styles.dots}>
        {SLIDES.map((_, idx) => (
          <View
            key={idx}
            style={[styles.dot, idx === activeDot ? styles.dotActive : styles.dotInactive]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 10,
    paddingVertical: 10,
    paddingHorizontal: 4,
    width: '100%',
  },
  list: {
    paddingHorizontal: 16,
    gap: GAP,
  },
  card: {
    width: CARD_WIDTH,
    height: 110,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#ffffff',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  dot: {
    height: 5,
    borderRadius: 3,
  },
  dotInactive: {
    width: 8,
    backgroundColor: COLORS.lightGray || '#cbd5e1',
  },
  dotActive: {
    width: 22,
    backgroundColor: COLORS.secondary,
  },
});