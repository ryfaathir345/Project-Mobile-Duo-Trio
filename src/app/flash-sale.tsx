import React, { useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import { useMarketplace } from '@/context/MarketplaceContext';
import { FloatingCartBar, useSmartAddToCart } from '@/components/MarketplaceUI';
import { formatRupiah } from '@/lib/pricing';
import {
  formatCountdown,
  formatJakartaClock,
  getFlashSaleScheduleState,
  isItemFlashSaleActive,
} from '@/lib/time';

export default function FlashSaleScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { now, menuItems, getRestaurantById, cartCount } = useMarketplace();
  const smartAdd = useSmartAddToCart();

  const schedule = useMemo(() => getFlashSaleScheduleState(now), [now]);
  const [selectedSlot, setSelectedSlot] = useState<8 | 15 | 21>(
    schedule.activeSlot ?? schedule.nextSlot
  );

  const itemsInSlot = useMemo(
    () => menuItems.filter((m) => m.flashSale?.slotHour === selectedSlot),
    [menuItems, selectedSlot]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      {/* Hero Countdown */}
      <View style={[styles.hero, { backgroundColor: colors.brand }]}>
        <View style={styles.heroTop}>
          <View style={styles.heroTitleRow}>
            <Ionicons name="flash" size={20} color="#fde047" />
            <Text style={styles.heroTitle}>Flash Sale Harian</Text>
          </View>
          <Text style={styles.clockText}>{formatJakartaClock(now)}</Text>
        </View>
        <Text style={styles.heroSub}>{schedule.label}</Text>
        <View style={styles.countdownRow}>
          <Text style={styles.countdownLabel}>
            {schedule.status === 'ongoing' ? 'Berakhir dalam' : 'Dimulai dalam'}
          </Text>
          <View style={styles.countdownBox}>
            <Text style={styles.countdownVal}>
              {formatCountdown(schedule.countdownSeconds)}
            </Text>
          </View>
        </View>

        {/* Slot Tabs */}
        <View style={styles.slotRow}>
          {schedule.slots.map((slot) => {
            const activeTab = selectedSlot === slot.hour;
            return (
              <TouchableOpacity
                key={slot.hour}
                onPress={() => setSelectedSlot(slot.hour)}
                style={[
                  styles.slotTab,
                  activeTab && { backgroundColor: '#ffffff' },
                ]}
              >
                <Text
                  style={[
                    styles.slotTime,
                    { color: activeTab ? colors.brand : '#ffffff' },
                  ]}
                >
                  {slot.timeLabel}
                </Text>
                <Text
                  style={[
                    styles.slotStatus,
                    {
                      color: activeTab
                        ? colors.textSecondary
                        : 'rgba(255,255,255,0.8)',
                    },
                  ]}
                >
                  {slot.status === 'ongoing'
                    ? 'Berlangsung'
                    : slot.status === 'ended'
                    ? 'Berakhir'
                    : 'Segera'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: cartCount > 0 ? 96 : 28 }}
      >
        {itemsInSlot.map((item) => {
          const rest = getRestaurantById(item.restaurantId);
          const fs = item.flashSale!;
          const isLive = isItemFlashSaleActive(fs, now);
          const pct = Math.round(((item.price - fs.salePrice) / item.price) * 100);
          const ratio = fs.quotaTotal > 0 ? fs.quotaRemaining / fs.quotaTotal : 0;

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.88}
              onPress={() => router.push({ pathname: '/detail', params: { id: item.id } } as any)}
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Image source={{ uri: item.imageUri }} style={styles.img} />
              <View style={styles.body}>
                <View style={styles.topRow}>
                  <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <View style={[styles.pctBadge, { backgroundColor: colors.danger }]}>
                    <Text style={styles.pctText}>-{pct}%</Text>
                  </View>
                </View>
                <Text style={[styles.rest, { color: colors.textMuted }]} numberOfLines={1}>
                  {rest?.name ?? 'Restoran'} · {rest?.area}
                </Text>

                <View style={styles.priceRow}>
                  <Text style={[styles.salePrice, { color: colors.danger }]}>
                    {formatRupiah(fs.salePrice)}
                  </Text>
                  <Text style={[styles.normPrice, { color: colors.textMuted }]}>
                    {formatRupiah(item.price)}
                  </Text>
                </View>

                <View style={[styles.progressTrack, { backgroundColor: colors.surfaceSubtle }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: isLive ? colors.danger : colors.textMuted,
                        width: `${Math.max(8, Math.round(ratio * 100))}%`,
                      },
                    ]}
                  />
                </View>

                <View style={styles.footerRow}>
                  <Text style={[styles.stockText, { color: colors.textSecondary }]}>
                    Sisa stok promo: {fs.quotaRemaining}/{fs.quotaTotal}
                  </Text>
                  <TouchableOpacity
                    disabled={!isLive || fs.quotaRemaining <= 0}
                    onPress={() => smartAdd(item, 1)}
                    style={[
                      styles.buyBtn,
                      {
                        backgroundColor:
                          isLive && fs.quotaRemaining > 0
                            ? colors.brand
                            : colors.surfaceSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color:
                          isLive && fs.quotaRemaining > 0 ? '#fff' : colors.textMuted,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {isLive ? 'Beli Sekarang' : 'Belum Aktif'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FloatingCartBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: { padding: 16, gap: 8 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  clockText: { color: 'rgba(255,255,255,0.88)', fontSize: 12, fontWeight: '600' },
  heroSub: { color: 'rgba(255,255,255,0.9)', fontSize: 12 },
  countdownRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  countdownLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  countdownBox: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  countdownVal: {
    color: '#fde047',
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  slotRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  slotTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  slotTime: { fontSize: 12, fontWeight: '800' },
  slotStatus: { fontSize: 10, fontWeight: '600', marginTop: 1 },
  card: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 12,
  },
  img: { width: 96, height: 96, borderRadius: 10 },
  body: { flex: 1, gap: 4 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flex: 1, fontSize: 14, fontWeight: '800' },
  pctBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  pctText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  rest: { fontSize: 11 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  salePrice: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  normPrice: { fontSize: 11, textDecorationLine: 'line-through' },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 2 },
  progressFill: { height: '100%', borderRadius: 3 },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  stockText: { fontSize: 11, fontWeight: '600' },
  buyBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 7 },
});
