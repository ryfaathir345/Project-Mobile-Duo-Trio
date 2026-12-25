import React, { useRef, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CameraType, CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';

export default function CameraScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { updateProfile } = useAuth();
  const params = useLocalSearchParams<{
    mode?: 'review' | 'avatar';
    returnOrderId?: string;
    returnMenuItemId?: string;
    returnRestaurantId?: string;
    returnItemName?: string;
    returnReviewId?: string;
  }>();

  const mode = params.mode ?? 'review';
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const cameraRef = useRef<CameraView | null>(null);

  const handleUsePhoto = async () => {
    if (!photoUri) return;

    if (mode === 'avatar') {
      await updateProfile({ avatarUri: photoUri });
      Alert.alert('Foto Profil Diperbarui', 'Foto berhasil disimpan.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
      return;
    }

    // Default: kembali ke form ulasan dengan foto
    router.replace({
      pathname: '/review-form',
      params: {
        orderId: params.returnOrderId ?? '',
        menuItemId: params.returnMenuItemId ?? '',
        restaurantId: params.returnRestaurantId ?? '',
        itemName: params.returnItemName ?? '',
        reviewId: params.returnReviewId ?? '',
        capturedPhotoUri: photoUri,
      },
    } as any);
  };

  async function takePhoto() {
    if (!cameraRef.current) return;
    try {
      const captured = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (captured?.uri) {
        setPhotoUri(captured.uri);
        if (Platform.OS !== 'web') {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      }
    } catch {
      Alert.alert('Gagal Mengambil Foto', 'Perangkat tidak mendukung kamera saat ini.');
    }
  }

  if (!permission) {
    return (
      <View style={[styles.center, { backgroundColor: colors.canvas }]}>
        <Text style={{ color: colors.textSecondary }}>Memeriksa izin kamera...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.center, { backgroundColor: colors.canvas }]}>
        <View
          style={[
            styles.permCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="camera-outline" size={34} color={colors.brand} />
          <Text style={[styles.permTitle, { color: colors.textPrimary }]}>
            Akses Kamera Diperlukan
          </Text>
          <Text style={[styles.permDesc, { color: colors.textSecondary }]}>
            {mode === 'avatar'
              ? 'Izinkan kamera untuk mengambil foto profil.'
              : 'Izinkan kamera untuk melampirkan foto pada ulasanmu.'}
          </Text>
          <Pressable
            onPress={requestPermission}
            style={[styles.permBtn, { backgroundColor: colors.brand }]}
          >
            <Text style={{ color: '#fff', fontWeight: '700' }}>Izinkan Kamera</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (photoUri) {
    return (
      <View style={styles.previewWrap}>
        <Image source={{ uri: photoUri }} style={styles.previewImg} />
        <View
          style={[
            styles.previewBar,
            { backgroundColor: colors.surface, borderTopColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => setPhotoUri(null)}
            style={[styles.secBtn, { borderColor: colors.borderProminent }]}
          >
            <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
              Ambil Ulang
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void handleUsePhoto()}
            style={[styles.useBtn, { backgroundColor: colors.brand }]}
          >
            <Text style={{ color: '#fff', fontWeight: '700' }}>Gunakan Foto</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.cameraWrap}>
      <CameraView ref={cameraRef} style={styles.camera} facing={facing} />
      <View style={styles.overlay}>
        <View style={styles.controlsRow}>
          <Pressable
            onPress={() => setFacing((c) => (c === 'back' ? 'front' : 'back'))}
            style={styles.controlBtn}
          >
            <Ionicons name="camera-reverse-outline" size={20} color="#fff" />
            <Text style={styles.controlText}>Balik</Text>
          </Pressable>

          <Pressable
            onPress={() => void takePhoto()}
            style={[styles.captureBtn, { backgroundColor: colors.brand }]}
          >
            <Ionicons name="aperture-outline" size={22} color="#fff" />
            <Text style={styles.controlText}>Potret</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  permCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 14,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  permTitle: { fontSize: 17, fontWeight: '800' },
  permDesc: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  permBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 4,
  },
  cameraWrap: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  overlay: { position: 'absolute', left: 16, right: 16, bottom: 28 },
  controlsRow: { flexDirection: 'row', gap: 12 },
  controlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 10,
    backgroundColor: 'rgba(20,20,20,0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  captureBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 10,
  },
  controlText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  previewWrap: { flex: 1, backgroundColor: '#000' },
  previewImg: { flex: 1, resizeMode: 'contain' },
  previewBar: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
  },
  secBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
  },
  useBtn: {
    flex: 1.4,
    paddingVertical: 12,
    borderRadius: 9,
    alignItems: 'center',
  },
});
