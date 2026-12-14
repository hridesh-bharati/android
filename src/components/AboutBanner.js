// src/components/AboutBanner.js
import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import { COLORS } from '../constants/theme';

const HORIZONTAL_PADDING = 12;

export default function AboutBanner() {
  const navigation = useNavigation();

  const handleKnowMore = () => {
    navigation.navigate('AboutScreen');
  };

  return (
    <View style={styles.container}>
      <View style={styles.bannerCard}>
        <Image
          source={require('../../assets/about-banner1.png')}
          style={styles.bannerImage}
          resizeMode="cover"
        />

        <View style={styles.leftContent}>
          <Text style={styles.title} numberOfLines={1}>
            About Drishtee
          </Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            Drishtee Computer Center is a trusted institute for quality education and skill development.
          </Text>

          <TouchableOpacity
            style={styles.knowMoreBtn}
            activeOpacity={0.85}
            onPress={handleKnowMore}
          >
            <Text style={styles.knowMoreText}>Know More</Text>
            <MaterialIcons name="arrow-forward" size={14} color="#0f172a" />
          </TouchableOpacity>
        </View>
      </View>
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
    height: 112,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  leftContent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '56%',
    paddingLeft: 14,
    paddingRight: 6,
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 10.5,
    lineHeight: 14,
    color: 'rgba(255, 255, 255, 0.92)',
    marginTop: 3,
    marginBottom: 8,
    fontWeight: '500',
  },
  knowMoreBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.warning || '#facc15',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  knowMoreText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0f172a',
    marginRight: 4,
  },
});