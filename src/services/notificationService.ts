import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export type NotificationPayload = {
  screen?: string;
  targetScreen?: string;
  orderId?: string;
  [key: string]: unknown;
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android' || isRunningInExpoGo()) return;

  try {
    await Notifications.setNotificationChannelAsync('orders', {
      name: 'Pembaruan Pesanan',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 200, 150, 200],
      lightColor: '#EA580C',
    });
  } catch (error) {
    console.warn('Channel notifikasi Android tidak dapat dibuat:', error);
  }
}

export async function getNotificationPermissionStatus(): Promise<string> {
  if (Platform.OS === 'web') return 'unsupported';
  try {
    const perm = await Notifications.getPermissionsAsync();
    return perm.status;
  } catch {
    return 'undetermined';
  }
}

export async function ensureLocalNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  await ensureAndroidNotificationChannel();

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }
  return status === 'granted';
}

export async function sendOrderStatusNotification(params: {
  orderId: string;
  title: string;
  body: string;
}): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  try {
    const granted = await ensureLocalNotificationPermission();
    if (!granted) return null;

    return await Notifications.scheduleNotificationAsync({
      content: {
        title: params.title,
        body: params.body,
        sound: true,
        data: {
          screen: `/order/${params.orderId}`,
          orderId: params.orderId,
          source: 'order-status',
        } satisfies NotificationPayload,
      },
      trigger: null,
    });
  } catch (error) {
    console.warn('Gagal mengirim notifikasi status pesanan:', error);
    return null;
  }
}

export async function registerForPushNotifications(): Promise<string> {
  if (!Device.isDevice) {
    throw new Error(
      'Token push hanya dapat diperoleh melalui perangkat fisik, bukan simulator/emulator.'
    );
  }

  await ensureAndroidNotificationChannel();

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }
  if (status !== 'granted') {
    throw new Error(
      'Izin notifikasi belum diberikan. Aktifkan izin dari pengaturan perangkat.'
    );
  }

  const projectId =
    Constants.easConfig?.projectId ??
    (Constants.expoConfig?.extra?.eas?.projectId as string | undefined);

  if (!projectId) {
    throw new Error('EAS projectId belum ditemukan di app.json.');
  }

  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}

export async function clearAllNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}

export async function sendInstantNotification(): Promise<string> {
  const granted = await ensureLocalNotificationPermission();
  if (!granted) {
    throw new Error('Izin notifikasi belum diberikan. Aktifkan izin dari pengaturan perangkat.');
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Kafe Koding',
      body: 'Notifikasi lokal instan berhasil ditampilkan!',
      sound: true,
      data: { screen: '/(tabs)', source: 'local-instant' } satisfies NotificationPayload,
    },
    trigger: null,
  });
}

export async function scheduleDelayedNotification(seconds = 5): Promise<string> {
  const granted = await ensureLocalNotificationPermission();
  if (!granted) {
    throw new Error('Izin notifikasi belum diberikan. Aktifkan izin dari pengaturan perangkat.');
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Pengingat Kafe Koding',
      body: `Notifikasi terjadwal muncul setelah ${seconds} detik.`,
      sound: true,
      data: { screen: '/notifications', source: 'local-delayed' } satisfies NotificationPayload,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      repeats: false,
    },
  });
}

export async function scheduleDailyNotification(hour: number, minute: number): Promise<string> {
  const granted = await ensureLocalNotificationPermission();
  if (!granted) {
    throw new Error('Izin notifikasi belum diberikan. Aktifkan izin dari pengaturan perangkat.');
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Waktunya mampir ke Kafe Koding',
      body: 'Jangan lupa cek menu dan flash sale hari ini!',
      sound: true,
      data: { screen: '/(tabs)', source: 'daily-reminder' } satisfies NotificationPayload,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

export async function cancelNotification(notificationId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}
