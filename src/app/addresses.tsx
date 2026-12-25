import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useAppTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { useMarketplace } from '@/context/MarketplaceContext';
import { AREA_PRESETS } from '@/data/marketplaceData';
import {
  calculateDistanceKm,
  estimateShippingFee,
  isGoogleMapsConfigured,
  UMM_CENTER,
} from '@/lib/geo';
import { formatRupiah } from '@/lib/pricing';
import type { DeliveryAddress } from '@/types/marketplace';

const AREAS: (keyof typeof AREA_PRESETS)[] = [
  'Tlogomas',
  'Dinoyo',
  'Landungsari',
  'Jetis',
  'Sengkaling',
];

export default function AddressesScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { profile } = useAuth();
  const {
    addresses,
    selectedAddress,
    selectAddress,
    addAddress,
    updateAddress,
    deleteAddress,
  } = useMarketplace();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [recipientName, setRecipientName] = useState(profile.name || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [area, setArea] = useState<keyof typeof AREA_PRESETS>('Tlogomas');
  const [fullAddress, setFullAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [coords, setCoords] = useState({
    latitude: AREA_PRESETS.Tlogomas.latitude,
    longitude: AREA_PRESETS.Tlogomas.longitude,
  });
  const [gpsLoading, setGpsLoading] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setLabel('');
    setRecipientName(profile.name || '');
    setPhone(profile.phone || '');
    setArea('Tlogomas');
    setFullAddress('');
    setNotes('');
    setCoords({
      latitude: AREA_PRESETS.Tlogomas.latitude,
      longitude: AREA_PRESETS.Tlogomas.longitude,
    });
    setShowForm(false);
  };

  const openEdit = (addr: DeliveryAddress) => {
    setEditingId(addr.id);
    setLabel(addr.label);
    setRecipientName(addr.recipientName);
    setPhone(addr.phone);
    setArea(addr.area === 'Lainnya' ? 'Tlogomas' : addr.area);
    setFullAddress(addr.fullAddress);
    setNotes(addr.notes ?? '');
    setCoords({ latitude: addr.latitude, longitude: addr.longitude });
    setShowForm(true);
  };

  const handleUseGps = async () => {
    setGpsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Izin Lokasi Ditolak',
          'Kamu tetap dapat memilih preset area sekitar UMM secara manual.'
        );
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      setCoords({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
      if (!fullAddress.trim()) {
        setFullAddress(
          `Titik GPS (${loc.coords.latitude.toFixed(5)}, ${loc.coords.longitude.toFixed(5)}) — sekitar ${area}`
        );
      }
    } catch {
      Alert.alert(
        'GPS Tidak Tersedia',
        'Pilih area sekitar UMM di bawah untuk menentukan titik pengiriman.'
      );
    } finally {
      setGpsLoading(false);
    }
  };

  const handleSave = () => {
    if (!label.trim() || !fullAddress.trim()) {
      Alert.alert('Data Belum Lengkap', 'Label dan alamat lengkap wajib diisi.');
      return;
    }

    const payload = {
      label: label.trim(),
      recipientName: recipientName.trim() || profile.name || 'Pelanggan',
      phone: phone.trim() || profile.phone || '-',
      area,
      fullAddress: fullAddress.trim(),
      notes: notes.trim() || undefined,
      latitude: coords.latitude,
      longitude: coords.longitude,
      isSimulated: true,
    };

    if (editingId) {
      updateAddress(editingId, payload);
    } else {
      addAddress(payload);
    }
    resetForm();
  };

  const mapsReady = isGoogleMapsConfigured();

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
        {/* Info Integrasi Peta */}
        <View
          style={[
            styles.infoBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons
            name="map-outline"
            size={18}
            color={mapsReady ? colors.success : colors.accentAmber}
          />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            {mapsReady
              ? 'Peta aktif. Pilih titik GPS perangkat atau area pengiriman di sekitar UMM.'
              : 'Layanan pengiriman mencakup radius ±5 km di sekitar UMM Malang. Ongkos kirim dihitung otomatis berdasarkan jarak alamat.'}
          </Text>
        </View>

        {/* Daftar Alamat */}
        {addresses.map((addr) => {
          const isSelected = selectedAddress?.id === addr.id;
          const dist = calculateDistanceKm(
            UMM_CENTER.latitude,
            UMM_CENTER.longitude,
            addr.latitude,
            addr.longitude
          );
          const estFee = estimateShippingFee(dist);

          return (
            <TouchableOpacity
              key={addr.id}
              onPress={() => {
                selectAddress(addr.id);
                if (router.canGoBack()) router.back();
              }}
              style={[
                styles.addrCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: isSelected ? colors.brand : colors.border,
                },
              ]}
            >
              <View style={styles.addrHeader}>
                <View style={styles.addrTitleRow}>
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={18}
                    color={isSelected ? colors.brand : colors.textMuted}
                  />
                  <Text style={[styles.addrTitle, { color: colors.textPrimary }]}>
                    {addr.label}
                  </Text>
                </View>
                <View style={styles.addrActions}>
                  <TouchableOpacity onPress={() => openEdit(addr)} hitSlop={8}>
                    <Ionicons name="create-outline" size={18} color={colors.textSecondary} />
                  </TouchableOpacity>
                  {addresses.length > 1 && (
                    <TouchableOpacity
                      onPress={() =>
                        Alert.alert('Hapus Alamat?', `Hapus "${addr.label}"?`, [
                          { text: 'Batal', style: 'cancel' },
                          {
                            text: 'Hapus',
                            style: 'destructive',
                            onPress: () => deleteAddress(addr.id),
                          },
                        ])
                      }
                      hitSlop={8}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <Text style={[styles.addrText, { color: colors.textSecondary }]}>
                {addr.fullAddress}
              </Text>
              <Text style={[styles.addrMeta, { color: colors.textMuted }]}>
                {addr.recipientName} · {addr.phone} · Area {addr.area}
              </Text>
              <Text style={[styles.addrDist, { color: colors.brand }]}>
                ±{dist.toFixed(1)} km dari pusat UMM · Estimasi ongkir dasar {formatRupiah(estFee)}
              </Text>
            </TouchableOpacity>
          );
        })}

        {/* Form Tambah / Ubah Alamat */}
        {!showForm ? (
          <TouchableOpacity
            onPress={() => setShowForm(true)}
            style={[styles.addBtn, { backgroundColor: colors.brand }]}
          >
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addBtnText}>Tambah Alamat Baru</Text>
          </TouchableOpacity>
        ) : (
          <View
            style={[
              styles.formCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.formTitle, { color: colors.textPrimary }]}>
              {editingId ? 'Ubah Alamat' : 'Alamat Pengiriman Baru'}
            </Text>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Label Alamat</Text>
            <TextInput
              value={label}
              onChangeText={setLabel}
              placeholder="Contoh: Kost Baru, Gedung Lab"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Pilih Area Sekitar UMM
            </Text>
            <View style={styles.areaRow}>
              {AREAS.map((a) => {
                const active = area === a;
                return (
                  <TouchableOpacity
                    key={a}
                    onPress={() => {
                      setArea(a);
                      setCoords({
                        latitude: AREA_PRESETS[a].latitude,
                        longitude: AREA_PRESETS[a].longitude,
                      });
                      if (!fullAddress.trim()) {
                        setFullAddress(AREA_PRESETS[a].sampleAddress);
                      }
                    }}
                    style={[
                      styles.areaChip,
                      {
                        backgroundColor: active ? colors.brand : colors.surfaceSubtle,
                        borderColor: active ? colors.brand : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: active ? '#fff' : colors.textSecondary,
                      }}
                    >
                      {a}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              onPress={() => void handleUseGps()}
              disabled={gpsLoading}
              style={[
                styles.gpsBtn,
                { backgroundColor: colors.brandSubtle, borderColor: colors.brandBorder },
              ]}
            >
              {gpsLoading ? (
                <ActivityIndicator size="small" color={colors.brand} />
              ) : (
                <Ionicons name="navigate-outline" size={16} color={colors.brand} />
              )}
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.brand }}>
                Ambil Titik GPS Perangkat ({coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)})
              </Text>
            </TouchableOpacity>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Alamat Lengkap</Text>
            <TextInput
              value={fullAddress}
              onChangeText={setFullAddress}
              placeholder="Nama jalan, nomor rumah/kost..."
              placeholderTextColor={colors.textMuted}
              multiline
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                  minHeight: 56,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Nama Penerima</Text>
            <TextInput
              value={recipientName}
              onChangeText={setRecipientName}
              placeholder="Nama penerima"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>No. Telepon</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="08xxxxxxxxxx"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            <View style={styles.formActions}>
              <TouchableOpacity
                onPress={resetForm}
                style={[styles.cancelBtn, { borderColor: colors.border }]}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSave}
                style={[styles.saveBtn, { backgroundColor: colors.brand }]}
              >
                <Text style={{ color: '#fff', fontWeight: '700' }}>Simpan Alamat</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  infoBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  infoText: { flex: 1, fontSize: 11, lineHeight: 16 },
  addrCard: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 4 },
  addrHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addrTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  addrTitle: { fontSize: 14, fontWeight: '800' },
  addrActions: { flexDirection: 'row', gap: 12 },
  addrText: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  addrMeta: { fontSize: 11 },
  addrDist: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 10,
  },
  addBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  formCard: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 8 },
  formTitle: { fontSize: 15, fontWeight: '800', marginBottom: 4 },
  label: { fontSize: 11, fontWeight: '700', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  areaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  areaChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
    marginTop: 4,
  },
  formActions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
  },
  saveBtn: { flex: 1.5, paddingVertical: 11, borderRadius: 9, alignItems: 'center' },
});
