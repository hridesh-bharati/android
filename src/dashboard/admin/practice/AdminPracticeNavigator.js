// src/dashboard/admin/practice/AdminPracticeNavigator.js
import React from "react";
import { View, StatusBar } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import AdminPracticeDashboard from "./AdminPracticeDashboard";
import AdminPracticeUpload from "./AdminPracticeUpload";
import AdminPracticeAssign from "./AdminPracticeAssign";
import AdminPracticeQuestionsManage from "./AdminPracticeQuestionsManage";
import AdminPracticeLive from "./AdminPracticeLive";
import AdminPracticeResults from "./AdminPracticeResults";
import { APG, apStyles as s } from "./adminPracticeTheme";

const Stack = createNativeStackNavigator();

export default function AdminPracticeNavigator() {
  return (
    <LinearGradient
      colors={APG.pageGradient}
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
          initialRouteName="AdminPracticeDashboard"
        >
          <Stack.Screen name="AdminPracticeDashboard" component={AdminPracticeDashboard} />
          <Stack.Screen name="AdminPracticeUpload" component={AdminPracticeUpload} />
          <Stack.Screen name="AdminPracticeAssign" component={AdminPracticeAssign} />
          <Stack.Screen name="AdminPracticeQuestionsManage" component={AdminPracticeQuestionsManage} />
          <Stack.Screen name="AdminPracticeLive" component={AdminPracticeLive} />
          <Stack.Screen name="AdminPracticeResults" component={AdminPracticeResults} />
        </Stack.Navigator>
      </View>
    </LinearGradient>
  );
}