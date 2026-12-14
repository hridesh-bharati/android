
// src/dashboard/student/exams/ExamNavigator.js

import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import StudentExamList from './StudentExamList';
import StudentExamPage from './StudentExamPage';
import StudentExamGreet from './StudentExamGreet';

const Stack = createNativeStackNavigator();

export default function ExamNavigator() {
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: '#8fb0ff' }}
      edges={['top']}
    >
      <StatusBar
        hidden={false}
        barStyle="light-content"
        backgroundColor="#0f172a"
        translucent={false}
      />

      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: '#ffffff',
          },
          statusBarHidden: false,
        }}
        initialRouteName="StudentExamList"
      >
        <Stack.Screen name="StudentExamList" component={StudentExamList} />
        <Stack.Screen name="StudentExamPage" component={StudentExamPage} />
        <Stack.Screen name="StudentExamGreet" component={StudentExamGreet} />
      </Stack.Navigator>
    </SafeAreaView>
  );
}
