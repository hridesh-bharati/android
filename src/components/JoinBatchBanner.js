// src/components/JoinBanner.js
import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Animated,
  Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import { COLORS } from '../constants/theme';

const HORIZONTAL_PADDING = 12;

export default function JoinBanner() {
  const navigation = useNavigation();
  const arrowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(arrowAnim, {
          toValue: 1,
          duration: 850,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(arrowAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.delay(250),
      ])
    );

    loop.start();
    return () => loop.stop();
  }, [arrowAnim]);

  const arrowTranslateX = arrowAnim.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [-8, -5, 9],
  });

  const arrowOpacity = arrowAnim.interpolate({
    inputRange: [0, 0.2, 0.75, 1],
    outputRange: [0, 1, 1, 0],
  });

  const handleJoinNow = () => {
    navigation.navigate('Courses');
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.bannerCard}
        activeOpacity={0.9}
        onPress={handleJoinNow}
      >
        {/* 1. MAIN BASE GRADIENT (Light Left -> Dark Right) */}
        <LinearGradient
          colors={['#0284c7', '#025aa8', '#012456', '#000814']}
          locations={[0, 0.4, 0.75, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFillObject}
        />

        {/* 2. TOP GLOW */}
        <LinearGradient
          colors={['rgba(255, 255, 255, 0.15)', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFillObject}
        />

        {/* 3. SLANT SHEEN */}
        <LinearGradient
          colors={[
            'rgba(255, 255, 255, 0.0)',
            'rgba(56, 189, 248, 0.12)',
            'rgba(255, 255, 255, 0.0)',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.slantSheen}
        />

        {/* Left Megaphone Image */}
        <Image
          source={require('../../assets/megaphone.png')}
          style={styles.megaphoneImage}
          resizeMode="contain"
        />

        {/* Center Title & Subtitle */}
        <View style={styles.textBlock}>
          <Text style={styles.title} numberOfLines={1}>
            Get the Best Education with Drishtee
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            Build Your Career with Us!
          </Text>
        </View>

        {/* Right Yellow Pill CTA Button */}
        <View style={styles.joinBtn}>
          <Text style={styles.joinBtnText}>Join Now</Text>
          <View style={styles.arrowTrack}>
            <Animated.View
              style={{
                transform: [{ translateX: arrowTranslateX }],
                opacity: arrowOpacity,
              }}
            >
              <MaterialIcons name="arrow-forward" size={16} color="#0f172a" />
            </Animated.View>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingHorizontal: HORIZONTAL_PADDING,
    marginVertical: 8,
  },
  bannerCard: {
    width: '100%',
    height: 76,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#023e8a',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    position: 'relative',
  },
  slantSheen: {
    position: 'absolute',
    top: -20,
    bottom: -20,
    right: '16%',
    width: 68,
    transform: [{ skewX: '-22deg' }],
  },
  megaphoneImage: {
    width: 48,
    height: 48,
    marginRight: 10,
    zIndex: 2,
  },
  textBlock: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 8,
    zIndex: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.1,
  },
  subtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.92)',
    marginTop: 2,
  },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.warning || '#facc15',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 20,
    zIndex: 2,
  },
  joinBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0f172a',
    marginRight: 4,
  },
  arrowTrack: {
    width: 20,
    height: 18,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
});