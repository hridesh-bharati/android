// src/components/Hero.js
import React, { useRef, useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
  useWindowDimensions,
  Image,
} from 'react-native';

import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { COLORS } from '../constants/theme';

const SLIDES = [
  {
    id: '1',
    titleLine1: 'Build Your',
    titleLine1Highlight: 'Skills',
    titleLine2: 'Build Your',
    titleLine2Highlight: 'Future',
    subtitle: 'Quality Education for\nBetter Tomorrow',
    image: require('../../assets/slider1.png'),
  },
  {
    id: '2',
    titleLine1: 'Learn Real',
    titleLine1Highlight: 'Skills',
    titleLine2: 'Master Your',
    titleLine2Highlight: 'Career',
    subtitle: 'Practical Oriented\nTraining Modules',
    image: require('../../assets/slider2.png'),
  },
  {
    id: '3',
    titleLine1: 'Achieve Your',
    titleLine1Highlight: 'Goals',
    titleLine2: 'Secure Your',
    titleLine2Highlight: 'Future',
    subtitle: '100% Placement\nAssistance Guaranteed',
    image: require('../../assets/slider3.png'),
  },
];

export default function Hero({ onExplorePress }) {
  const { width } = useWindowDimensions();

  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef(null);

  // Auto Slider
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prevIndex) => {
        const nextIndex =
          prevIndex === SLIDES.length - 1 ? 0 : prevIndex + 1;

        flatListRef.current?.scrollToIndex({
          index: nextIndex,
          animated: true,
        });

        return nextIndex;
      });
    }, 3000);

    return () => clearInterval(timer);
  }, []);

  // Dot Navigation
  const handleDotPress = (index) => {
    setActiveIndex(index);

    flatListRef.current?.scrollToIndex({
      index,
      animated: true,
    });
  };

  // Update Active Dot
  const handleMomentumScrollEnd = (event) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const slideIndex = Math.round(offsetX / width);

    if (
      slideIndex >= 0 &&
      slideIndex < SLIDES.length &&
      slideIndex !== activeIndex
    ) {
      setActiveIndex(slideIndex);
    }
  };

  // Render Slide
  const renderItem = ({ item }) => (
    <View style={[styles.slideContainer, { width }]}>
      <View style={styles.heroCard}>

        {/* Background Image */}
        <Image
          source={item.image}
          style={styles.backgroundImage}
          resizeMode="cover"
        />

        {/* Left Content */}
        <View style={styles.heroLeft}>

          {/* First Heading */}
          <Text style={styles.heroTitle}>
            {item.titleLine1}{' '}
            <Text style={styles.highlight}>
              {item.titleLine1Highlight}
            </Text>
          </Text>

          {/* Second Heading */}
          <Text style={styles.heroTitle}>
            {item.titleLine2}{' '}
            <Text style={styles.highlight}>
              {item.titleLine2Highlight}
            </Text>
          </Text>

          {/* Subtitle */}
          <Text style={styles.heroSubText}>
            {item.subtitle}
          </Text>

          {/* Admission Button */}
          <TouchableOpacity
            style={styles.exploreBtn}
            activeOpacity={0.85}
            onPress={() => onExplorePress?.(item)}
          >
            <Text style={styles.exploreBtnText} numberOfLines={1}>
              Admission Open
            </Text>

            <MaterialIcons
              name="arrow-forward"
              size={15}
              color="#FFFFFF"
              style={styles.btnIcon}
            />
          </TouchableOpacity>

        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.wrapper}>

      {/* Horizontal Slider */}
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        scrollEventThrottle={16}
        keyExtractor={(item) => item.id}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
      />

      {/* Slider Dots */}
      <View style={styles.dotsRow}>
        {SLIDES.map((slide, index) => (
          <TouchableOpacity
            key={slide.id}
            activeOpacity={0.8}
            onPress={() => handleDotPress(index)}
            style={[
              styles.dot,
              activeIndex === index && styles.activeDot,
            ]}
          />
        ))}
      </View>

    </View>
  );
}

// Styles
const styles = StyleSheet.create({

  wrapper: {
    backgroundColor: '#FFFFFF',
    paddingBottom: 6,
    marginBottom: 8,
  },

  slideContainer: {
    backgroundColor: '#FFFFFF',
    paddingTop: 10,
  },

  heroCard: {
    height: 185,
    marginHorizontal: 16,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },

  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },

  heroLeft: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,

    width: '62%',

    paddingVertical: 18,
    paddingLeft: 18,

    justifyContent: 'center',
    zIndex: 2,
  },

  // Navy Blue Heading
  heroTitle: {
    color: '#003375',
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 25,
  },

  // Royal Blue Highlight
  highlight: {
    color: '#0970d6',
  },

  // Dark Blue Subtitle
  heroSubText: {
    color: '#24466D',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
    marginBottom: 12,
    fontWeight: '500',
  },

  // Red Admission Button
  exploreBtn: {
    backgroundColor: '#d8001d',

    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',

    paddingHorizontal: 15,
    paddingVertical: 8,

    borderRadius: 30,
    alignSelf: 'flex-start',
    flexShrink: 0,
  },

  exploreBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
    lineHeight: 16,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },

  btnIcon: {
    marginLeft: 6,
  },

  // Slider Dots
  dotsRow: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 10,
  },

  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.lightGray,
    marginHorizontal: 3.5,
  },

  activeDot: {
    backgroundColor: '#0756A5',
    width: 20,
    borderRadius: 4,
  },

});