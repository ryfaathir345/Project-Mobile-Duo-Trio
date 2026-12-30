import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Battery from 'expo-battery';
import * as Clipboard from 'expo-clipboard';
import * as Device from 'expo-device';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import { useRouter } from 'expo-router';
import { useAppTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { useMarketplace } from '@/context/MarketplaceContext';
import { calculateDistanceKm, estimateShippingFee, UMM_CENTER } from '@/lib/geo';
import { formatRupiah } from '@/lib/pricing';
import {
  createMission,
  deleteMission,
  fetchMissions,
  Mission,
  toggleMissionStatus,
} from '@/services/missionService';
import {
  cancelNotification,
  clearAllNotifications,
  registerForPushNotifications,
  scheduleDailyNotification,
  scheduleDelayedNotification,
  sendInstantNotification,
} from '@/services/notificationService';

const VAULT_KEY = 'user_auth_token';

function formatBatteryState(state: Battery.BatteryState): string {
  switch (state) {
    case Battery.BatteryState.CHARGING:
      return 'Sedang Mengisi Daya';
    case Battery.BatteryState.FULL:
      return 'Penuh';
    case Battery.BatteryState.UNPLUGGED:
      return 'Tidak Mengisi Daya';
    default:
      return 'Tidak Diketahui';
  }
}

export default function ToolsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { user } = useAuth();
  const { menuItems } = useMarketplace();

  // ---------------- 1. Push Token & Uji Notifikasi ----------------
  const [pushToken, setPushToken] = useState('');
  const [lastNotifId, setLastNotifId] = useState<string | null>(null);
  const [alarmHour, setAlarmHour] = useState('08');
  const [alarmMinute, setAlarmMinute] = useState('00');
  const [notifBusy, setNotifBusy] = useState(false);

  const runNotif = async (action: () => Promise<void>, successMsg: string) => {
    setNotifBusy(true);
    try {
      await action();
      Alert.alert('Berhasil', successMsg);
    } catch (error) {
      Alert.alert('Gagal', error instanceof Error ? error.message : 'Terjadi kesalahan.');
    } finally {
      setNotifBusy(false);
    }
  };

  // ---------------- 2. Brankas SecureStore ----------------
  const [vaultInput, setVaultInput] = useState('');
  const [vaultValue, setVaultValue] = useState<string | null>(null);
  const [vaultStatus, setVaultStatus] = useState('Siap digunakan.');

  const handleSaveVault = async () => {
    if (!vaultInput.trim()) {
      Alert.alert('Peringatan', 'Masukkan nilai token terlebih dahulu.');
      return;
    }
    try {
      if (Platform.OS === 'web') {
        window.localStorage?.setItem(VAULT_KEY, vaultInput.trim());
        setVaultStatus('Tersimpan di Web LocalStorage.');
      } else {
        await SecureStore.setItemAsync(VAULT_KEY, vaultInput.trim());
        setVaultStatus('Tersimpan di hardware SecureStore.');
      }
      setVaultInput('');
    } catch (e: any) {
      setVaultStatus(`Gagal menyimpan: ${e?.message ?? 'error'}`);
    }
  };

  const handleLoadVault = async () => {
    try {
      const val =
        Platform.OS === 'web'
          ? window.localStorage?.getItem(VAULT_KEY) ?? null
          : await SecureStore.getItemAsync(VAULT_KEY);
      setVaultValue(val);
      setVaultStatus(val ? 'Token berhasil dimuat.' : 'Belum ada token tersimpan.');
    } catch (e: any) {
      setVaultStatus(`Gagal memuat: ${e?.message ?? 'error'}`);
    }
  };

  const handleWipeVault = async () => {
    try {
      if (Platform.OS === 'web') {
        window.localStorage?.removeItem(VAULT_KEY);
      } else {
        await SecureStore.deleteItemAsync(VAULT_KEY);
      }
      setVaultValue(null);
      setVaultStatus('Token berhasil dihapus.');
    } catch (e: any) {
      setVaultStatus(`Gagal menghapus: ${e?.message ?? 'error'}`);
    }
  };

  // ---------------- 3. Device, Battery, Haptics & Clipboard ----------------
  const batteryLevel = Battery.useBatteryLevel();
  const batteryState = Battery.useBatteryState();
  const batteryPercent =
    batteryLevel !== null && batteryLevel >= 0
      ? `${Math.round(batteryLevel * 100)}%`
      : 'Tidak tersedia';

  const handleHaptic = async () => {
    if (Platform.OS !== 'web') {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      } catch {
        // Abaikan jika perangkat tidak mendukung haptic
      }
    } else {
      Alert.alert('Info', 'Haptics hanya didukung pada perangkat mobile.');
    }
  };

  const handleCopyDeviceInfo = async () => {
    const info = `${Device.brand ?? 'Device'} ${Device.modelName ?? Platform.OS} (${Device.osName ?? Platform.OS} ${Device.osVersion ?? ''}) — Baterai ${batteryPercent}`;
    await Clipboard.setStringAsync(info);
    Alert.alert('Tersalin', 'Info perangkat disalin ke clipboard.');
  };

  // ---------------- 4. GPS / Location Check ----------------
  const [locationObj, setLocationObj] = useState<Location.LocationObject | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const handleGetGps = async () => {
    setGpsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin Ditolak', 'Aktifkan izin lokasi untuk melihat koordinat GPS.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      setLocationObj(pos);
    } catch (e: any) {
      Alert.alert('Gagal', e?.message ?? 'Tidak dapat mengambil lokasi.');
    } finally {
      setGpsLoading(false);
    }
  };

  const gpsDistance = locationObj
    ? calculateDistanceKm(
        locationObj.coords.latitude,
        locationObj.coords.longitude,
        UMM_CENTER.latitude,
        UMM_CENTER.longitude
      )
    : null;

  // ---------------- 5. Document Picker ----------------
  const [pickedDoc, setPickedDoc] = useState<DocumentPicker.DocumentPickerAsset | null>(null);

  const handlePickDoc = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({});
      if (!res.canceled && res.assets[0]) {
        setPickedDoc(res.assets[0]);
      }
    } catch (e: any) {
      Alert.alert('Gagal', e?.message ?? 'Tidak dapat membuka pemilih dokumen.');
    }
  };

  // ---------------- 6. Pencarian Foto ----------------
  const [searchPhoto, setSearchPhoto] = useState<{ uri: string; name: string } | null>(null);
  const [photoKeyword, setPhotoKeyword] = useState('');

  const handlePickSearchPhoto = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets[0]) {
        const asset = res.assets[0];
        setSearchPhoto({ uri: asset.uri, name: asset.name });
        const guessed = asset.name
          .replace(/\.[^.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim();
        if (guessed.length >= 3 && !/^(img|image|photo|dcim|\d+)$/i.test(guessed)) {
          setPhotoKeyword(guessed);
        }
      }
    } catch {
      Alert.alert('Gagal', 'Tidak dapat membuka galeri.');
    }
  };

  const photoMatches = useMemo(() => {
    if (!searchPhoto && !photoKeyword.trim()) return [];
    const q = photoKeyword.trim().toLowerCase();
    if (!q) return menuItems.slice(0, 3);
    return menuItems
      .filter((m) =>
        [m.name, m.description, m.category, ...(m.keywords ?? [])]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 4);
  }, [menuItems, photoKeyword, searchPhoto]);

  // ---------------- 7. Papan Misi Cloud (`missions`) ----------------
  const [missions, setMissions] = useState<Mission[]>([]);
  const [missionTitle, setMissionTitle] = useState('');
  const [missionPoints, setMissionPoints] = useState('100');
  const [missionLoading, setMissionLoading] = useState(false);

  const loadMissions = useCallback(async () => {
    setMissionLoading(true);
    try {
      const list = await fetchMissions();
      setMissions(list);
    } catch {
      // Abaikan jika tabel missions belum siap
    } finally {
      setMissionLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMissions();
  }, [loadMissions]);

  const handleAddMission = async () => {
    if (!missionTitle.trim()) {
      Alert.alert('Perhatian', 'Judul tugas/catatan tidak boleh kosong.');
      return;
    }
    try {
      const created = await createMission(
        missionTitle,
        parseInt(missionPoints, 10) || 100,
        user?.id
      );
      setMissions((prev) => [created, ...prev]);
      setMissionTitle('');
    } catch (e: any) {
      Alert.alert('Gagal', e?.message ?? 'Tidak dapat menyimpan misi ke Supabase.');
    }
  };

  const handleToggleMission = async (m: Mission) => {
    try {
      const updated = await toggleMissionStatus(m.id, m.status);
      setMissions((prev) => prev.map((x) => (x.id === m.id ? updated : x)));
    } catch (e: any) {
      Alert.alert('Gagal', e?.message ?? 'Gagal memperbarui status.');
    }
  };

  const handleDeleteMission = async (id: string) => {
    try {
      await deleteMission(id);
      setMissions((prev) => prev.filter((x) => x.id !== id));
    } catch (e: any) {
      Alert.alert('Gagal', e?.message ?? 'Gagal menghapus data.');
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Push Token & Notifikasi */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.cardHeader}>
          <Ionicons name="notifications-outline" size={18} color={colors.brand} />
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Push Token & Notifikasi
          </Text>
        </View>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          Ambil Expo Push Token, uji notifikasi instan, pengingat 5 detik, dan alarm harian.
        </Text>

        <View style={styles.btnRow}>
          <TouchableOpacity
            disabled={notifBusy}
            onPress={() =>
              void runNotif(async () => {
                const token = await registerForPushNotifications();
                setPushToken(token);
              }, 'Expo Push Token berhasil diperoleh.')
            }
            style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
          >
            <Text style={styles.primaryBtnText}>Ambil Push Token</Text>
          </TouchableOpacity>
          <TouchableOpacity
            disabled={notifBusy}
            onPress={() =>
              void runNotif(async () => {
                const id = await sendInstantNotification();
                setLastNotifId(id);
              }, 'Notifikasi instan dikirim.')
            }
            style={[styles.secondaryBtn, { borderColor: colors.borderProminent }]}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.brand }]}>
              Notif Instan
            </Text>
          </TouchableOpacity>
        </View>

        {pushToken ? (
          <View style={[styles.infoBox, { backgroundColor: colors.surfaceSubtle }]}>
            <Text selectable style={{ fontSize: 11, color: colors.textPrimary }}>
              {pushToken}
            </Text>
            <TouchableOpacity
              onPress={() =>
                void Clipboard.setStringAsync(pushToken).then(() =>
                  Alert.alert('Tersalin', 'Expo Push Token disalin.')
                )
              }
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}
            >
              <Ionicons name="copy-outline" size={14} color={colors.brand} />
              <Text style={{ fontSize: 11, fontWeight: '700', color: colors.brand }}>
                Salin Token
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.btnRow}>
          <TouchableOpacity
            disabled={notifBusy}
            onPress={() =>
              void runNotif(async () => {
                const id = await scheduleDelayedNotification(5);
                setLastNotifId(id);
              }, 'Notifikasi dijadwalkan 5 detik lagi.')
            }
            style={[styles.secondaryBtn, { borderColor: colors.borderProminent }]}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.textPrimary }]}>
              Tunda 5 Detik
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            disabled={notifBusy}
            onPress={() =>
              void runNotif(async () => {
                if (!lastNotifId) throw new Error('Belum ada notifikasi terakhir.');
                await cancelNotification(lastNotifId);
                setLastNotifId(null);
              }, 'Notifikasi terakhir dibatalkan.')
            }
            style={[styles.secondaryBtn, { borderColor: colors.borderProminent }]}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.textPrimary }]}>
              Batal Terakhir
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.timeRow}>
          <TextInput
            value={alarmHour}
            onChangeText={setAlarmHour}
            keyboardType="number-pad"
            maxLength={2}
            style={[
              styles.timeInput,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
          />
          <Text style={{ fontWeight: '800', color: colors.textPrimary }}>:</Text>
          <TextInput
            value={alarmMinute}
            onChangeText={setAlarmMinute}
            keyboardType="number-pad"
            maxLength={2}
            style={[
              styles.timeInput,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
          />
          <TouchableOpacity
            disabled={notifBusy}
            onPress={() =>
              void runNotif(async () => {
                const h = Number(alarmHour);
                const m = Number(alarmMinute);
                if (!Number.isInteger(h) || h < 0 || h > 23 || !Number.isInteger(m) || m < 0 || m > 59) {
                  throw new Error('Jam harus 0–23 dan menit 0–59.');
                }
                const id = await scheduleDailyNotification(h, m);
                setLastNotifId(id);
              }, `Alarm harian pukul ${alarmHour.padStart(2, '0')}:${alarmMinute.padStart(2, '0')}.`)
            }
            style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
          >
            <Text style={styles.primaryBtnText}>Set Alarm Harian</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          disabled={notifBusy}
          onPress={() =>
            void runNotif(async () => {
              await clearAllNotifications();
              setLastNotifId(null);
            }, 'Semua notifikasi dibersihkan.')
          }
          style={[styles.dangerBtn, { backgroundColor: colors.dangerBg }]}
        >
          <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '700' }}>
            Bersihkan Semua Notifikasi
          </Text>
        </TouchableOpacity>
      </View>

      {/* 2. Brankas Kredensial (SecureStore) */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.cardHeader}>
          <Ionicons name="shield-checkmark-outline" size={18} color={colors.brand} />
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Brankas Kredensial (SecureStore)
          </Text>
        </View>
        <TextInput
          value={vaultInput}
          onChangeText={setVaultInput}
          placeholder="Masukkan token rahasia..."
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
        />
        <View style={styles.btnRow}>
          <TouchableOpacity
            onPress={() => void handleSaveVault()}
            style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
          >
            <Text style={styles.primaryBtnText}>Simpan</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => void handleLoadVault()}
            style={[styles.secondaryBtn, { borderColor: colors.borderProminent }]}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.textPrimary }]}>Muat</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => void handleWipeVault()}
            style={[styles.dangerBtnSmall, { backgroundColor: colors.dangerBg }]}
          >
            <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '700' }}>Hapus</Text>
          </TouchableOpacity>
        </View>
        <Text style={[styles.desc, { color: colors.textMuted }]}>{vaultStatus}</Text>
        {vaultValue !== null && (
          <View style={[styles.infoBox, { backgroundColor: colors.surfaceSubtle }]}>
            <Text selectable style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
              {vaultValue}
            </Text>
          </View>
        )}
      </View>

      {/* 3. Info Perangkat, Baterai & Haptics */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.cardHeader}>
          <Ionicons name="hardware-chip-outline" size={18} color={colors.brand} />
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Perangkat, Baterai & Haptics
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>Perangkat</Text>
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
            {Device.brand ?? 'Generic'} {Device.modelName ?? Platform.OS}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>OS</Text>
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
            {Device.osName ?? Platform.OS} {Device.osVersion ?? ''}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>Baterai</Text>
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
            {batteryPercent} ({formatBatteryState(batteryState)})
          </Text>
        </View>
        <View style={styles.btnRow}>
          <TouchableOpacity
            onPress={() => void handleHaptic()}
            style={[styles.secondaryBtn, { borderColor: colors.borderProminent }]}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.textPrimary }]}>
              Uji Getar
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => void handleCopyDeviceInfo()}
            style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
          >
            <Text style={styles.primaryBtnText}>Salin Info</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 4. Cek GPS & Jarak */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.cardHeader}>
          <Ionicons name="location-outline" size={18} color={colors.brand} />
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Koordinat GPS & Estimasi Jarak
          </Text>
        </View>
        <TouchableOpacity
          disabled={gpsLoading}
          onPress={() => void handleGetGps()}
          style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
        >
          {gpsLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>Ambil Lokasi GPS</Text>
          )}
        </TouchableOpacity>
        {locationObj && (
          <View style={[styles.infoBox, { backgroundColor: colors.surfaceSubtle, gap: 4 }]}>
            <Text style={{ fontSize: 12, color: colors.textPrimary }}>
              Lat: {locationObj.coords.latitude.toFixed(6)} · Lng:{' '}
              {locationObj.coords.longitude.toFixed(6)}
            </Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>
              Akurasi: {locationObj.coords.accuracy?.toFixed(1) ?? '-'} m
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.brand }}>
              Jarak ke UMM: {gpsDistance?.toFixed(2)} km · Ongkir{' '}
              {formatRupiah(estimateShippingFee(gpsDistance ?? 1))}
            </Text>
          </View>
        )}
      </View>

      {/* 5. Pemilih Dokumen */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.cardHeader}>
          <Ionicons name="document-attach-outline" size={18} color={colors.brand} />
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Pemilih Dokumen & Metadata
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => void handlePickDoc()}
          style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
        >
          <Text style={styles.primaryBtnText}>Pilih Dokumen</Text>
        </TouchableOpacity>
        {pickedDoc && (
          <View style={[styles.infoBox, { backgroundColor: colors.surfaceSubtle, gap: 3 }]}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
              {pickedDoc.name}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary }}>
              Ukuran: {pickedDoc.size ? `${pickedDoc.size.toLocaleString('id-ID')} bytes` : '-'} ·{' '}
              {pickedDoc.mimeType ?? '-'}
            </Text>
            <Text selectable style={{ fontSize: 10, color: colors.textMuted }}>
              {pickedDoc.uri}
            </Text>
          </View>
        )}
      </View>

      {/* 6. Pencarian dengan Foto & Kamera */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.cardHeader}>
          <Ionicons name="camera-outline" size={18} color={colors.brand} />
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Pencarian Foto & Akses Kamera
          </Text>
        </View>
        <View style={styles.btnRow}>
          <TouchableOpacity
            onPress={() => void handlePickSearchPhoto()}
            style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
          >
            <Text style={styles.primaryBtnText}>Pilih Foto</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() =>
              router.push({ pathname: '/camera', params: { mode: 'avatar' } } as any)
            }
            style={[styles.secondaryBtn, { borderColor: colors.borderProminent }]}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.brand }]}>
              Buka Kamera
            </Text>
          </TouchableOpacity>
        </View>
        {searchPhoto && (
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Image
              source={{ uri: searchPhoto.uri }}
              style={{ width: 52, height: 52, borderRadius: 8 }}
            />
            <TextInput
              value={photoKeyword}
              onChangeText={setPhotoKeyword}
              placeholder="Kata kunci pencocokan..."
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  flex: 1,
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />
          </View>
        )}
        {photoMatches.map((m) => (
          <TouchableOpacity
            key={m.id}
            onPress={() =>
              router.push({ pathname: '/detail', params: { id: m.id } } as any)
            }
            style={[
              styles.metricRow,
              { paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.borderSubtle },
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
              {m.name}
            </Text>
            <Text style={{ fontSize: 12, color: colors.brand }}>{formatRupiah(m.price)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* 7. Papan Misi / Catatan Cloud (Supabase `missions`) */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.cardHeader}>
          <Ionicons name="cloud-done-outline" size={18} color={colors.brand} />
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Catatan & Misi Cloud ({missions.length})
          </Text>
        </View>
        <View style={styles.btnRow}>
          <TextInput
            value={missionTitle}
            onChangeText={setMissionTitle}
            placeholder="Tambah catatan/misi..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                flex: 1,
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
          />
          <TextInput
            value={missionPoints}
            onChangeText={setMissionPoints}
            keyboardType="number-pad"
            style={[
              styles.timeInput,
              {
                width: 60,
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
          />
        </View>
        <TouchableOpacity
          onPress={() => void handleAddMission()}
          style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
        >
          <Text style={styles.primaryBtnText}>Simpan ke Supabase</Text>
        </TouchableOpacity>

        {missionLoading ? (
          <ActivityIndicator size="small" color={colors.brand} />
        ) : (
          missions.slice(0, 10).map((m) => (
            <View
              key={m.id}
              style={[
                styles.missionRow,
                { borderTopColor: colors.borderSubtle },
              ]}
            >
              <TouchableOpacity
                onPress={() => void handleToggleMission(m)}
                style={{ flex: 1 }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: m.status === 'completed' ? colors.textMuted : colors.textPrimary,
                    textDecorationLine: m.status === 'completed' ? 'line-through' : 'none',
                  }}
                >
                  {m.title}
                </Text>
                <Text style={{ fontSize: 10, color: colors.textMuted }}>
                  {m.status === 'completed' ? 'SELESAI' : 'ANTREAN'} · {m.reward_points} pts
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => void handleDeleteMission(m.id)} hitSlop={8}>
                <Ionicons name="trash-outline" size={16} color={colors.danger} />
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, gap: 12, paddingBottom: 40 },
  card: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 10 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  desc: { fontSize: 12, lineHeight: 17 },
  btnRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  primaryBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { fontSize: 12, fontWeight: '700' },
  dangerBtn: { paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  dangerBtnSmall: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 9 },
  infoBox: { borderRadius: 8, padding: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeInput: {
    width: 50,
    textAlign: 'center',
    borderWidth: 1,
    borderRadius: 9,
    paddingVertical: 8,
    fontSize: 13,
    fontWeight: '700',
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  missionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
  },
});
