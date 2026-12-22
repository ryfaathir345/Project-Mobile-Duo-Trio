import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { isRunningInExpoGo } from "expo";
import Constants from "expo-constants";
import { Platform } from "react-native";

export type NotificationPayload = {
  screen?: string;
  targetScreen?: string;
  orderId?: string;
  missionId?: string;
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
  if (Platform.OS !== "android" || isRunningInExpoGo()) return;

  try {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Notifikasi Kafe Koding",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#D97706",
      sound: "default",
    });
  } catch (error) {
    console.warn("Channel notifikasi Android tidak dapat dibuat:", error);
  }
}

export async function ensureLocalNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;

  await ensureAndroidNotificationChannel();

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== "granted") {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }
  return status === "granted";
}

export async function sendOrderCheckoutNotification(params: {
  orderId: string;
  customerName: string;
  tableNumber: string;
  estimatedMinutes: number;
  itemsSummary?: string;
}): Promise<string | null> {
  const granted = await ensureLocalNotificationPermission();
  if (!granted) return null;

  const { orderId, customerName, tableNumber, estimatedMinutes, itemsSummary } = params;
  const detailText = itemsSummary ? ` (${itemsSummary})` : "";

  return Notifications.scheduleNotificationAsync({
    content: {
      title: `Pesanan ${orderId} Diterima ☕`,
      body: `Halo ${customerName}, meja ${tableNumber}${detailText}. Estimasi penyajian ±${estimatedMinutes} menit.`,
      sound: true,
      data: {
        screen: "/missions",
        orderId,
        estimatedMinutes,
        source: "order-checkout",
      } satisfies NotificationPayload,
    },
    trigger: null,
  });
}

export async function sendInstantNotification() {
  const granted = await ensureLocalNotificationPermission();
  if (!granted) {
    throw new Error("Izin notifikasi belum diberikan. Aktifkan izin dari pengaturan perangkat.");
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Kafe Koding ☕",
      body: "Notifikasi lokal berhasil ditampilkan!",
      sound: true,
      data: { screen: "/", source: "local-instant" } satisfies NotificationPayload,
    },
    trigger: null,
  });
}

export async function scheduleDelayedNotification(seconds = 10) {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Pengingat Kafe Koding",
      body: `Pengingat lokal setelah ${seconds} detik.`,
      sound: true,
      data: { screen: "/notifications", source: "local-delayed" } satisfies NotificationPayload,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, repeats: false },
  });
}

export async function scheduleDailyNotification(hour: number, minute: number) {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Waktunya mampir ke Kafe Koding ☕",
      body: "Jangan lupa cek menu dan promo hari ini!",
      sound: true,
      data: { screen: "/", source: "daily-reminder" } satisfies NotificationPayload,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

export async function cancelNotification(notificationId: string) {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

export async function clearAllNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}

export async function registerForPushNotifications(): Promise<string> {
  if (!Device.isDevice) {
    throw new Error("Token push hanya dapat diperoleh melalui perangkat fisik, bukan simulator/emulator.");
  }

  await ensureAndroidNotificationChannel();

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== "granted") {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }
  if (status !== "granted") {
    throw new Error("Izin notifikasi belum diberikan. Aktifkan izin dari pengaturan perangkat.");
  }

  const projectId =
    Constants.easConfig?.projectId ??
    (Constants.expoConfig?.extra?.eas?.projectId as string | undefined);

  if (!projectId) {
    throw new Error("EAS projectId belum ditemukan. Tambahkan projectId pada app.json/app.config sebelum mengambil token push.");
  }

  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}
