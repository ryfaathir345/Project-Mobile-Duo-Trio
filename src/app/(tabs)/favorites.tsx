import React, { useMemo } from 'react';
import {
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
import { FloatingCartBar, MenuListCard } from '@/components/MarketplaceUI';

export default function FavoritesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useAppTheme();
  const { menuItems, favoriteIds, cartCount } = useMarketplace();

  const favoriteItems = useMemo(
    () => menuItems.filter((item) => favoriteIds.includes(item.id)),
    [favoriteIds, menuItems]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas, paddingTop: insets.top }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.textPrimary }]}>Menu Favorit</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          {favoriteItems.length} item tersimpan di akunmu
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: cartCount > 0 ? 96 : 28, gap: 10 }}
      >
        {favoriteItems.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="heart-outline" size={44} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Belum Ada Menu Favorit
            </Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Ketuk ikon hati pada menu yang kamu sukai agar mudah ditemukan dan dipesan kembali.
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)' as any)}
              style={[styles.ctaBtn, { backgroundColor: colors.brand }]}
            >
              <Text style={styles.ctaBtnText}>Jelajahi Katalog</Text>
            </TouchableOpacity>
          </View>
        ) : (
          favoriteItems.map((item) => (
            <MenuListCard key={item.id} item={item} showRestaurantName />
          ))
        )}
      </ScrollView>

      <FloatingCartBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, fontWeight: '800' },
  subtitle: { fontSize: 12, marginTop: 2 },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 24,
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginTop: 6 },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  ctaBtn: {
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
  },
  ctaBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
});
