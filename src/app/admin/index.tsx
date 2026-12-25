import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import {
  getOrderOverdueMinutes,
  isOrderOverdue,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TRANSITIONS,
  useMarketplace,
} from '@/context/MarketplaceContext';
import { OrderStatusBadge } from '@/components/MarketplaceUI';
import { formatRupiah } from '@/lib/pricing';
import { formatRelativeDateTime } from '@/lib/time';
import type { OrderStatus } from '@/types/marketplace';

type AdminFilter = 'all' | 'overdue' | OrderStatus;

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { isAdmin } = useAuth();
  const { now, orders, updateOrderStatus } = useMarketplace();
  const [filter, setFilter] = useState<AdminFilter>('all');

  const stats = useMemo(() => {
    const pending = orders.filter((o) => o.status === 'pending_confirmation').length;
    const processing = orders.filter(
      (o) =>
        o.status === 'accepted' ||
        o.status === 'preparing' ||
        o.status === 'delivering'
    ).length;
    const completed = orders.filter((o) => o.status === 'completed').length;
    const cancelled = orders.filter((o) => o.status === 'cancelled').length;
    const overdue = orders.filter((o) => isOrderOverdue(o, now)).length;
    return { total: orders.length, pending, processing, completed, cancelled, overdue };
  }, [now, orders]);

  const filtered = useMemo(() => {
    if (filter === 'all') return orders;
    if (filter === 'overdue') return orders.filter((o) => isOrderOverdue(o, now));
    return orders.filter((o) => o.status === filter);
  }, [filter, now, orders]);

  // Proteksi RBAC di sisi route: pengguna biasa tidak boleh membuka dashboard admin
  if (!isAdmin) {
    return (
      <View style={[styles.deniedWrap, { backgroundColor: colors.canvas }]}>
        <Ionicons name="lock-closed-outline" size={48} color={colors.danger} />
        <Text style={[styles.deniedTitle, { color: colors.textPrimary }]}>
          Akses Ditolak
        </Text>
        <Text style={[styles.deniedSub, { color: colors.textSecondary }]}>
          Halaman Dashboard Admin hanya dapat diakses oleh akun dengan role admin.
        </Text>
        <TouchableOpacity
          onPress={() => router.replace('/(tabs)' as any)}
          style={[styles.backBtn, { backgroundColor: colors.brand }]}
        >
          <Text style={{ color: '#fff', fontWeight: '700' }}>Kembali ke Beranda</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleTransition = (orderId: string, nextStatus: OrderStatus) => {
    Alert.alert(
      'Konfirmasi Perubahan Status',
      `Ubah status pesanan ${orderId} menjadi "${ORDER_STATUS_LABELS[nextStatus]}"? Notifikasi otomatis akan dikirim ke pelanggan.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Perbarui Status',
          onPress: async () => {
            const res = await updateOrderStatus(orderId, nextStatus, 'admin');
            if (!res.ok) {
              Alert.alert('Gagal', res.error ?? 'Transisi status tidak valid.');
            }
          },
        },
      ]
    );
  };

  const filterChips: { id: AdminFilter; label: string }[] = [
    { id: 'all', label: `Semua (${stats.total})` },
    { id: 'overdue', label: `Tertahan (${stats.overdue})` },
    { id: 'pending_confirmation', label: `Menunggu (${stats.pending})` },
    { id: 'accepted', label: 'Diterima' },
    { id: 'preparing', label: 'Disiapkan' },
    { id: 'delivering', label: 'Dikirim' },
    { id: 'completed', label: `Selesai (${stats.completed})` },
    { id: 'cancelled', label: `Batal (${stats.cancelled})` },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <ScrollView contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: 40 }}>
        {/* Ringkasan Statistik */}
        <View style={styles.statGrid}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statNum, { color: colors.brand }]}>{stats.pending}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>
              Belum Konfirmasi
            </Text>
          </View>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statNum, { color: colors.info }]}>{stats.processing}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Diproses</Text>
          </View>
          <View
            style={[
              styles.statCard,
              {
                backgroundColor: stats.overdue > 0 ? colors.dangerBg : colors.surface,
                borderColor: stats.overdue > 0 ? colors.dangerBorder : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.statNum,
                { color: stats.overdue > 0 ? colors.danger : colors.textMuted },
              ]}
            >
              {stats.overdue}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Tertahan</Text>
          </View>
        </View>

        {/* Peringatan Keterlambatan */}
        {stats.overdue > 0 && (
          <TouchableOpacity
            onPress={() => setFilter('overdue')}
            style={[
              styles.alertBar,
              { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
            ]}
          >
            <Ionicons name="warning" size={18} color={colors.danger} />
            <Text style={{ flex: 1, fontSize: 12, fontWeight: '700', color: colors.danger }}>
              {stats.overdue} pesanan terlalu lama tidak diproses. Ketuk untuk meninjau.
            </Text>
          </TouchableOpacity>
        )}

        {/* Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {filterChips.map((chip) => {
            const active = filter === chip.id;
            return (
              <TouchableOpacity
                key={chip.id}
                onPress={() => setFilter(chip.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.brand : colors.surface,
                    borderColor: active ? colors.brand : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: active ? '#fff' : colors.textSecondary,
                  }}
                >
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Daftar Pesanan */}
        {filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="checkmark-done-outline" size={40} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Tidak Ada Pesanan pada Filter Ini
            </Text>
          </View>
        ) : (
          filtered.map((order) => {
            const overdue = isOrderOverdue(order, now);
            const mins = getOrderOverdueMinutes(order, now);
            const nextStates = ORDER_STATUS_TRANSITIONS[order.status];

            return (
              <View
                key={order.id}
                style={[
                  styles.orderCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: overdue ? colors.danger : colors.border,
                  },
                ]}
              >
                <View style={styles.orderTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.orderCode, { color: colors.textMuted }]}>
                      {order.id}
                    </Text>
                    <Text style={[styles.restName, { color: colors.textPrimary }]}>
                      {order.restaurantName}
                    </Text>
                  </View>
                  <OrderStatusBadge status={order.status} />
                </View>

                {overdue && (
                  <View
                    style={[
                      styles.overdueTag,
                      { backgroundColor: colors.dangerBg },
                    ]}
                  >
                    <Ionicons name="alarm-outline" size={13} color={colors.danger} />
                    <Text style={{ fontSize: 11, fontWeight: '700', color: colors.danger }}>
                      Tertahan {mins} menit tanpa pembaruan status
                    </Text>
                  </View>
                )}

                <Text style={[styles.meta, { color: colors.textSecondary }]}>
                  Pelanggan: {order.customerName} ({order.customerPhone}) ·{' '}
                  {order.deliveryAddress.label}
                </Text>
                <Text style={[styles.meta, { color: colors.textPrimary }]}>
                  {order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                </Text>
                <View style={styles.priceRow}>
                  <Text style={[styles.meta, { color: colors.textMuted }]}>
                    {formatRelativeDateTime(order.createdAt)} · {order.paymentMethod.toUpperCase()}
                  </Text>
                  <Text style={[styles.total, { color: colors.brand }]}>
                    {formatRupiah(order.totalPayment)}
                  </Text>
                </View>

                {/* Tombol Aksi Status */}
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    onPress={() => router.push(`/order/${order.id}` as any)}
                    style={[styles.detailBtn, { borderColor: colors.borderProminent }]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
                      Detail
                    </Text>
                  </TouchableOpacity>
                  {nextStates.map((ns) => {
                    const isCancel = ns === 'cancelled';
                    return (
                      <TouchableOpacity
                        key={ns}
                        onPress={() => handleTransition(order.id, ns)}
                        style={[
                          styles.statusBtn,
                          {
                            backgroundColor: isCancel ? colors.dangerBg : colors.brand,
                            borderColor: isCancel ? colors.dangerBorder : colors.brand,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: isCancel ? colors.danger : '#ffffff',
                          }}
                        >
                          {ORDER_STATUS_LABELS[ns]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  deniedWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 10,
  },
  deniedTitle: { fontSize: 19, fontWeight: '800' },
  deniedSub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  backBtn: { marginTop: 10, paddingHorizontal: 20, paddingVertical: 11, borderRadius: 10 },
  simBanner: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  statGrid: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
  },
  statNum: { fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  statLabel: { fontSize: 10, fontWeight: '700', marginTop: 2, textAlign: 'center' },
  alertBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  emptyBox: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyTitle: { fontSize: 14, fontWeight: '700' },
  orderCard: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 6 },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  orderCode: { fontSize: 11, fontWeight: '700', fontVariant: ['tabular-nums'] },
  restName: { fontSize: 15, fontWeight: '800' },
  overdueTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  meta: { fontSize: 12, lineHeight: 17 },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  total: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  detailBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
});
