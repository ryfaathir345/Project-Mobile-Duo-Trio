import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { CoffeeTheme } from '../constants/theme';
import * as Notifications from 'expo-notifications';
import type { NotificationPayload } from '../services/notificationService';

// ============================================================================
// CODELAB 4: Penjaga Gerbang (AuthContext & Route Guard Navigation)
// Mengamankan rute aplikasi dengan useSegments() dan sesi Supabase terenkripsi
// ============================================================================

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    // 1. Loading Shield: Hindari pengalihan prematur saat sesi sedang dihidrasi
    if (isLoading) return;

    // Periksa apakah rute saat ini berada dalam grup (auth)
    const currentSegments = segments as string[];
    const inAuthGroup = currentSegments[0] === '(auth)' || currentSegments[0] === 'login';

    // 2. Navigation Guard Rules (Modul 4 Hal. 22-24)
    if (!session && !inAuthGroup) {
      // User belum terautentikasi dan mencoba akses area privat -> Arahkan ke Login
      router.replace('/(auth)/login' as any);
    } else if (session && inAuthGroup) {
      // User sudah login dan masih di layar login -> Arahkan ke Markas Utama /
      router.replace('/' as any);
    }
  }, [session, isLoading, segments, router]);

  // Modul 6: route payload dari notifikasi untuk foreground, background, dan cold-start.
  useEffect(() => {
    const routeToMissionScreen = (payload: NotificationPayload) => {
      const destination = payload.screen ?? payload.targetScreen ?? "/";
      const allowedRoutes = ["/", "/missions", "/notifications", "/vault"];
      const safeDestination = allowedRoutes.includes(destination) ? destination : "/";
      router.push(safeDestination as any);
    };

    const responseSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const payload = response.notification.request.content.data as NotificationPayload;
      routeToMissionScreen(payload);
    });

    const receivedSubscription = Notifications.addNotificationReceivedListener((notification) => {
      // Foreground arrival: notification is surfaced by setNotificationHandler.
      // Payload routing occurs when the user taps the notification.
      console.log("Notifikasi diterima saat foreground:", notification.request.content.data);
    });

    void Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) {
        const payload = response.notification.request.content.data as NotificationPayload;
        routeToMissionScreen(payload);
      }
    }).catch((error) => console.warn("Gagal membaca cold-start notification:", error));

    return () => {
      responseSubscription.remove();
      receivedSubscription.remove();
    };
  }, [router]);

  // Tampilkan layar loading halus untuk menghilangkan flicker tata letak
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={CoffeeTheme.colors.brand} />
        <Text style={styles.loadingText}>Memeriksa Sesi Kafe Koding...</Text>
        <Text style={styles.loadingSubtext}>Penyimpanan Terenkripsi Hardware (SecureStore)</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#ffffff',
          },
          headerTintColor: CoffeeTheme.colors.textPrimary,
          headerTitleStyle: {
            fontWeight: '700',
            fontSize: 17,
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: CoffeeTheme.colors.canvas,
          },
        }}
      >
        {/* Screen Autentikasi */}
        <Stack.Screen
          name="(auth)/login"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="login"
          options={{
            headerShown: false,
          }}
        />

        {/* Screen 1: Halaman Utama (Katalog Menu Kafe Koding) */}
        <Stack.Screen
          name="index"
          options={{
            title: 'Kafe Koding',
            headerTitleAlign: 'center',
          }}
        />

        {/* Screen: Tugas & Pesanan Cloud Database */}
        <Stack.Screen
          name="missions"
          options={{
            title: 'Pesanan & Tugas Cloud',
            headerTitleAlign: 'center',
            headerStyle: { backgroundColor: '#ffffff' },
            headerTintColor: CoffeeTheme.colors.textPrimary,
          }}
        />

        {/* Screen: Hardware Encrypted Vault Demo */}
        <Stack.Screen
          name="vault"
          options={{
            title: 'Brankas Kredensial',
            headerTitleAlign: 'center',
            headerStyle: { backgroundColor: '#ffffff' },
            headerTintColor: CoffeeTheme.colors.textPrimary,
          }}
        />

        <Stack.Screen
          name="notifications"
          options={{
            title: 'Pusat Notifikasi',
            headerTitleAlign: 'center',
          }}
        />

        {/* Screen 2: Halaman Detail Menu */}
        <Stack.Screen
          name="detail"
          options={{
            title: 'Detail Menu',
            headerTitleAlign: 'center',
            headerBackTitle: 'Menu',
          }}
        />

        {/* Screen 3: Halaman Konfirmasi Pesanan / Checkout */}
        <Stack.Screen
          name="checkout"
          options={{
            title: 'Konfirmasi Pesanan',
            headerTitleAlign: 'center',
            headerBackTitle: 'Kembali',
          }}
        />

        {/* Screen 4: Halaman Order Success */}
        <Stack.Screen
          name="order-success"
          options={{
            title: 'Pesanan Diterima',
            headerTitleAlign: 'center',
            headerBackVisible: false,
          }}
        />

        {/* Screen Demo Feedback */}
        <Stack.Screen
          name="feedback-list"
          options={{
            title: 'Ulasan & Feedback',
            headerTitleAlign: 'center',
          }}
        />

        {/* Screen Demo Tema Dark Mode */}
        <Stack.Screen
          name="codelab1"
          options={{
            title: 'Demo Tema Dark Mode',
            headerTitleAlign: 'center',
          }}
        />

        {/* Screen Filter Hitam Putih */}
        <Stack.Screen
          name="filter"
          options={{
            title: 'Filter Hitam Putih',
            headerTitleAlign: 'center',
          }}
        />

        {/* Modul 5: Native Device Access Hub & Codelabs */}
        <Stack.Screen
          name="device-access"
          options={{
            title: 'Akses Perangkat',
            headerTitleAlign: 'center',
          }}
        />
        <Stack.Screen
          name="location"
          options={{
            title: 'Location / GPS',
            headerTitleAlign: 'center',
          }}
        />
        <Stack.Screen
          name="document"
          options={{
            title: 'Document Picker',
            headerTitleAlign: 'center',
          }}
        />
        <Stack.Screen
          name="camera"
          options={{
            title: 'Camera Access',
            headerTitleAlign: 'center',
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: CoffeeTheme.colors.canvas,
  },
  loadingText: {
    color: CoffeeTheme.colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 16,
  },
  loadingSubtext: {
    color: CoffeeTheme.colors.textSecondary,
    fontSize: 12,
    marginTop: 6,
  },
});
