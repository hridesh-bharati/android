// App.js
import React, { useEffect, useRef } from 'react';
import { StatusBar, StyleSheet, Platform, View, LogBox } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Toast from 'react-native-toast-message';

import { AuthProvider } from './src/context/AuthContext';
import { NotificationProvider } from './src/context/NotificationContext';
import AppNavigator from './src/navigation/AppNavigator';

LogBox.ignoreLogs([
  'expo-notifications: Android Push notifications',
  'functionality provided by expo-notifications was removed from Expo Go',
]);

const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/* ============================================================
   NOTIFICATION HANDLER — Foreground popups
   ============================================================ */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

function MainApp() {
  const insets = useSafeAreaInsets();
  const notificationListener = useRef(null);
  const responseListener = useRef(null);

  useEffect(() => {
    let active = true;

    const initNotifications = async () => {
      if (Platform.OS !== 'android') return;

      try {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Default Notifications',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#0284c7',
          sound: 'default',
          lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
          bypassDnd: true,
        });
      } catch (err) {
        console.log('Channel setup skipped/error:', err?.message || err);
      }

      try {
        if (!Device.isDevice) return;
        const { status: existingStatus } =
          await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }

        if (active) {
          console.log('Notification Permission:', finalStatus);
        }
      } catch (err) {
        console.log('Permission check skipped/error:', err?.message || err);
      }

      if (isExpoGo) {
        console.log(
          'Expo Go detected: Remote push token requires a Development Build.'
        );
      }
    };

    initNotifications().catch((e) =>
      console.log('Notification init error:', e?.message || e)
    );

    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log('Notification received:', notification);
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        console.log('Notification tapped:', response);
        const data = response?.notification?.request?.content?.data;
        if (data?.route) {
          try {
            const { navigate } = require('./src/services/NavigationService');
            setTimeout(() => {
              if (typeof navigate === 'function') {
                navigate(data.route, data.routeParams);
              }
            }, 400);
          } catch (navErr) {
            console.log('Notification route error:', navErr);
          }
        }
      });

    return () => {
      active = false;
      notificationListener.current?.remove?.();
      responseListener.current?.remove?.();
    };
  }, []);

  return (
    <View
      style={[
        styles.container,
        {
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent={true}
      />
      <AppNavigator />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NotificationProvider>
          <MainApp />
          <View style={styles.toastLayer} pointerEvents="box-none">
            <Toast />
          </View>
        </NotificationProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  toastLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 20,
  },
});