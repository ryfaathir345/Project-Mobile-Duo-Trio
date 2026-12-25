import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAppTheme } from '@/context/ThemeContext';
import { useMarketplace } from '@/context/MarketplaceContext';
import { OrderStatusBadge } from '@/components/MarketplaceUI';
import { formatRupiah } from '@/lib/pricing';
import { formatRelativeDateTime } from '@/lib/time';
import type { Order } from '@/types/marketplace';

type OrderTab = 'active' | 'completed' | 'cancelled';

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useAppTheme();
  const { userOrders, reorderFromOrder } = useMarketplace();
  const [tab, setTab] = useState<OrderTab>('active');

  const filtered = useMemo(() => {
    if (tab === 'active') {
      return userOrders.filter(
        (o) => o.status !== 'completed' && o.status !== 'cancelled'
      );
    }
    if (tab === 'completed') {
      return userOrders.filter((o) => o.status === 'completed');
    }
    return userOrders.filter((o) => o.status === 'cancelled');
  }, [tab, userOrders]);

  const handleReorder = (order: Order) => {
    const res = reorderFromOrder(order);
    if (res.ok) {
      router.push('/checkout' as any);
    } else {
      Alert.alert('Tidak Dapat Memesan Ulang', res.message ?? 'Coba beberapa saat lagi.');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas, paddingTop: insets.top }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Pesanan & Riwayat
        </Text>

        <View style={styles.tabRow}>
          {(
            [
              { id: 'active', label: 'Aktif' },
              { id: 'completed', label: 'Selesai' },
              { id: 'cancelled', label: 'Dibatalkan' },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                onPress={() => setTab(t.id)}
                style={[
                  styles.tabBtn,
                  {
                    backgroundColor: active ? colors.brand : colors.surfaceSubtle,
                    borderColor: active ? colors.brand : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: active ? '#ffffff' : colors.textSecondary },
                  ]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
      >
        {filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="receipt-outline" size={44} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Belum Ada Pesanan
            </Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              {tab === 'active'
                ? 'Pesanan yang sedang berjalan akan tampil dan diperbarui secara langsung di sini.'
                : tab === 'completed'
                ? 'Riwayat transaksi selesai akan tersimpan di sini.'
                : 'Tidak ada pesanan yang dibatalkan.'}
            </Text>
            {tab === 'active' && (
              <TouchableOpacity
                onPress={() => router.push('/(tabs)' as any)}
                style={[styles.ctaBtn, { backgroundColor: colors.brand }]}
              >
                <Text style={styles.ctaBtnText}>Pesan Makanan Sekarang</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          filtered.map((order) => (
            <TouchableOpacity
              key={order.id}
              activeOpacity={0.88}
              onPress={() => router.push(`/order/${order.id}` as any)}
              style={[
                styles.orderCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.orderId, { color: colors.textMuted }]}>
                    {order.id}
                  </Text>
                  <Text
                    style={[styles.restName, { color: colors.textPrimary }]}
                    numberOfLines={1}
                  >
                    {order.restaurantName}
                  </Text>
                </View>
                <OrderStatusBadge status={order.status} />
              </View>

              <Text style={[styles.timeText, { color: colors.textMuted }]}>
                {formatRelativeDateTime(order.createdAt)}
              </Text>

              <View
                style={[
                  styles.itemsPreview,
                  { borderColor: colors.borderSubtle },
                ]}
              >
                {order.items[0] && (
                  <Image
                    source={{ uri: order.items[0].imageUri }}
                    style={styles.thumb}
                  />
                )}
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.itemSummary, { color: colors.textPrimary }]}
                    numberOfLines={2}
                  >
                    {order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                  </Text>
                  <Text style={[styles.totalText, { color: colors.brand }]}>
                    Total {formatRupiah(order.totalPayment)}
                  </Text>
                </View>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  onPress={() => router.push(`/order/${order.id}` as any)}
                  style={[
                    styles.outlineBtn,
                    { borderColor: colors.borderProminent },
                  ]}
                >
                  <Text style={[styles.outlineBtnText, { color: colors.textPrimary }]}>
                    Detail Pesanan
                  </Text>
                </TouchableOpacity>

                {order.status === 'completed' && (
                  <TouchableOpacity
                    onPress={() => router.push(`/order/${order.id}` as any)}
                    style={[styles.outlineBtn, { borderColor: colors.brand }]}
                  >
                    <Text style={[styles.outlineBtnText, { color: colors.brand }]}>
                      Beri Ulasan
                    </Text>
                  </TouchableOpacity>
                )}

                {(order.status === 'completed' || order.status === 'cancelled') && (
                  <TouchableOpacity
                    onPress={() => handleReorder(order)}
                    style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
                  >
                    <Text style={styles.primaryBtnText}>Pesan Lagi</Text>
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  title: { fontSize: 18, fontWeight: '800' },
  tabRow: { flexDirection: 'row', gap: 8 },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
  },
  tabText: { fontSize: 12, fontWeight: '700' },
  orderCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  orderId: { fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
  restName: { fontSize: 15, fontWeight: '800', marginTop: 1 },
  timeText: { fontSize: 11 },
  itemsPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  thumb: { width: 48, height: 48, borderRadius: 8 },
  itemSummary: { fontSize: 12, lineHeight: 17 },
  totalText: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  outlineBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  outlineBtnText: { fontSize: 12, fontWeight: '700' },
  primaryBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  emptyBox: { alignItems: 'center', paddingVertical: 64, paddingHorizontal: 24, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginTop: 6 },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  ctaBtn: { marginTop: 12, paddingHorizontal: 20, paddingVertical: 11, borderRadius: 10 },
  ctaBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
});
