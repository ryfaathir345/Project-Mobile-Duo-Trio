import React from 'react';
import {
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
import { formatRelativeDateTime } from '@/lib/time';

export default function NotificationsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useMarketplace();

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      {notifications.length > 0 && unreadNotificationCount > 0 && (
        <View
          style={[
            styles.topBar,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}
        >
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
            {unreadNotificationCount} notifikasi belum dibaca
          </Text>
          <TouchableOpacity onPress={markAllNotificationsRead}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.brand }}>
              Tandai semua dibaca
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        {notifications.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="notifications-off-outline"
              size={44}
              color={colors.textMuted}
            />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Belum Ada Notifikasi
            </Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Setiap perubahan status pesanan akan otomatis tercatat dan ditampilkan di
              sini.
            </Text>
          </View>
        ) : (
          notifications.map((n) => (
            <TouchableOpacity
              key={n.id}
              onPress={() => {
                markNotificationRead(n.id);
                if (n.orderId) {
                  router.push(`/order/${n.orderId}` as any);
                }
              }}
              style={[
                styles.card,
                {
                  backgroundColor: n.isRead ? colors.surface : colors.brandSubtle,
                  borderColor: n.isRead ? colors.border : colors.brandBorder,
                },
              ]}
            >
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: n.isRead ? colors.surfaceSubtle : colors.brand },
                ]}
              >
                <Ionicons
                  name="receipt-outline"
                  size={16}
                  color={n.isRead ? colors.textSecondary : '#ffffff'}
                />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.title, { color: colors.textPrimary }]}>
                  {n.title}
                </Text>
                <Text style={[styles.body, { color: colors.textSecondary }]}>
                  {n.body}
                </Text>
                <Text style={[styles.time, { color: colors.textMuted }]}>
                  {formatRelativeDateTime(n.createdAt)}
                </Text>
              </View>
              {!n.isRead && (
                <View style={[styles.unreadDot, { backgroundColor: colors.brand }]} />
              )}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 72,
    paddingHorizontal: 28,
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginTop: 6 },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 13, fontWeight: '800' },
  body: { fontSize: 12, lineHeight: 17 },
  time: { fontSize: 10, marginTop: 2 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
});
