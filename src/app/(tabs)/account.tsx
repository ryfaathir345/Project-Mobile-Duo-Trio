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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAppTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { isOrderOverdue, useMarketplace } from '@/context/MarketplaceContext';

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors, preference } = useAppTheme();
  const { user, profile, role, isAdmin, signOut } = useAuth();
  const { favoriteIds, orders, unreadNotificationCount, addresses } = useMarketplace();

  const overdueCount = orders.filter((o) => isOrderOverdue(o)).length;

  const handleLogout = () => {
    Alert.alert('Keluar dari Akun', 'Yakin ingin keluar dari aplikasi?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluar',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/login' as any);
        },
      },
    ]);
  };

  const MenuItemRow = ({
    icon,
    title,
    subtitle,
    badge,
    onPress,
    accent,
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle?: string;
    badge?: string | number;
    onPress: () => void;
    accent?: string;
  }) => (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.row, { borderBottomColor: colors.borderSubtle }]}
    >
      <View
        style={[
          styles.rowIconBox,
          { backgroundColor: colors.surfaceSubtle },
        ]}
      >
        <Ionicons name={icon} size={18} color={accent ?? colors.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>{title}</Text>
        {subtitle && (
          <Text style={[styles.rowSub, { color: colors.textMuted }]}>{subtitle}</Text>
        )}
      </View>
      {badge !== undefined && (
        <View style={[styles.badge, { backgroundColor: colors.danger }]}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );

  const themeLabel =
    preference === 'dark' ? 'Dark Mode' : preference === 'light' ? 'Light Mode' : 'Ikuti Sistem';

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas, paddingTop: insets.top }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 36 }}
      >
        {/* Profile Header */}
        <View
          style={[
            styles.profileCard,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}
        >
          {profile.avatarUri ? (
            <Image source={{ uri: profile.avatarUri }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarFallback, { backgroundColor: colors.brandSubtle }]}>
              <Ionicons name="person" size={28} color={colors.brand} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
              {profile.name}
            </Text>
            <Text style={[styles.email, { color: colors.textSecondary }]} numberOfLines={1}>
              {user?.email ?? 'Akun Pelanggan'}
            </Text>
            <View style={styles.roleRow}>
              <View
                style={[
                  styles.roleBadge,
                  { backgroundColor: isAdmin ? colors.accentAmberBg : colors.surfaceSubtle },
                ]}
              >
                <Text
                  style={[
                    styles.roleText,
                    { color: isAdmin ? colors.accentAmber : colors.textSecondary },
                  ]}
                >
                  {isAdmin
                    ? 'ADMIN'
                    : `PELANGGAN (${role.toUpperCase()})`}
                </Text>
              </View>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/settings' as any)}
            style={[
              styles.editBtn,
              { borderColor: colors.border, backgroundColor: colors.surfaceSubtle },
            ]}
          >
            <Ionicons name="create-outline" size={16} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Admin Dashboard Entry — hanya muncul untuk role admin */}
        {isAdmin && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
              PENGELOLAAN TOKO (ADMIN)
            </Text>
            <View
              style={[
                styles.groupCard,
                { backgroundColor: colors.surface, borderColor: colors.brandBorder },
              ]}
            >
              <MenuItemRow
                icon="shield-checkmark-outline"
                title="Dashboard Admin Pesanan"
                subtitle={
                  overdueCount > 0
                    ? `${overdueCount} pesanan perlu perhatian segera`
                    : `${orders.length} total pesanan tercatat`
                }
                badge={overdueCount > 0 ? overdueCount : undefined}
                accent={colors.accentAmber}
                onPress={() => router.push('/admin' as any)}
              />
            </View>
          </View>
        )}

        {/* Aktivitas */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            AKTIVITAS & LAYANAN
          </Text>
          <View
            style={[
              styles.groupCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <MenuItemRow
              icon="location-outline"
              title="Alamat Pengiriman"
              subtitle={`${addresses.length} alamat tersimpan (area UMM)`}
              onPress={() => router.push('/addresses' as any)}
            />
            <MenuItemRow
              icon="heart-outline"
              title="Menu Favorit"
              subtitle={`${favoriteIds.length} menu disimpan`}
              onPress={() => router.push('/(tabs)/favorites' as any)}
            />
            <MenuItemRow
              icon="ticket-outline"
              title="Voucher & Promo"
              subtitle="Lihat kode diskon & gratis ongkir"
              onPress={() => router.push('/vouchers' as any)}
            />
            <MenuItemRow
              icon="flash-outline"
              title="Flash Sale"
              subtitle="Jadwal 08.00, 15.00 & 21.00 WIB"
              onPress={() => router.push('/flash-sale' as any)}
            />
            <MenuItemRow
              icon="notifications-outline"
              title="Notifikasi Pesanan"
              subtitle={
                unreadNotificationCount > 0
                  ? `${unreadNotificationCount} belum dibaca`
                  : 'Semua notifikasi telah dibaca'
              }
              badge={unreadNotificationCount > 0 ? unreadNotificationCount : undefined}
              onPress={() => router.push('/notifications' as any)}
            />
          </View>
        </View>

        {/* Pengaturan */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            PENGATURAN
          </Text>
          <View
            style={[
              styles.groupCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <MenuItemRow
              icon="settings-outline"
              title="Pengaturan Aplikasi & Akun"
              subtitle={`Tema: ${themeLabel} · Profil · Izin`}
              onPress={() => router.push('/settings' as any)}
            />
            <MenuItemRow
              icon="construct-outline"
              title="Alat & Utilitas Perangkat"
              subtitle="Push Token, SecureStore, GPS, Dokumen, Misi, Kamera"
              onPress={() => router.push('/tools' as any)}
            />
          </View>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <TouchableOpacity
            onPress={handleLogout}
            style={[
              styles.logoutBtn,
              { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
            ]}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.danger} />
            <Text style={[styles.logoutText, { color: colors.danger }]}>
              Keluar dari Akun
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
    borderBottomWidth: 1,
  },
  avatar: { width: 58, height: 58, borderRadius: 29 },
  avatarFallback: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 17, fontWeight: '800' },
  email: { fontSize: 12, marginTop: 2 },
  roleRow: { flexDirection: 'row', marginTop: 6 },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  roleText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { paddingHorizontal: 16, marginTop: 18 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  groupCard: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    gap: 12,
    borderBottomWidth: 1,
  },
  rowIconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  rowSub: { fontSize: 11, marginTop: 1 },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  logoutText: { fontSize: 14, fontWeight: '700' },
});
