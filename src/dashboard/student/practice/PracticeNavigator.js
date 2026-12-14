// src/dashboard/student/practice/PracticeNavigator.js
import React from "react";
import { View, StatusBar } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import PracticeTestList from "./PracticeTestList";
import PracticeAttemptPage from "./PracticeAttemptPage";
import PracticeMyResults from "./PracticeMyResults";
import { PG, practiceStyles as s } from "./practiceTheme";

const Stack = createNativeStackNavigator();

export default function PracticeNavigator() {
  return (
    <LinearGradient
      colors={PG.pageGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={s.flex1}
    >
      <StatusBar
        hidden={false}
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent
      />
      <View style={s.flex1}>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "transparent" },
          }}
          initialRouteName="PracticeTestList"
        >
          <Stack.Screen name="PracticeTestList" component={PracticeTestList} />
          <Stack.Screen name="PracticeAttemptPage" component={PracticeAttemptPage} />
          <Stack.Screen name="PracticeMyResults" component={PracticeMyResults} />
        </Stack.Navigator>
      </View>
    </LinearGradient>
  );
}