import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  RefreshControl,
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
import {
  FloatingCartBar,
  LiveFlashCountdown,
  MenuListCard,
  StatusPill,
} from '@/components/MarketplaceUI';
import { formatRupiah } from '@/lib/pricing';
import {
  formatJakartaClock,
  getFlashSaleScheduleState,
  getRestaurantOperationalStatus,
} from '@/lib/time';
import type { MenuCategory } from '@/types/marketplace';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    now,
    restaurants,
    menuItems,
    selectedAddress,
    unreadNotificationCount,
    getShippingForRestaurant,
    cartCount,
    refreshCatalog,
  } = useMarketplace();

  const [selectedCategory, setSelectedCategory] = useState<'Semua' | MenuCategory>('Semua');
  const [refreshing, setRefreshing] = useState(false);

  const flashSchedule = useMemo(() => getFlashSaleScheduleState(now), [now]);
  const flashItems = useMemo(
    () =>
      menuItems.filter((item) => {
        if (!item.flashSale) return false;
        if (flashSchedule.activeSlot !== null) {
          return item.flashSale.slotHour === flashSchedule.activeSlot;
        }
        return item.flashSale.slotHour === flashSchedule.nextSlot;
      }),
    [flashSchedule.activeSlot, flashSchedule.nextSlot, menuItems]
  );

  const filteredMenu = useMemo(() => {
    if (selectedCategory === 'Semua') return menuItems;
    return menuItems.filter((m) => m.category === selectedCategory);
  }, [menuItems, selectedCategory]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshCatalog();
    setRefreshing(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas, paddingTop: insets.top }]}>
      {/* Top Bar: Lokasi Pengiriman & Notifikasi / Keranjang */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity
          style={styles.locationBtn}
          onPress={() => router.push('/addresses' as any)}
        >
          <Ionicons name="location" size={18} color={colors.brand} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.locationCaption, { color: colors.textMuted }]}>
              Antar ke · {formatJakartaClock(now)}
            </Text>
            <View style={styles.locationTitleRow}>
              <Text
                style={[styles.locationTitle, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                {selectedAddress?.label ?? 'Pilih alamat pengiriman'}
              </Text>
              <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
            </View>
          </View>
        </TouchableOpacity>

        <View style={styles.topActions}>
          <TouchableOpacity
            accessibilityLabel="Pusat Notifikasi"
            onPress={() => router.push('/notifications' as any)}
            style={[
              styles.iconCircle,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            ]}
          >
            <Ionicons name="notifications-outline" size={19} color={colors.textPrimary} />
            {unreadNotificationCount > 0 && (
              <View style={[styles.notifBadge, { backgroundColor: colors.danger }]}>
                <Text style={styles.notifBadgeText}>
                  {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityLabel="Buka Keranjang"
            onPress={() => router.push('/checkout' as any)}
            style={[
              styles.iconCircle,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            ]}
          >
            <Ionicons name="bag-handle-outline" size={19} color={colors.textPrimary} />
            {cartCount > 0 && (
              <View style={[styles.notifBadge, { backgroundColor: colors.brand }]}>
                <Text style={styles.notifBadgeText}>{cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={filteredMenu}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        removeClippedSubviews
        contentContainerStyle={{ paddingBottom: cartCount > 0 ? 96 : 28 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={colors.brand}
          />
        }
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: 16, marginBottom: 10 }}>
            <MenuListCard item={item} showRestaurantName />
          </View>
        )}
        ListHeaderComponent={
          <View style={{ paddingBottom: 10 }}>
        {/* Search Trigger Bar */}
        <View style={styles.sectionPad}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push('/(tabs)/search' as any)}
            style={[
              styles.searchTrigger,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <Text style={[styles.searchPlaceholder, { color: colors.textMuted }]}>
              Cari makanan, minuman, atau restoran...
            </Text>
          </TouchableOpacity>
        </View>

        {/* Flash Sale Card */}
        <View style={styles.sectionPad}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => router.push('/flash-sale' as any)}
            style={[
              styles.flashBanner,
              { backgroundColor: colors.brand, borderColor: colors.brand },
            ]}
          >
            <View style={styles.flashHeader}>
              <View style={styles.flashTitleRow}>
                <Ionicons name="flash" size={16} color="#fde047" />
                <Text style={styles.flashTitle}>FLASH SALE</Text>
                <View style={styles.flashStatusPill}>
                  <Text style={styles.flashStatusText}>
                    {flashSchedule.status === 'ongoing' ? 'BERLANGSUNG' : 'SEGERA'}
                  </Text>
                </View>
              </View>
              <View style={styles.countdownBox}>
                <LiveFlashCountdown textStyle={styles.countdownText} />
              </View>
            </View>
            <Text style={styles.flashSub}>
              {flashSchedule.label} · Jadwal 08.00, 15.00, 21.00 WIB
            </Text>

            {flashItems.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10, paddingTop: 10 }}
              >
                {flashItems.slice(0, 4).map((item) => {
                  const salePrice = item.flashSale?.salePrice ?? item.price;
                  const pct = Math.round(((item.price - salePrice) / item.price) * 100);
                  return (
                    <TouchableOpacity
                      key={item.id}
                      onPress={() =>
                        router.push({ pathname: '/detail', params: { id: item.id } } as any)
                      }
                      style={[styles.flashMiniCard, { backgroundColor: colors.surface }]}
                    >
                      <Image source={{ uri: item.imageUri }} style={styles.flashMiniImg} />
                      <View style={styles.flashMiniBody}>
                        <Text
                          style={[styles.flashMiniName, { color: colors.textPrimary }]}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                        <Text style={[styles.flashMiniPrice, { color: colors.danger }]}>
                          {formatRupiah(salePrice)}
                        </Text>
                        <Text style={[styles.flashMiniMeta, { color: colors.textMuted }]}>
                          -{pct}% · Sisa {item.flashSale?.quotaRemaining ?? 0}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </TouchableOpacity>
        </View>

        {/* Shortcut Voucher */}
        <View style={[styles.sectionPad, { marginTop: -4 }]}>
          <TouchableOpacity
            onPress={() => router.push('/vouchers' as any)}
            style={[
              styles.voucherBar,
              {
                backgroundColor: colors.brandSubtle,
                borderColor: colors.brandBorder,
              },
            ]}
          >
            <Ionicons name="ticket-outline" size={18} color={colors.brand} />
            <Text style={[styles.voucherBarText, { color: colors.brand }]}>
              Tersedia voucher DISKON10, MAKAN20 & ONGKIR0
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.brand} />
          </TouchableOpacity>
        </View>

        {/* Restoran Sekitar UMM */}
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Restoran di Sekitar UMM
            </Text>
            <Text style={[styles.sectionSub, { color: colors.textMuted }]}>
              Radius layanan ±5 km · Status sesuai WIB
            </Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.restList}
        >
          {restaurants.map((rest) => {
            const op = getRestaurantOperationalStatus(
              rest.operatingHours,
              rest.isTemporarilyClosed,
              now
            );
            const ship = getShippingForRestaurant(rest.id);
            return (
              <TouchableOpacity
                key={rest.id}
                activeOpacity={0.88}
                onPress={() => router.push(`/restaurant/${rest.id}` as any)}
                style={[
                  styles.restCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: op.canOrder ? 1 : 0.78,
                  },
                ]}
              >
                <Image source={{ uri: rest.imageUri }} style={styles.restImg} />
                <View style={styles.restBody}>
                  <StatusPill restaurant={rest} />
                  <Text
                    style={[styles.restName, { color: colors.textPrimary }]}
                    numberOfLines={1}
                  >
                    {rest.name}
                  </Text>
                  <Text
                    style={[styles.restMeta, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {rest.area} · {ship.distanceKm.toFixed(1)} km · Ongkir{' '}
                    {formatRupiah(ship.shippingFee)}
                  </Text>
                  <View style={styles.restFooter}>
                    <View style={styles.ratingInline}>
                      <Ionicons name="star" size={12} color={colors.accentAmber} />
                      <Text style={[styles.restRating, { color: colors.textPrimary }]}>
                        {rest.rating.toFixed(1)}
                      </Text>
                      <Text style={[styles.restReviewCount, { color: colors.textMuted }]}>
                        ({rest.reviewCount})
                      </Text>
                    </View>
                    <Text style={[styles.restHours, { color: colors.textMuted }]}>
                      {op.hoursLabel}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Kategori Filter & Katalog Menu */}
        <View style={[styles.sectionHeaderRow, { marginTop: 12 }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Rekomendasi Menu
          </Text>
          <Text style={[styles.sectionSub, { color: colors.textMuted }]}>
            {filteredMenu.length} menu
          </Text>
        </View>

        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={['Semua', 'Makanan', 'Minuman', 'Camilan'] as const}
          keyExtractor={(item) => item}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8, marginBottom: 12 }}
          renderItem={({ item }) => {
            const active = selectedCategory === item;
            return (
              <TouchableOpacity
                onPress={() => setSelectedCategory(item)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.brand : colors.surface,
                    borderColor: active ? colors.brand : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? '#ffffff' : colors.textSecondary },
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
          </View>
        }
      />

      <FloatingCartBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  locationBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  locationCaption: { fontSize: 11, fontWeight: '500' },
  locationTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locationTitle: { fontSize: 14, fontWeight: '700', flexShrink: 1 },
  topActions: { flexDirection: 'row', gap: 8 },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  notifBadgeText: { color: '#ffffff', fontSize: 9, fontWeight: '800' },
  sectionPad: { paddingHorizontal: 16, paddingTop: 12 },
  searchTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  searchPlaceholder: { flex: 1, fontSize: 13 },
  flashBanner: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
  },
  flashHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  flashTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flashTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  flashStatusPill: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  flashStatusText: { color: '#fef08a', fontSize: 9, fontWeight: '800' },
  countdownBox: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  countdownText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  flashSub: { color: 'rgba(255,255,255,0.88)', fontSize: 11, marginTop: 4 },
  flashMiniCard: {
    width: 148,
    borderRadius: 10,
    overflow: 'hidden',
  },
  flashMiniImg: { width: '100%', height: 76 },
  flashMiniBody: { padding: 8 },
  flashMiniName: { fontSize: 12, fontWeight: '700' },
  flashMiniPrice: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  flashMiniMeta: { fontSize: 10, marginTop: 1 },
  voucherBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  voucherBarText: { flex: 1, fontSize: 12, fontWeight: '700' },
  sectionHeaderRow: {
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  sectionSub: { fontSize: 11, marginTop: 1 },
  restList: { paddingHorizontal: 16, gap: 12 },
  restCard: {
    width: 244,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  restImg: { width: '100%', height: 112 },
  restBody: { padding: 11, gap: 4 },
  restName: { fontSize: 14, fontWeight: '800', marginTop: 2 },
  restMeta: { fontSize: 11 },
  restFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  ratingInline: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  restRating: { fontSize: 12, fontWeight: '700' },
  restReviewCount: { fontSize: 11 },
  restHours: { fontSize: 10, fontWeight: '600' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '700' },
});
