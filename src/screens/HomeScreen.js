import React from 'react';
import { StyleSheet, View, ScrollView } from 'react-native';
import Header from '../components/Header';
import Hero from '../components/Hero';
import PopularCourses from '../components/PopularCourses';
import RecentStudents from '../components/RecentStudents';
import QuiceServices from './QuiceServices';
import WhyChooseDrishtee from '../components/WhyChooseDrishtee';
import StudentTestimonials from '../components/StudentTestimonials';
import QuickInquiryWidget from '../components/QuickInquiryModal';
import CardSlider from '../components/CardSlider';
import DirectorMessage from '../components/DirectorMessage';
// import UpgradeSkills from '../components/UpgradeSkills';
import JoinBatchBanner from '../components/JoinBatchBanner';
import HomeOffers from "../components/HomeOffers/HomeOffers"
import AboutBanner from '../components/AboutBanner';
export default function HomeScreen() {
  return (
    <View style={styles.mainContainer}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <Header />
        <Hero />
        <PopularCourses />
        <AboutBanner />
        <QuiceServices />
        <HomeOffers />
        <RecentStudents />
        <WhyChooseDrishtee />
        {/* <UpgradeSkills /> */}
        <StudentTestimonials />
        <QuickInquiryWidget />
        <CardSlider />
        <DirectorMessage />
        <JoinBatchBanner />
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: '#ffffff' },
  container: { flex: 1 },
});