import React from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useAppTheme } from '@/context/ThemeContext';
import {
  ORDER_STATUS_LABELS,
  useMarketplace,
} from '@/context/MarketplaceContext';
import { formatRupiah } from '@/lib/pricing';
import {
  formatCountdown,
  getEffectiveMenuPrice,
  getFlashSaleScheduleState,
  getRestaurantOperationalStatus,
} from '@/lib/time';
import type { MenuItem, OrderStatus, Restaurant } from '@/types/marketplace';

/**
 * Helper untuk menjalankan addToCart dengan dialog konfirmasi otomatis
 * jika keranjang berisi item dari restoran lain atau pesan jelas jika tutup.
 */
export function useSmartAddToCart() {
  const { addToCart, replaceCartWithItem } = useMarketplace();

  return (
    item: MenuItem,
    qty: number = 1,
    options?: { note?: string; spicyLevel?: number }
  ): boolean => {
    const res = addToCart(item, qty, options);
    if (res.ok) {
      if (Platform.OS !== 'web') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      return true;
    }

    if (res.reason === 'different_restaurant') {
      Alert.alert(
        'Ganti Restoran?',
        `Keranjangmu berisi menu dari ${res.existingRestaurantName}. Satu pesanan hanya dapat berasal dari satu restoran. Ganti keranjang dengan menu ini?`,
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Ganti Keranjang',
            style: 'destructive',
            onPress: () => {
              const replaced = replaceCartWithItem(item, qty, options);
              if (!replaced.ok && replaced.message) {
                Alert.alert('Tidak Dapat Menambahkan', replaced.message);
              }
            },
          },
        ]
      );
      return false;
    }

    Alert.alert('Tidak Dapat Menambahkan', res.message ?? 'Terjadi kendala.');
    return false;
  };
}

export function StatusPill({ restaurant }: { restaurant: Restaurant }) {
  const { colors } = useAppTheme();
  const { now } = useMarketplace();
  const info = getRestaurantOperationalStatus(
    restaurant.operatingHours,
    restaurant.isTemporarilyClosed,
    now
  );

  const bg =
    info.state === 'open'
      ? colors.successBg
      : info.state === 'opening_soon'
      ? colors.accentAmberBg
      : colors.dangerBg;
  const fg =
    info.state === 'open'
      ? colors.success
      : info.state === 'opening_soon'
      ? colors.accentAmber
      : colors.danger;

  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <View style={[styles.dot, { backgroundColor: fg }]} />
      <Text style={[styles.pillText, { color: fg }]}>{info.label}</Text>
    </View>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { colors } = useAppTheme();
  let bg = colors.infoBg;
  let fg = colors.info;

  if (status === 'pending_confirmation') {
    bg = colors.accentAmberBg;
    fg = colors.accentAmber;
  } else if (status === 'completed') {
    bg = colors.successBg;
    fg = colors.success;
  } else if (status === 'cancelled') {
    bg = colors.dangerBg;
    fg = colors.danger;
  }

  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillText, { color: fg }]}>
        {ORDER_STATUS_LABELS[status]}
      </Text>
    </View>
  );
}

export function QuantityStepper({
  qty,
  onIncrement,
  onDecrement,
  size = 'sm',
}: {
  qty: number;
  onIncrement: () => void;
  onDecrement: () => void;
  size?: 'sm' | 'md';
}) {
  const { colors } = useAppTheme();
  const boxSize = size === 'sm' ? 28 : 34;

  return (
    <View style={styles.stepperRow}>
      <TouchableOpacity
        accessibilityLabel="Kurangi jumlah"
        onPress={onDecrement}
        style={[
          styles.stepBtn,
          {
            width: boxSize,
            height: boxSize,
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
          },
        ]}
      >
        <Ionicons
          name={qty <= 1 ? 'trash-outline' : 'remove'}
          size={size === 'sm' ? 14 : 16}
          color={qty <= 1 ? colors.danger : colors.textPrimary}
        />
      </TouchableOpacity>
      <Text
        style={[
          styles.stepValue,
          { color: colors.textPrimary, fontSize: size === 'sm' ? 13 : 15 },
        ]}
      >
        {qty}
      </Text>
      <TouchableOpacity
        accessibilityLabel="Tambah jumlah"
        onPress={onIncrement}
        style={[
          styles.stepBtn,
          {
            width: boxSize,
            height: boxSize,
            backgroundColor: colors.brand,
            borderColor: colors.brand,
          },
        ]}
      >
        <Ionicons name="add" size={size === 'sm' ? 14 : 16} color="#ffffff" />
      </TouchableOpacity>
    </View>
  );
}

export function LiveFlashCountdown({
  textStyle,
}: {
  textStyle?: any;
}) {
  const [tick, setTick] = React.useState(() => Date.now());

  React.useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const schedule = getFlashSaleScheduleState(new Date(tick));
  return <Text style={textStyle}>{formatCountdown(schedule.countdownSeconds)}</Text>;
}

export const MenuListCard = React.memo(function MenuListCard({
  item,
  showRestaurantName = false,
}: {
  item: MenuItem;
  showRestaurantName?: boolean;
}) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    now,
    getCartQty,
    decrementCartItem,
    getRestaurantById,
    isFavorite,
    toggleFavorite,
  } = useMarketplace();
  const smartAdd = useSmartAddToCart();

  const qty = getCartQty(item.id);
  const fav = isFavorite(item.id);
  const rest = getRestaurantById(item.restaurantId);
  const pricing = getEffectiveMenuPrice(item, now);
  const isClosed = rest
    ? !getRestaurantOperationalStatus(
        rest.operatingHours,
        rest.isTemporarilyClosed,
        now
      ).canOrder
    : false;

  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: '/detail', params: { id: item.id } } as any)
      }
      style={[
        styles.menuCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={styles.thumbWrap}>
        <Image source={{ uri: item.imageUri }} style={styles.thumb} />
        {pricing.discountPercent > 0 && (
          <View
            style={[
              styles.discountTag,
              { backgroundColor: pricing.isFlashSale ? colors.danger : colors.brand },
            ]}
          >
            <Text style={styles.discountTagText}>
              -{pricing.discountPercent}%
            </Text>
          </View>
        )}
      </View>

      <View style={styles.menuInfo}>
        <View style={styles.menuTopRow}>
          <Text
            style={[styles.menuTitle, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
          <TouchableOpacity
            accessibilityLabel="Toggle favorit"
            onPress={() => toggleFavorite(item.id)}
            hitSlop={8}
          >
            <Ionicons
              name={fav ? 'heart' : 'heart-outline'}
              size={18}
              color={fav ? colors.danger : colors.textMuted}
            />
          </TouchableOpacity>
        </View>

        {showRestaurantName && rest ? (
          <Text
            style={[styles.menuRestName, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {rest.name} · {rest.area}
          </Text>
        ) : (
          <Text
            style={[styles.menuDesc, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {item.description}
          </Text>
        )}

        <View style={styles.menuMetaRow}>
          <Ionicons name="star" size={11} color={colors.accentAmber} />
          <Text style={[styles.menuMetaText, { color: colors.textSecondary }]}>
            {item.rating.toFixed(1)} ({item.reviewCount})
          </Text>
          <Text style={[styles.menuMetaText, { color: colors.textMuted }]}>
            · {item.prepTime}
          </Text>
          {item.isSpicy && (
            <Ionicons name="flame" size={11} color={colors.danger} />
          )}
        </View>

        <View style={styles.menuBottomRow}>
          <View>
            <Text style={[styles.menuPrice, { color: colors.brand }]}>
              {formatRupiah(pricing.effectivePrice)}
            </Text>
            {pricing.isPromo && (
              <Text style={[styles.strikePrice, { color: colors.textMuted }]}>
                {formatRupiah(item.price)}
              </Text>
            )}
          </View>

          {qty > 0 ? (
            <QuantityStepper
              qty={qty}
              onIncrement={() => smartAdd(item, 1)}
              onDecrement={() => decrementCartItem(item.id)}
            />
          ) : (
            <TouchableOpacity
              disabled={item.stock <= 0}
              onPress={() => smartAdd(item, 1)}
              style={[
                styles.addBtn,
                {
                  backgroundColor:
                    item.stock <= 0 || isClosed ? colors.surfaceSubtle : colors.brand,
                  borderColor:
                    item.stock <= 0 || isClosed ? colors.border : colors.brand,
                },
              ]}
            >
              <Text
                style={[
                  styles.addBtnText,
                  {
                    color:
                      item.stock <= 0 || isClosed
                        ? colors.textMuted
                        : '#ffffff',
                  },
                ]}
              >
                {item.stock <= 0 ? 'Habis' : isClosed ? 'Tutup' : 'Tambah'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Pressable>
  );
});

export function FloatingCartBar() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { cartCount, cartSubtotal, cartRestaurant } = useMarketplace();

  if (cartCount === 0) return null;

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => router.push('/checkout' as any)}
      style={[
        styles.cartBar,
        { backgroundColor: colors.brand, shadowColor: '#000' },
      ]}
    >
      <View style={styles.cartBarLeft}>
        <View style={styles.cartBadge}>
          <Text style={[styles.cartBadgeText, { color: colors.brand }]}>
            {cartCount}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cartBarTitle} numberOfLines={1}>
            {cartRestaurant?.name ?? 'Keranjang'}
          </Text>
          <Text style={styles.cartBarSub}>Lihat keranjang & checkout</Text>
        </View>
      </View>
      <View style={styles.cartBarRight}>
        <Text style={styles.cartBarPrice}>{formatRupiah(cartSubtotal)}</Text>
        <Ionicons name="chevron-forward" size={16} color="#ffffff" />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    gap: 5,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    minWidth: 18,
    textAlign: 'center',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  menuCard: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  thumbWrap: {
    position: 'relative',
    width: 88,
    height: 88,
    borderRadius: 10,
    overflow: 'hidden',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  discountTag: {
    position: 'absolute',
    top: 4,
    left: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  discountTagText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  menuInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  menuTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  menuTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  menuRestName: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  menuDesc: {
    fontSize: 12,
    marginTop: 1,
  },
  menuMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  menuMetaText: {
    fontSize: 11,
    fontWeight: '500',
  },
  menuBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  menuPrice: {
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  strikePrice: {
    fontSize: 11,
    textDecorationLine: 'line-through',
    fontVariant: ['tabular-nums'],
  },
  addBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  cartBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 6,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  cartBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  cartBadge: {
    minWidth: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  cartBadgeText: {
    fontSize: 13,
    fontWeight: '800',
  },
  cartBarTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  cartBarSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
  },
  cartBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cartBarPrice: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
