import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { MarketplaceProvider } from '@/context/MarketplaceContext';
import { ThemeProvider, useAppTheme } from '@/context/ThemeContext';
import { AnimatedIntro } from '@/components/AnimatedIntro';
import type { NotificationPayload } from '@/services/notificationService';

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const { colors, isDark } = useAppTheme();
  const segments = useSegments();
  const router = useRouter();
  const [showIntro, setShowIntro] = useState(true);

  useEffect(() => {
    if (isLoading) return;

    const currentSegments = segments as string[];
    const inAuthGroup =
      currentSegments[0] === '(auth)' || currentSegments[0] === 'login';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login' as any);
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)' as any);
    }
  }, [session, isLoading, segments, router]);

  useEffect(() => {
    const routeFromPayload = (payload: NotificationPayload) => {
      if (payload.orderId) {
        router.push(`/order/${payload.orderId}` as any);
        return;
      }
      const destination = payload.screen ?? payload.targetScreen ?? '/(tabs)';
      if (
        destination.startsWith('/order/') ||
        destination === '/notifications' ||
        destination === '/(tabs)/orders' ||
        destination === '/(tabs)'
      ) {
        router.push(destination as any);
      } else {
        router.push('/(tabs)' as any);
      }
    };

    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const payload = response.notification.request.content
          .data as NotificationPayload;
        routeFromPayload(payload);
      });

    void Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response) {
          const payload = response.notification.request.content
            .data as NotificationPayload;
          routeFromPayload(payload);
        }
      })
      .catch(() => {});

    return () => {
      responseSubscription.remove();
    };
  }, [router]);

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.canvas }]}>
        <ActivityIndicator size="large" color={colors.brand} />
        <Text style={[styles.loadingText, { color: colors.textPrimary }]}>
          Menyiapkan Kafe Koding Marketplace...
        </Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.textPrimary,
          headerTitleStyle: { fontWeight: '700', fontSize: 16 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.canvas },
        }}
      >
        <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="restaurant/[id]"
          options={{ title: 'Detail Restoran', headerBackTitle: 'Kembali' }}
        />
        <Stack.Screen
          name="detail"
          options={{ title: 'Detail Menu', headerBackTitle: 'Kembali' }}
        />
        <Stack.Screen
          name="checkout"
          options={{ title: 'Checkout Pesanan', headerBackTitle: 'Kembali' }}
        />
        <Stack.Screen
          name="order-success"
          options={{ title: 'Pesanan Dibuat', headerBackVisible: false }}
        />
        <Stack.Screen
          name="order/[id]"
          options={{ title: 'Detail Pesanan', headerBackTitle: 'Pesanan' }}
        />
        <Stack.Screen
          name="addresses"
          options={{ title: 'Alamat Pengiriman', headerBackTitle: 'Kembali' }}
        />
        <Stack.Screen
          name="vouchers"
          options={{ title: 'Voucher & Promo', headerBackTitle: 'Kembali' }}
        />
        <Stack.Screen
          name="flash-sale"
          options={{ title: 'Flash Sale', headerBackTitle: 'Beranda' }}
        />
        <Stack.Screen
          name="notifications"
          options={{ title: 'Notifikasi Pesanan', headerBackTitle: 'Kembali' }}
        />
        <Stack.Screen
          name="settings"
          options={{ title: 'Pengaturan', headerBackTitle: 'Akun' }}
        />
        <Stack.Screen
          name="review-form"
          options={{ title: 'Tulis Ulasan', headerBackTitle: 'Pesanan' }}
        />
        <Stack.Screen
          name="camera"
          options={{ title: 'Kamera', headerBackTitle: 'Kembali' }}
        />
        <Stack.Screen
          name="admin/index"
          options={{ title: 'Dashboard Admin', headerBackTitle: 'Akun' }}
        />
        <Stack.Screen
          name="tools"
          options={{ title: 'Alat & Utilitas Perangkat', headerBackTitle: 'Akun' }}
        />
      </Stack>
      {showIntro && <AnimatedIntro onFinish={() => setShowIntro(false)} />}
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <MarketplaceProvider>
            <RootLayoutNav />
          </MarketplaceProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 14,
  },
});
