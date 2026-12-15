// src/components/PopularCourses.js
import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { COLORS } from '../constants/theme';

const HORIZONTAL_PADDING = 12;
const GAP = 8;

export default function PopularCourses() {
  const navigation = useNavigation();

  const courses = [
    {
      title: 'CCC',
      image: require('../../assets/pc.webp'),
      bgTint: '#fdf2f2',
      blobColor: '#fad2d2',
    },
    {
      title: 'ADCA+',
      image: require('../../assets/education.webp'),
      bgTint: '#f5f2fd',
      blobColor: '#e0d6fa',
    },
    {
      title: 'DCA',
      image: require('../../assets/coding-pc.webp'),
      bgTint: '#eff8fc',
      blobColor: '#ccebf8',
    },
    {
      title: 'Python',
      image: require('../../assets/python.webp'),
      bgTint: '#fffbeb',
      blobColor: '#fde68a',
    },
  ];

  const handlePress = () => {
    navigation.navigate('Courses');
  };

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <View style={styles.titleRow}>
          <View style={styles.titleLeftRedBorder} />
          <Text style={styles.sectionTitle}>Our Popular Courses</Text>
        </View>
        <TouchableOpacity activeOpacity={0.7} onPress={handlePress}>
          <Text style={styles.viewAll}>View All</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.cardsRow}>
        {courses.map((item, idx) => (
          <TouchableOpacity
            key={idx}
            style={[
              styles.courseCard,
              {
                backgroundColor: item.bgTint,
                marginRight: idx === courses.length - 1 ? 0 : GAP,
              },
            ]}
            activeOpacity={0.85}
            onPress={handlePress}
          >
            <View
              style={[
                styles.cardGlowBlob,
                { backgroundColor: item.blobColor },
              ]}
            />

            <Image
              source={item.image}
              style={styles.courseImage}
              resizeMode="contain"
            />

            <Text style={styles.courseTitle} numberOfLines={1}>
              {item.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: HORIZONTAL_PADDING,
    marginTop: 12,
    marginBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleLeftRedBorder: {
    width: 4,
    height: 17,
    backgroundColor: '#ef4444',
    borderRadius: 2,
    marginRight: 7,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.2,
  },
  viewAll: {
    fontSize: 13,
    color: COLORS.secondary,
    fontWeight: '700',
  },
  cardsRow: {
    width: '100%',
    flexDirection: 'row',
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingBottom: 6,
  },
  courseCard: {
    flex: 1,
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 4,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardGlowBlob: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  courseImage: {
    width: 58,
    height: 58,
    marginBottom: 5,
  },
  courseTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.primary,
    textAlign: 'center',
  },
});