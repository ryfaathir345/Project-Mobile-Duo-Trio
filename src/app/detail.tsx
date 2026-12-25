import React, { useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import { useMarketplace } from '@/context/MarketplaceContext';
import {
  QuantityStepper,
  StatusPill,
  useSmartAddToCart,
} from '@/components/MarketplaceUI';
import { formatRupiah } from '@/lib/pricing';
import {
  getEffectiveMenuPrice,
  getRestaurantOperationalStatus,
  formatRelativeDateTime,
} from '@/lib/time';

export default function DetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useAppTheme();
  const {
    now,
    getMenuItemById,
    getRestaurantById,
    getReviewsForMenuItem,
    getCartQty,
    isFavorite,
    toggleFavorite,
  } = useMarketplace();
  const smartAdd = useSmartAddToCart();

  const item = getMenuItemById(id ?? '');
  const restaurant = item ? getRestaurantById(item.restaurantId) : undefined;
  const itemReviews = useMemo(
    () => (item ? getReviewsForMenuItem(item.id) : []),
    [getReviewsForMenuItem, item]
  );

  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [spicyLevel, setSpicyLevel] = useState(1);

  if (!item || !restaurant) {
    return (
      <View style={[styles.center, { backgroundColor: colors.canvas }]}>
        <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
          Menu tidak ditemukan
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.brand }]}
        >
          <Text style={{ color: '#fff', fontWeight: '700' }}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const fav = isFavorite(item.id);
  const cartQty = getCartQty(item.id);
  const pricing = getEffectiveMenuPrice(item, now);
  const op = getRestaurantOperationalStatus(
    restaurant.operatingHours,
    restaurant.isTemporarilyClosed,
    now
  );
  const totalAdd = pricing.effectivePrice * qty;

  const handleAdd = () => {
    const ok = smartAdd(item, qty, {
      note: note.trim() || undefined,
      spicyLevel: item.isSpicy ? spicyLevel : undefined,
    });
    if (ok) {
      router.push('/checkout' as any);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={styles.heroWrap}>
          <Image source={{ uri: item.imageUri }} style={styles.heroImage} />
          <TouchableOpacity
            onPress={() => toggleFavorite(item.id)}
            style={[
              styles.favFloating,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons
              name={fav ? 'heart' : 'heart-outline'}
              size={20}
              color={fav ? colors.danger : colors.textSecondary}
            />
          </TouchableOpacity>
          {pricing.discountPercent > 0 && (
            <View
              style={[
                styles.flashBadge,
                { backgroundColor: pricing.isFlashSale ? colors.danger : colors.brand },
              ]}
            >
              <Text style={styles.flashBadgeText}>
                {pricing.isFlashSale ? 'FLASH SALE' : 'PROMO'} -{pricing.discountPercent}%
              </Text>
            </View>
          )}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}
        >
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.category, { color: colors.brandSecondary }]}>
                {item.category}
              </Text>
              <Text style={[styles.name, { color: colors.textPrimary }]}>{item.name}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.price, { color: colors.brand }]}>
                {formatRupiah(pricing.effectivePrice)}
              </Text>
              {pricing.isPromo && (
                <Text style={[styles.strike, { color: colors.textMuted }]}>
                  {formatRupiah(item.price)}
                </Text>
              )}
            </View>
          </View>

          <Text style={[styles.desc, { color: colors.textSecondary }]}>
            {item.description}
          </Text>

          <View
            style={[
              styles.metaBar,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            ]}
          >
            <View style={styles.metaItem}>
              <Ionicons name="star" size={14} color={colors.accentAmber} />
              <Text style={[styles.metaText, { color: colors.textPrimary }]}>
                {item.rating.toFixed(1)} ({item.reviewCount})
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
              <Text style={[styles.metaText, { color: colors.textPrimary }]}>
                {item.prepTime}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="cube-outline" size={14} color={colors.textSecondary} />
              <Text style={[styles.metaText, { color: colors.textPrimary }]}>
                Stok {item.stock}
              </Text>
            </View>
          </View>

          {/* Info Restoran */}
          <TouchableOpacity
            onPress={() => router.push(`/restaurant/${restaurant.id}` as any)}
            style={[
              styles.restBox,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            ]}
          >
            <Image source={{ uri: restaurant.imageUri }} style={styles.restThumb} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.restName, { color: colors.textPrimary }]}>
                {restaurant.name}
              </Text>
              <Text style={[styles.restMeta, { color: colors.textMuted }]}>
                {restaurant.area} · {op.hoursLabel}
              </Text>
            </View>
            <StatusPill restaurant={restaurant} />
          </TouchableOpacity>
        </View>

        {/* Opsi Pedas & Catatan */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderBottomColor: colors.border, marginTop: 10 },
          ]}
        >
          {item.isSpicy && (
            <View style={{ marginBottom: 14 }}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Tingkat Kepedasan
              </Text>
              <View style={styles.levelRow}>
                {[1, 2, 3, 5].map((lvl) => {
                  const active = spicyLevel === lvl;
                  return (
                    <TouchableOpacity
                      key={lvl}
                      onPress={() => setSpicyLevel(lvl)}
                      style={[
                        styles.levelChip,
                        {
                          backgroundColor: active ? colors.dangerBg : colors.surfaceSubtle,
                          borderColor: active ? colors.dangerBorder : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: active ? colors.danger : colors.textSecondary,
                        }}
                      >
                        Lvl {lvl}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Catatan (Opsional)
          </Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Contoh: sedikit gula, tanpa acar, pisah sambal..."
            placeholderTextColor={colors.textMuted}
            multiline
            style={[
              styles.noteInput,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
          />

          <View style={styles.qtyRow}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginBottom: 0 }]}>
              Jumlah {cartQty > 0 ? `(di keranjang: ${cartQty})` : ''}
            </Text>
            <QuantityStepper
              qty={qty}
              size="md"
              onIncrement={() => setQty((prev) => Math.min(Math.max(1, item.stock), prev + 1))}
              onDecrement={() => setQty((prev) => Math.max(1, prev - 1))}
            />
          </View>
        </View>

        {/* Ulasan Produk */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderBottomColor: colors.border, marginTop: 10 },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Ulasan Pembeli ({itemReviews.length})
          </Text>
          {itemReviews.length === 0 ? (
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              Belum ada ulasan baru untuk menu ini. Jadilah yang pertama mengulas setelah
              pesananmu selesai.
            </Text>
          ) : (
            itemReviews.map((rev) => (
              <View
                key={rev.id}
                style={[styles.revItem, { borderTopColor: colors.borderSubtle }]}
              >
                <View style={styles.revHeader}>
                  <Text style={[styles.revUser, { color: colors.textPrimary }]}>
                    {rev.userName}
                  </Text>
                  <Text style={{ color: colors.accentAmber, fontSize: 12 }}>
                    {'★'.repeat(rev.rating)}
                  </Text>
                </View>
                <Text style={{ fontSize: 10, color: colors.textMuted }}>
                  {formatRelativeDateTime(rev.createdAt)}
                </Text>
                {rev.comment ? (
                  <Text style={[styles.revText, { color: colors.textSecondary }]}>
                    {rev.comment}
                  </Text>
                ) : null}
                {rev.photoUri ? (
                  <Image source={{ uri: rev.photoUri }} style={styles.revPhoto} />
                ) : null}
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View
        style={[
          styles.bottomBar,
          { backgroundColor: colors.surface, borderTopColor: colors.border },
        ]}
      >
        <View>
          <Text style={{ fontSize: 11, color: colors.textMuted }}>Subtotal</Text>
          <Text style={[styles.bottomPrice, { color: colors.brand }]}>
            {formatRupiah(totalAdd)}
          </Text>
        </View>
        <TouchableOpacity
          disabled={!op.canOrder || item.stock <= 0}
          onPress={handleAdd}
          style={[
            styles.orderBtn,
            {
              backgroundColor:
                !op.canOrder || item.stock <= 0 ? colors.surfaceSubtle : colors.brand,
            },
          ]}
        >
          <Ionicons
            name="bag-add-outline"
            size={17}
            color={!op.canOrder || item.stock <= 0 ? colors.textMuted : '#ffffff'}
          />
          <Text
            style={[
              styles.orderBtnText,
              {
                color:
                  !op.canOrder || item.stock <= 0 ? colors.textMuted : '#ffffff',
              },
            ]}
          >
            {item.stock <= 0
              ? 'Stok Habis'
              : !op.canOrder
              ? 'Restoran Tutup'
              : 'Tambah ke Keranjang'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  backBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 },
  heroWrap: { position: 'relative', height: 240 },
  heroImage: { width: '100%', height: '100%' },
  favFloating: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashBadge: {
    position: 'absolute',
    bottom: 12,
    left: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  flashBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  card: { padding: 16, borderBottomWidth: 1 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  category: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  name: { fontSize: 20, fontWeight: '800', marginTop: 2 },
  price: { fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  strike: { fontSize: 12, textDecorationLine: 'line-through' },
  desc: { fontSize: 13, lineHeight: 19, marginTop: 10 },
  metaBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 14,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12, fontWeight: '700' },
  restBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 12,
  },
  restThumb: { width: 42, height: 42, borderRadius: 8 },
  restName: { fontSize: 13, fontWeight: '700' },
  restMeta: { fontSize: 11 },
  sectionTitle: { fontSize: 14, fontWeight: '700', marginBottom: 8 },
  levelRow: { flexDirection: 'row', gap: 8 },
  levelChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  noteInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 11,
    fontSize: 13,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  revItem: { paddingTop: 10, marginTop: 10, borderTopWidth: 1, gap: 3 },
  revHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  revUser: { fontSize: 12, fontWeight: '700' },
  revText: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  revPhoto: { width: 100, height: 100, borderRadius: 8, marginTop: 6 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  bottomPrice: { fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] },
  orderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
  },
  orderBtnText: { fontSize: 13, fontWeight: '700' },
});
