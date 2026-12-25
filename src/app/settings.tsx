import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as Location from 'expo-location';
import * as Device from 'expo-device';
import * as Battery from 'expo-battery';
import { useCameraPermissions } from 'expo-camera';
import Constants from 'expo-constants';
import { useAppTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { useMarketplace } from '@/context/MarketplaceContext';
import {
  ensureLocalNotificationPermission,
  getNotificationPermissionStatus,
} from '@/services/notificationService';
import type { ThemePreference } from '@/types/marketplace';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors, preference, setPreference } = useAppTheme();
  const {
    user,
    profile,
    updateProfile,
    signOut,
  } = useAuth();
  const { notificationsEnabled, setNotificationsEnabled } = useMarketplace();

  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [camPermission, requestCamPermission] = useCameraPermissions();
  const [locStatus, setLocStatus] = useState<string>('memeriksa...');
  const [notifStatus, setNotifStatus] = useState<string>('memeriksa...');
  const batteryLevel = Battery.useBatteryLevel();

  useEffect(() => {
    setName(profile.name);
    setPhone(profile.phone);
  }, [profile.name, profile.phone]);

  useEffect(() => {
    void Location.getForegroundPermissionsAsync()
      .then((res) => setLocStatus(res.status))
      .catch(() => setLocStatus('tidak diketahui'));
    void getNotificationPermissionStatus().then(setNotifStatus);
  }, []);

  const handleSaveProfile = async () => {
    if (!name.trim()) {
      Alert.alert('Validasi', 'Nama profil tidak boleh kosong.');
      return;
    }
    await updateProfile({ name: name.trim(), phone: phone.trim() });
    Alert.alert('Tersimpan', 'Informasi profil berhasil diperbarui.');
  };

  const handlePickAvatar = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets[0]) {
        await updateProfile({ avatarUri: res.assets[0].uri });
      }
    } catch {
      Alert.alert('Gagal', 'Tidak dapat memilih foto profil.');
    }
  };

  const handleRequestLocation = async () => {
    const res = await Location.requestForegroundPermissionsAsync();
    setLocStatus(res.status);
  };

  const handleToggleNotifications = async (val: boolean) => {
    setNotificationsEnabled(val);
    if (val) {
      const granted = await ensureLocalNotificationPermission();
      setNotifStatus(granted ? 'granted' : 'denied');
    }
  };

  const handleLogout = () => {
    Alert.alert('Keluar dari Akun', 'Yakin ingin keluar?', [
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

  const themeOptions: { id: ThemePreference; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { id: 'light', label: 'Light', icon: 'sunny-outline' },
    { id: 'dark', label: 'Dark', icon: 'moon-outline' },
    { id: 'system', label: 'Sistem', icon: 'phone-portrait-outline' },
  ];

  const batteryText =
    batteryLevel !== null && batteryLevel >= 0
      ? `${Math.round(batteryLevel * 100)}%`
      : 'N/A';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}
    >
      {/* Akun & Profil */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Informasi Akun & Profil
        </Text>

        <View style={styles.avatarRow}>
          {profile.avatarUri ? (
            <Image source={{ uri: profile.avatarUri }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarFallback, { backgroundColor: colors.brandSubtle }]}>
              <Ionicons name="person" size={26} color={colors.brand} />
            </View>
          )}
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>
              {user?.email ?? 'Akun Pelanggan'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                onPress={() => void handlePickAvatar()}
                style={[
                  styles.smallBtn,
                  { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textPrimary }}>
                  Pilih Foto
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  router.push({ pathname: '/camera', params: { mode: 'avatar' } } as any)
                }
                style={[
                  styles.smallBtn,
                  { backgroundColor: colors.brandSubtle, borderColor: colors.brandBorder },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.brand }}>
                  Kamera
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <Text style={[styles.label, { color: colors.textSecondary }]}>Nama Lengkap</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>Nomor Telepon</Text>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
        />

        <TouchableOpacity
          onPress={() => void handleSaveProfile()}
          style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
        >
          <Text style={styles.primaryBtnText}>Simpan Profil</Text>
        </TouchableOpacity>
      </View>

      {/* Tampilan & Tema */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Tampilan Aplikasi
        </Text>
        <Text style={{ fontSize: 12, color: colors.textSecondary }}>
          Pilihan tema disimpan secara permanen di perangkat.
        </Text>
        <View style={styles.themeRow}>
          {themeOptions.map((opt) => {
            const active = preference === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                onPress={() => setPreference(opt.id)}
                style={[
                  styles.themeBtn,
                  {
                    backgroundColor: active ? colors.brand : colors.surfaceSubtle,
                    borderColor: active ? colors.brand : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={opt.icon}
                  size={16}
                  color={active ? '#fff' : colors.textSecondary}
                />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: active ? '#fff' : colors.textSecondary,
                  }}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Notifikasi & Izin */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Notifikasi & Izin Perangkat
        </Text>

        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
              Notifikasi Status Pesanan
            </Text>
            <Text style={{ fontSize: 11, color: colors.textMuted }}>
              Status izin sistem: {notifStatus}
            </Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={(val) => void handleToggleNotifications(val)}
            trackColor={{ false: colors.border, true: colors.brand }}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
              Izin Kamera
            </Text>
            <Text style={{ fontSize: 11, color: colors.textMuted }}>
              Status: {camPermission?.granted ? 'Diizinkan' : 'Belum diizinkan'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => void requestCamPermission()}
            style={[
              styles.smallBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            ]}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.brand }}>
              {camPermission?.granted ? 'Aktif' : 'Minta Izin'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
              Izin Lokasi (GPS)
            </Text>
            <Text style={{ fontSize: 11, color: colors.textMuted }}>
              Status: {locStatus}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => void handleRequestLocation()}
            style={[
              styles.smallBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            ]}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.brand }}>
              {locStatus === 'granted' ? 'Aktif' : 'Minta Izin'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Info Aplikasi & Perangkat */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Informasi Aplikasi & Perangkat
        </Text>
        <View style={styles.infoRow}>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>Versi Aplikasi</Text>
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
            {Constants.expoConfig?.version ?? '1.0.0'}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>Perangkat</Text>
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
            {Device.brand ?? 'Device'} {Device.modelName ?? Platform.OS}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>Baterai</Text>
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
            {batteryText}
          </Text>
        </View>
      </View>

      {/* Logout */}
      <TouchableOpacity
        onPress={handleLogout}
        style={[
          styles.logoutBtn,
          { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
        ]}
      >
        <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        <Text style={{ color: colors.danger, fontSize: 14, fontWeight: '700' }}>
          Keluar dari Akun
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 60, height: 60, borderRadius: 30 },
  avatarFallback: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 11, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  primaryBtn: { paddingVertical: 11, borderRadius: 9, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  smallBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  themeRow: { flexDirection: 'row', gap: 8 },
  themeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowTitle: { fontSize: 13, fontWeight: '700' },
  divider: { height: 1 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
});
