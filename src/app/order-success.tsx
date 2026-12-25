import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import { useMarketplace } from '@/context/MarketplaceContext';
import { formatRupiah } from '@/lib/pricing';

export default function OrderSuccessScreen() {
  const router = useRouter();
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { colors } = useAppTheme();
  const { orders } = useMarketplace();

  const order = orders.find((o) => o.id === orderId);

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.successBg, borderColor: colors.successBorder },
        ]}
      >
        <Ionicons name="checkmark" size={40} color={colors.success} />
      </View>

      <Text style={[styles.title, { color: colors.textPrimary }]}>
        Pesanan Berhasil Dibuat
      </Text>
      <Text style={[styles.sub, { color: colors.textSecondary }]}>
        Notifikasi status pesanan telah tercatat. Pantau perkembangan pesananmu di
        halaman Detail Pesanan.
      </Text>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.orderCode, { color: colors.textPrimary }]}>
          {order?.id ?? orderId}
        </Text>
        {order && (
          <>
            <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
            <View style={styles.row}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Restoran</Text>
              <Text style={[styles.val, { color: colors.textPrimary }]}>
                {order.restaurantName}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Pengiriman</Text>
              <Text style={[styles.val, { color: colors.textPrimary }]}>
                {order.deliveryAddress.label}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Total Bayar</Text>
              <Text style={[styles.total, { color: colors.brand }]}>
                {formatRupiah(order.totalPayment)}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Estimasi</Text>
              <Text style={[styles.val, { color: colors.textPrimary }]}>
                ±{order.estimatedMinutes} menit
              </Text>
            </View>
          </>
        )}
      </View>

      <TouchableOpacity
        onPress={() =>
          router.replace(`/order/${order?.id ?? orderId}` as any)
        }
        style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
      >
        <Text style={styles.primaryBtnText}>Lacak Detail Pesanan</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => router.replace('/(tabs)' as any)}
        style={[styles.secondaryBtn, { borderColor: colors.borderProminent }]}
      >
        <Text style={[styles.secondaryBtnText, { color: colors.textPrimary }]}>
          Kembali ke Beranda
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: { fontSize: 21, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: 13, textAlign: 'center', lineHeight: 19, maxWidth: 320 },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginVertical: 10,
    gap: 8,
  },
  orderCode: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  divider: { height: 1, marginVertical: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 12 },
  val: { fontSize: 12, fontWeight: '700' },
  total: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  primaryBtn: {
    width: '100%',
    maxWidth: 400,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  secondaryBtn: {
    width: '100%',
    maxWidth: 400,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '700' },
});
