import React, { useMemo } from 'react';
import {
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
import { useMarketplace } from '@/context/MarketplaceContext';
import {
  FloatingCartBar,
  MenuListCard,
  StatusPill,
} from '@/components/MarketplaceUI';
import { formatRupiah } from '@/lib/pricing';
import { getRestaurantOperationalStatus } from '@/lib/time';

export default function RestaurantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    now,
    getRestaurantById,
    menuItems,
    getShippingForRestaurant,
    getReviewsForRestaurant,
    cartCount,
  } = useMarketplace();

  const restaurant = getRestaurantById(id ?? '');
  const items = useMemo(
    () => menuItems.filter((m) => m.restaurantId === id),
    [id, menuItems]
  );
  const restReviews = useMemo(
    () => getReviewsForRestaurant(id ?? ''),
    [getReviewsForRestaurant, id]
  );

  if (!restaurant) {
    return (
      <View style={[styles.center, { backgroundColor: colors.canvas }]}>
        <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
          Restoran tidak ditemukan
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.backCta, { backgroundColor: colors.brand }]}
        >
          <Text style={{ color: '#fff', fontWeight: '700' }}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const op = getRestaurantOperationalStatus(
    restaurant.operatingHours,
    restaurant.isTemporarilyClosed,
    now
  );
  const ship = getShippingForRestaurant(restaurant.id);

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: cartCount > 0 ? 96 : 28 }}
      >
        <Image source={{ uri: restaurant.coverUri }} style={styles.cover} />

        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}
        >
          <View style={styles.headerRow}>
            <Text style={[styles.name, { color: colors.textPrimary }]}>
              {restaurant.name}
            </Text>
            <StatusPill restaurant={restaurant} />
          </View>
          <Text style={[styles.desc, { color: colors.textSecondary }]}>
            {restaurant.description}
          </Text>

          {!op.canOrder && (
            <View
              style={[
                styles.closedBanner,
                { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
              ]}
            >
              <Ionicons name="time-outline" size={16} color={colors.danger} />
              <Text style={[styles.closedText, { color: colors.danger }]}>
                {op.label} · {op.sublabel}. Kamu tetap bisa melihat katalog, namun
                checkout belum tersedia.
              </Text>
            </View>
          )}

          <View style={styles.metaGrid}>
            <View style={styles.metaItem}>
              <Ionicons name="star" size={15} color={colors.accentAmber} />
              <Text style={[styles.metaVal, { color: colors.textPrimary }]}>
                {restaurant.rating.toFixed(1)}
              </Text>
              <Text style={[styles.metaSub, { color: colors.textMuted }]}>
                ({restaurant.reviewCount} ulasan)
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={15} color={colors.brand} />
              <Text style={[styles.metaVal, { color: colors.textPrimary }]}>
                {op.hoursLabel}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="bicycle-outline" size={15} color={colors.brand} />
              <Text style={[styles.metaVal, { color: colors.textPrimary }]}>
                {ship.distanceKm.toFixed(1)} km · Ongkir {formatRupiah(ship.shippingFee)}
              </Text>
            </View>
          </View>

          <Text style={[styles.address, { color: colors.textMuted }]}>
            <Ionicons name="location-outline" size={12} color={colors.textMuted} />{' '}
            {restaurant.address}
          </Text>
        </View>

        <View style={{ padding: 16, gap: 10 }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Daftar Menu ({items.length})
          </Text>
          {items.map((item) => (
            <MenuListCard key={item.id} item={item} />
          ))}
        </View>

        {restReviews.length > 0 && (
          <View style={{ paddingHorizontal: 16, gap: 8, marginTop: 8 }}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Ulasan Terbaru ({restReviews.length})
            </Text>
            {restReviews.slice(0, 5).map((rev) => (
              <View
                key={rev.id}
                style={[
                  styles.revCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.revTop}>
                  <Text style={[styles.revName, { color: colors.textPrimary }]}>
                    {rev.userName}
                  </Text>
                  <Text style={[styles.revStar, { color: colors.accentAmber }]}>
                    {'★'.repeat(rev.rating)}
                  </Text>
                </View>
                {rev.comment ? (
                  <Text style={[styles.revComment, { color: colors.textSecondary }]}>
                    {rev.comment}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <FloatingCartBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  backCta: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 8 },
  cover: { width: '100%', height: 180 },
  infoCard: { padding: 16, borderBottomWidth: 1, gap: 8 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: { fontSize: 19, fontWeight: '800', flex: 1 },
  desc: { fontSize: 13, lineHeight: 19 },
  closedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
  },
  closedText: { flex: 1, fontSize: 12, fontWeight: '600', lineHeight: 17 },
  metaGrid: { gap: 6, marginTop: 4 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaVal: { fontSize: 12, fontWeight: '700' },
  metaSub: { fontSize: 12 },
  address: { fontSize: 11, lineHeight: 16, marginTop: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginBottom: 4 },
  revCard: { padding: 12, borderRadius: 10, borderWidth: 1, gap: 4 },
  revTop: { flexDirection: 'row', justifyContent: 'space-between' },
  revName: { fontSize: 12, fontWeight: '700' },
  revStar: { fontSize: 12 },
  revComment: { fontSize: 12, lineHeight: 17 },
});
