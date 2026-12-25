import React, { useEffect, useState } from 'react';
import {
  Alert,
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
import * as DocumentPicker from 'expo-document-picker';
import { useAppTheme } from '@/context/ThemeContext';
import { useMarketplace } from '@/context/MarketplaceContext';

export default function ReviewFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    orderId: string;
    menuItemId: string;
    restaurantId: string;
    itemName?: string;
    reviewId?: string;
    capturedPhotoUri?: string;
  }>();
  const { colors } = useAppTheme();
  const { reviews, addReview, updateReview, deleteReview } = useMarketplace();

  const existing = params.reviewId
    ? reviews.find((r) => r.id === params.reviewId)
    : undefined;

  const [rating, setRating] = useState(existing?.rating ?? 5);
  const [comment, setComment] = useState(existing?.comment ?? '');
  const [photoUri, setPhotoUri] = useState<string | undefined>(
    params.capturedPhotoUri ?? existing?.photoUri
  );

  useEffect(() => {
    if (params.capturedPhotoUri) {
      setPhotoUri(params.capturedPhotoUri);
    }
  }, [params.capturedPhotoUri]);

  const handlePickPhoto = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets[0]) {
        setPhotoUri(res.assets[0].uri);
      }
    } catch {
      Alert.alert('Gagal', 'Tidak dapat membuka pemilih gambar.');
    }
  };

  const handleSubmit = () => {
    if (existing) {
      updateReview(existing.id, { rating, comment, photoUri });
      Alert.alert('Berhasil', 'Ulasan berhasil diperbarui.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
      return;
    }

    const res = addReview({
      orderId: params.orderId,
      menuItemId: params.menuItemId,
      restaurantId: params.restaurantId,
      rating,
      comment,
      photoUri,
    });

    if (!res.ok) {
      Alert.alert('Tidak Dapat Menyimpan', res.error ?? 'Terjadi kesalahan.');
      return;
    }
    Alert.alert('Terima Kasih!', 'Ulasanmu telah disimpan dan rating diperbarui.', [
      { text: 'OK', onPress: () => router.back() },
    ]);
  };

  const handleDelete = () => {
    if (!existing) return;
    Alert.alert('Hapus Ulasan?', 'Ulasan ini akan dihapus permanen.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => {
          deleteReview(existing.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ padding: 16, gap: 14 }}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.eyebrow, { color: colors.textMuted }]}>
          PESANAN {params.orderId}
        </Text>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {params.itemName ?? 'Menu Pesanan'}
        </Text>

        <Text style={[styles.label, { color: colors.textSecondary }]}>
          Berikan Rating (1–5 Bintang)
        </Text>
        <View style={styles.starRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity key={star} onPress={() => setRating(star)}>
              <Ionicons
                name={star <= rating ? 'star' : 'star-outline'}
                size={34}
                color={star <= rating ? colors.accentAmber : colors.textMuted}
              />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, { color: colors.textSecondary }]}>
          Komentar / Pengalaman
        </Text>
        <TextInput
          value={comment}
          onChangeText={setComment}
          placeholder="Bagaimana rasa, porsi, dan kemasan makanannya?"
          placeholderTextColor={colors.textMuted}
          multiline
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
          Foto Makanan (Opsional)
        </Text>
        <View style={styles.photoRow}>
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: '/camera',
                params: {
                  mode: 'review',
                  returnOrderId: params.orderId,
                  returnMenuItemId: params.menuItemId,
                  returnRestaurantId: params.restaurantId,
                  returnItemName: params.itemName ?? '',
                  returnReviewId: params.reviewId ?? '',
                },
              } as any)
            }
            style={[
              styles.photoBtn,
              { backgroundColor: colors.brandSubtle, borderColor: colors.brandBorder },
            ]}
          >
            <Ionicons name="camera-outline" size={16} color={colors.brand} />
            <Text style={{ color: colors.brand, fontSize: 12, fontWeight: '700' }}>
              Kamera
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => void handlePickPhoto()}
            style={[
              styles.photoBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            ]}
          >
            <Ionicons name="images-outline" size={16} color={colors.textPrimary} />
            <Text style={{ color: colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
              Pilih dari Galeri
            </Text>
          </TouchableOpacity>
        </View>

        {photoUri && (
          <View style={styles.previewWrap}>
            <Image source={{ uri: photoUri }} style={styles.previewImg} />
            <TouchableOpacity
              onPress={() => setPhotoUri(undefined)}
              style={[styles.removePhotoBtn, { backgroundColor: colors.danger }]}
            >
              <Ionicons name="close" size={14} color="#fff" />
            </TouchableOpacity>
          </View>
        )}
      </View>

      <TouchableOpacity
        onPress={handleSubmit}
        style={[styles.submitBtn, { backgroundColor: colors.brand }]}
      >
        <Text style={styles.submitText}>
          {existing ? 'Simpan Perubahan Ulasan' : 'Kirim Ulasan'}
        </Text>
      </TouchableOpacity>

      {existing && (
        <TouchableOpacity
          onPress={handleDelete}
          style={[
            styles.deleteBtn,
            { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
          ]}
        >
          <Text style={{ color: colors.danger, fontSize: 13, fontWeight: '700' }}>
            Hapus Ulasan
          </Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, borderWidth: 1, padding: 16, gap: 10 },
  eyebrow: { fontSize: 11, fontWeight: '700' },
  title: { fontSize: 18, fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '700', marginTop: 6 },
  starRow: { flexDirection: 'row', gap: 10, paddingVertical: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    minHeight: 88,
    textAlignVertical: 'top',
  },
  photoRow: { flexDirection: 'row', gap: 10 },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
  },
  previewWrap: { position: 'relative', alignSelf: 'flex-start', marginTop: 6 },
  previewImg: { width: 120, height: 120, borderRadius: 10 },
  removePhotoBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtn: { paddingVertical: 13, borderRadius: 10, alignItems: 'center' },
  submitText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  deleteBtn: {
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
});
