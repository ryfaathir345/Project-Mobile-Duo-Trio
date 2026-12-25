import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import { useMarketplace } from '@/context/MarketplaceContext';
import { FloatingCartBar, MenuListCard } from '@/components/MarketplaceUI';
import type { MenuCategory } from '@/types/marketplace';

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { menuItems, restaurants, cartCount } = useMarketplace();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'Semua' | MenuCategory>('Semua');
  const [spicyOnly, setSpicyOnly] = useState(false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);

    return menuItems.filter((item) => {
      if (category !== 'Semua' && item.category !== category) return false;
      if (spicyOnly && !item.isSpicy) return false;
      if (tokens.length === 0) return true;

      const rest = restaurants.find((r) => r.id === item.restaurantId);
      const haystack = [
        item.name,
        item.description,
        item.category,
        rest?.name ?? '',
        rest?.area ?? '',
        ...(item.keywords ?? []),
      ]
        .join(' ')
        .toLowerCase();

      return tokens.some((tok) => haystack.includes(tok));
    });
  }, [category, menuItems, query, restaurants, spicyOnly]);

  const quickKeywords = ['Kopi', 'Ayam', 'Mie', 'Nasi Goreng', 'Matcha', 'Dimsum', 'Pedas'];

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas, paddingTop: insets.top }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          Cari Makanan & Restoran
        </Text>

        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Ketik nama makanan, kopi, atau area..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.textPrimary }]}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: cartCount > 0 ? 96 : 28, gap: 12 }}
      >
        {/* Kata kunci cepat */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {quickKeywords.map((kw) => (
            <TouchableOpacity
              key={kw}
              onPress={() => setQuery(kw)}
              style={[
                styles.kwChip,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.kwText, { color: colors.textSecondary }]}>{kw}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Filter Kategori & Pedas */}
        <View style={styles.filterRow}>
          {(['Semua', 'Makanan', 'Minuman', 'Camilan'] as const).map((cat) => {
            const active = category === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setCategory(cat)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.brand : colors.surface,
                    borderColor: active ? colors.brand : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? '#ffffff' : colors.textSecondary },
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            onPress={() => setSpicyOnly((v) => !v)}
            style={[
              styles.filterChip,
              {
                backgroundColor: spicyOnly ? colors.dangerBg : colors.surface,
                borderColor: spicyOnly ? colors.dangerBorder : colors.border,
              },
            ]}
          >
            <Ionicons
              name="flame"
              size={12}
              color={spicyOnly ? colors.danger : colors.textSecondary}
            />
            <Text
              style={[
                styles.filterText,
                { color: spicyOnly ? colors.danger : colors.textSecondary },
              ]}
            >
              Pedas
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.resultCount, { color: colors.textMuted }]}>
          Menampilkan {results.length} menu
        </Text>

        {results.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="search-outline" size={40} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Menu tidak ditemukan
            </Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Coba kata kunci lain atau hapus filter kategori.
            </Text>
          </View>
        ) : (
          results.map((item) => (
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
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 0 },
  kwChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  kwText: { fontSize: 12, fontWeight: '600' },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: { fontSize: 12, fontWeight: '700' },
  resultCount: { fontSize: 11, fontWeight: '600' },
  emptyBox: { alignItems: 'center', paddingVertical: 48, gap: 6 },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  emptySub: { fontSize: 12, textAlign: 'center' },
});
