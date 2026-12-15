// App.js
import React, { useEffect, useRef, useContext } from 'react';
import { StatusBar, StyleSheet, Platform, View, Text, LogBox } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Toast from 'react-native-toast-message';

import { AuthProvider, AuthContext } from './src/context/AuthContext';
import { NotificationProvider } from './src/context/NotificationContext';
import AppNavigator from './src/navigation/AppNavigator';
import { registerForPushNotificationsAsync } from './src/services/pushNotificationService';

LogBox.ignoreLogs([
  'expo-notifications: Android Push notifications',
  'functionality provided by expo-notifications was removed from Expo Go',
]);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const TOAST_VARIANTS = {
  success: {
    bg: '#ECFDF5',
    border: '#10B981',
    iconBg: '#10B981',
    icon: 'check-circle',
    titleColor: '#065F46',
    msgColor: '#047857',
  },
  info: {
    bg: '#E0F2FE',
    border: '#0284C7',
    iconBg: '#0284C7',
    icon: 'info',
    titleColor: '#075985',
    msgColor: '#0369A1',
  },
  error: {
    bg: '#FEF2F2',
    border: '#EF4444',
    iconBg: '#EF4444',
    icon: 'error',
    titleColor: '#991B1B',
    msgColor: '#B91C1C',
  },
};

function ColorfulToastCard({ variantKey, text1, text2 }) {
  const v = TOAST_VARIANTS[variantKey] || TOAST_VARIANTS.info;
  return (
    <View
      style={[
        styles.toastCard,
        { backgroundColor: v.bg, borderLeftColor: v.border },
      ]}
    >
      <View style={[styles.toastIconBadge, { backgroundColor: v.iconBg }]}>
        <MaterialIcons name={v.icon} size={18} color="#FFFFFF" />
      </View>
      <View style={styles.toastTextWrap}>
        {text1 ? (
          <Text style={[styles.toastTitle, { color: v.titleColor }]} numberOfLines={1}>
            {text1}
          </Text>
        ) : null}
        {text2 ? (
          <Text style={[styles.toastMsg, { color: v.msgColor }]} numberOfLines={2}>
            {text2}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const toastConfig = {
  success: (props) => <ColorfulToastCard variantKey="success" {...props} />,
  info: (props) => <ColorfulToastCard variantKey="info" {...props} />,
  error: (props) => <ColorfulToastCard variantKey="error" {...props} />,
};

function MainApp() {
  const insets = useSafeAreaInsets();
  const notificationListener = useRef(null);
  const responseListener = useRef(null);
  const { user } = useContext(AuthContext) || {};

  useEffect(() => {
    if (user?.uid) {
      registerForPushNotificationsAsync(user.uid)
        .then((token) => {
          if (token) console.log('✅ Push token saved:', token);
        })
        .catch((e) => console.log('Push token error:', e?.message || e));
    }
  }, [user?.uid]);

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
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent={true}
      />
      <AppNavigator />
      <View
        style={[
          styles.toastLayer,
          { top: (insets.top || StatusBar.currentHeight || 24) + 6 },
        ]}
        pointerEvents="box-none"
      >
        <Toast config={toastConfig} topOffset={0} />
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NotificationProvider>
          <MainApp />
        </NotificationProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  toastLayer: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 99999,
    elevation: 999,
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: 14,
    borderLeftWidth: 5,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    gap: 10,
  },
  toastIconBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastTextWrap: {
    flex: 1,
  },
  toastTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  toastMsg: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 1,
  },
});