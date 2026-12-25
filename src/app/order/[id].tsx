import React from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import {
  ORDER_STATUS_LABELS,
  useMarketplace,
} from '@/context/MarketplaceContext';
import { OrderStatusBadge } from '@/components/MarketplaceUI';
import { formatRupiah } from '@/lib/pricing';
import { formatRelativeDateTime } from '@/lib/time';

const PAYMENT_LABELS: Record<string, string> = {
  qris: 'QRIS',
  ewallet: 'E-Wallet',
  bank_transfer: 'Transfer Bank',
  cod: 'Bayar di Tempat (COD)',
};

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    orders,
    updateOrderStatus,
    reorderFromOrder,
    getUserReviewForOrderItem,
  } = useMarketplace();

  const order = orders.find((o) => o.id === id);

  if (!order) {
    return (
      <View style={[styles.center, { backgroundColor: colors.canvas }]}>
        <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
          Pesanan tidak ditemukan
        </Text>
        <TouchableOpacity
          onPress={() => router.replace('/(tabs)/orders' as any)}
          style={[styles.btn, { backgroundColor: colors.brand }]}
        >
          <Text style={{ color: '#fff', fontWeight: '700' }}>Lihat Semua Pesanan</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleCancel = () => {
    Alert.alert(
      'Batalkan Pesanan?',
      'Pesanan yang belum dikonfirmasi restoran masih dapat dibatalkan.',
      [
        { text: 'Tidak', style: 'cancel' },
        {
          text: 'Batalkan Pesanan',
          style: 'destructive',
          onPress: async () => {
            const res = await updateOrderStatus(
              order.id,
              'cancelled',
              'customer',
              'Dibatalkan oleh pelanggan.'
            );
            if (!res.ok) {
              Alert.alert('Gagal', res.error ?? 'Pesanan tidak dapat dibatalkan.');
            }
          },
        },
      ]
    );
  };

  const handleReorder = () => {
    const res = reorderFromOrder(order);
    if (res.ok) {
      router.push('/checkout' as any);
    } else {
      Alert.alert('Tidak Dapat Memesan Ulang', res.message ?? 'Restoran tutup atau stok habis.');
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: 40 }}
    >
      {/* Status Summary */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.topRow}>
          <View>
            <Text style={[styles.code, { color: colors.textMuted }]}>{order.id}</Text>
            <Text style={[styles.restName, { color: colors.textPrimary }]}>
              {order.restaurantName}
            </Text>
          </View>
          <OrderStatusBadge status={order.status} />
        </View>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          Dibuat: {formatRelativeDateTime(order.createdAt)} · Estimasi ±
          {order.estimatedMinutes} menit
        </Text>
      </View>

      {/* Timeline Status */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Riwayat Status Pesanan
        </Text>
        <View style={{ gap: 10, marginTop: 6 }}>
          {order.statusHistory
            .slice()
            .reverse()
            .map((ev, idx) => (
              <View key={`${ev.timestamp}-${idx}`} style={styles.timelineRow}>
                <View
                  style={[
                    styles.timelineDot,
                    { backgroundColor: idx === 0 ? colors.brand : colors.borderProminent },
                  ]}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.timelineTitle, { color: colors.textPrimary }]}>
                    {ORDER_STATUS_LABELS[ev.status]}
                  </Text>
                  <Text style={[styles.timelineNote, { color: colors.textSecondary }]}>
                    {ev.note}
                  </Text>
                  <Text style={[styles.timelineTime, { color: colors.textMuted }]}>
                    {formatRelativeDateTime(ev.timestamp)}
                  </Text>
                </View>
              </View>
            ))}
        </View>
      </View>

      {/* Alamat Pengiriman */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Alamat Pengiriman
        </Text>
        <Text style={[styles.boldText, { color: colors.textPrimary }]}>
          {order.deliveryAddress.label} ({order.deliveryAddress.area})
        </Text>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          {order.deliveryAddress.fullAddress}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]}>
          {order.customerName} · {order.customerPhone} · Jarak ±{order.distanceKm.toFixed(1)} km
        </Text>
      </View>

      {/* Daftar Item + Tombol Ulasan */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Rincian Item ({order.items.length})
        </Text>
        {order.items.map((item, idx) => {
          const existingRev = getUserReviewForOrderItem(order.id, item.menuItemId);
          return (
            <View
              key={`${item.menuItemId}-${idx}`}
              style={[
                styles.itemBlock,
                idx > 0 && { borderTopWidth: 1, borderTopColor: colors.borderSubtle },
              ]}
            >
              <View style={styles.itemRow}>
                <Image source={{ uri: item.imageUri }} style={styles.itemImg} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.boldText, { color: colors.textPrimary }]}>
                    {item.qty}x {item.name}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textSecondary }]}>
                    {formatRupiah(item.unitPrice)} / porsi
                  </Text>
                  {item.note ? (
                    <Text style={[styles.meta, { color: colors.textMuted }]}>
                      Catatan: {item.note}
                    </Text>
                  ) : null}
                </View>
                <Text style={[styles.itemTotal, { color: colors.brand }]}>
                  {formatRupiah(item.unitPrice * item.qty)}
                </Text>
              </View>

              {order.status === 'completed' && (
                <TouchableOpacity
                  onPress={() =>
                    router.push({
                      pathname: '/review-form',
                      params: {
                        orderId: order.id,
                        menuItemId: item.menuItemId,
                        restaurantId: order.restaurantId,
                        itemName: item.name,
                        reviewId: existingRev?.id ?? '',
                      },
                    } as any)
                  }
                  style={[
                    styles.reviewBtn,
                    {
                      backgroundColor: existingRev
                        ? colors.surfaceSubtle
                        : colors.brandSubtle,
                      borderColor: existingRev ? colors.border : colors.brandBorder,
                    },
                  ]}
                >
                  <Ionicons
                    name={existingRev ? 'create-outline' : 'star-outline'}
                    size={14}
                    color={existingRev ? colors.textSecondary : colors.brand}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: existingRev ? colors.textSecondary : colors.brand,
                    }}
                  >
                    {existingRev
                      ? `Ulasanmu: ${existingRev.rating}★ (Edit/Hapus)`
                      : 'Beri Rating & Ulasan'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}
        {order.orderNote ? (
          <Text style={[styles.meta, { color: colors.textMuted, marginTop: 6 }]}>
            Catatan pesanan: {order.orderNote}
          </Text>
        ) : null}
      </View>

      {/* Rincian Pembayaran */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Rincian Pembayaran
        </Text>
        <View style={styles.costRow}>
          <Text style={[styles.costLabel, { color: colors.textSecondary }]}>Metode</Text>
          <Text style={[styles.costVal, { color: colors.textPrimary }]}>
            {PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}
          </Text>
        </View>
        <View style={styles.costRow}>
          <Text style={[styles.costLabel, { color: colors.textSecondary }]}>
            Subtotal makanan
          </Text>
          <Text style={[styles.costVal, { color: colors.textPrimary }]}>
            {formatRupiah(order.subtotalEffective)}
          </Text>
        </View>
        <View style={styles.costRow}>
          <Text style={[styles.costLabel, { color: colors.textSecondary }]}>
            Ongkir estimasi
          </Text>
          <Text style={[styles.costVal, { color: colors.textPrimary }]}>
            {formatRupiah(order.shippingFee)}
          </Text>
        </View>
        <View style={styles.costRow}>
          <Text style={[styles.costLabel, { color: colors.textSecondary }]}>
            Biaya layanan
          </Text>
          <Text style={[styles.costVal, { color: colors.textPrimary }]}>
            {formatRupiah(order.serviceFee)}
          </Text>
        </View>
        {order.voucherDiscount + order.shippingDiscount > 0 && (
          <View style={styles.costRow}>
            <Text style={[styles.costLabel, { color: colors.success }]}>
              Voucher ({order.voucherCode})
            </Text>
            <Text style={[styles.costVal, { color: colors.success }]}>
              -{formatRupiah(order.voucherDiscount + order.shippingDiscount)}
            </Text>
          </View>
        )}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.costRow}>
          <Text style={[styles.totalLabel, { color: colors.textPrimary }]}>Total</Text>
          <Text style={[styles.totalVal, { color: colors.brand }]}>
            {formatRupiah(order.totalPayment)}
          </Text>
        </View>
      </View>

      {/* Tombol Aksi */}
      {order.status === 'pending_confirmation' && (
        <TouchableOpacity
          onPress={handleCancel}
          style={[
            styles.outlineAction,
            { borderColor: colors.dangerBorder, backgroundColor: colors.dangerBg },
          ]}
        >
          <Text style={{ color: colors.danger, fontSize: 13, fontWeight: '700' }}>
            Batalkan Pesanan
          </Text>
        </TouchableOpacity>
      )}

      {(order.status === 'completed' || order.status === 'cancelled') && (
        <TouchableOpacity
          onPress={handleReorder}
          style={[styles.primaryAction, { backgroundColor: colors.brand }]}
        >
          <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>
            Pesan Ulang Menu Ini
          </Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  btn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 },
  card: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 6 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  code: { fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
  restName: { fontSize: 16, fontWeight: '800', marginTop: 1 },
  meta: { fontSize: 12, lineHeight: 17 },
  boldText: { fontSize: 13, fontWeight: '700' },
  sectionTitle: { fontSize: 14, fontWeight: '800', marginBottom: 4 },
  timelineRow: { flexDirection: 'row', gap: 10 },
  timelineDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  timelineTitle: { fontSize: 13, fontWeight: '700' },
  timelineNote: { fontSize: 12, lineHeight: 17 },
  timelineTime: { fontSize: 10, marginTop: 2 },
  itemBlock: { paddingVertical: 10, gap: 8 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemImg: { width: 48, height: 48, borderRadius: 8 },
  itemTotal: { fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  reviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  costRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  costLabel: { fontSize: 12 },
  costVal: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  divider: { height: 1, marginVertical: 6 },
  totalLabel: { fontSize: 14, fontWeight: '800' },
  totalVal: { fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  outlineAction: {
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  primaryAction: { paddingVertical: 13, borderRadius: 10, alignItems: 'center' },
});
