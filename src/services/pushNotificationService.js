// src/services/pushNotificationService.js
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/* ============================================================
   CONFIGURE FOREGROUND NOTIFICATION HANDLER (WhatsApp/IG style)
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

/* ============================================================
   REQUEST PERMISSION + GET PUSH TOKEN
   ============================================================ */
export const registerForPushNotificationsAsync = async (userId) => {
  let token = null;

  try {
    if (Platform.OS === 'android') {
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
      } catch (channelError) {
        console.log('⚠️ Channel setup skipped:', channelError?.message || channelError);
      }
    }

    if (!Device.isDevice) {
      console.log('⚠️ Must use physical device for Push Notifications');
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('❌ Push notification permission not granted');
      return null;
    }

    if (isExpoGo) {
      console.log(
        'ℹ️ Running in Expo Go: Remote push token requires a Development Build.'
      );
      return null;
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ||
      Constants?.easConfig?.projectId;

    const tokenData = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    token = tokenData.data;

    if (userId && token) {
      await setDoc(
        doc(db, 'users', userId),
        {
          expoPushToken: token,
          platform: Platform.OS,
          pushTokenUpdatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    console.log('❌ Push notification registration error:', error?.message || error);
  }

  return token;
};

/* ============================================================
   SEND REMOTE EXPO PUSH NOTIFICATION TO TARGET DEVICE
   ============================================================ */
export const sendExpoPushNotification = async ({
  expoPushToken,
  title,
  body,
  data = {},
}) => {
  if (!expoPushToken || !expoPushToken.startsWith('ExponentPushToken')) {
    return null;
  }

  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: expoPushToken,
        sound: 'default',
        title,
        body,
        data,
        priority: 'high',
        channelId: 'default',
      }),
    });

    return await response.json();
  } catch (error) {
    console.log('❌ Expo push send error:', error?.message || error);
    return null;
  }
};

/* ============================================================
   SEND LOCAL PUSH NOTIFICATION (Instant banner/alert)
   ============================================================ */
export const sendLocalNotification = async (title, body, data = {}) => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: 'default',
        badge: 1,
      },
      trigger: null,
    });
  } catch (error) {
    console.log('Local notification error:', error?.message || error);
  }
};

/* ============================================================
   SET BADGE COUNT
   ============================================================ */
export const setBadgeCount = async (count) => {
  try {
    await Notifications.setBadgeCountAsync(Math.max(0, Number(count) || 0));
  } catch (error) {
    console.log('Badge error:', error?.message || error);
  }
};

/* ============================================================
   LISTENERS SETUP
   ============================================================ */
export const setupNotificationListeners = (onNotificationReceived) => {
  const foregroundSub = Notifications.addNotificationReceivedListener(
    (notification) => {
      if (onNotificationReceived) {
        onNotificationReceived(notification);
      }
    }
  );

  const responseSub = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      const content = response?.notification?.request?.content;
      let data = null;

      if (content?.data && typeof content.data === 'object') {
        data = content.data;
      } else if (content?.dataString) {
        try {
          data = JSON.parse(content.dataString);
        } catch (e) {
          console.log('Error parsing dataString:', e);
        }
      }

      if (data?.route) {
        try {
          const { navigate } = require('./NavigationService');
          setTimeout(() => {
            if (typeof navigate === 'function') {
              navigate(data.route, data.routeParams);
            }
          }, 400);
        } catch (err) {
          console.log('Navigation error:', err);
        }
      }
    }
  );

  return () => {
    foregroundSub?.remove?.();
    responseSub?.remove?.();
  };
};

/* ============================================================
   CANCEL ALL NOTIFICATIONS
   ============================================================ */
export const cancelAllNotifications = async () => {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.dismissAllNotificationsAsync();
  } catch (error) {
    console.log('Cancel notifications error:', error?.message || error);
  }
};